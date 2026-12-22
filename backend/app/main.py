import json
import logging
import os
import threading
from collections import OrderedDict
from time import monotonic

from fastapi import Depends, FastAPI, HTTPException
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy.exc import SQLAlchemyError

from app.core.config import cors_origins
from app.core.config import database_url as configured_url
from app.core.database import initialize
from app.modules.auth.accounts import accounts
from app.modules.auth.dependencies import identity_provider
from app.modules.portal.router import build_router


def create_app(database_url=None):
    engine = initialize(database_url or configured_url())
    app = FastAPI(title="DLBC Operations API")
    app.add_middleware(
        CORSMiddleware,
        allow_origins=cors_origins(),
        allow_methods=["GET", "PUT", "POST", "PATCH"],
        allow_headers=["Authorization", "Content-Type"],
    )

    @app.exception_handler(RequestValidationError)
    async def invalid(request, exc):
        return JSONResponse({"detail": "Invalid request"}, 422)

    @app.exception_handler(SQLAlchemyError)
    async def db_failure(request, exc):
        return JSONResponse({"detail": "Database unavailable"}, 503)

    limit = int(os.getenv("REQUESTS_PER_MINUTE", "120"))
    buckets: OrderedDict[str, tuple[float, int]] = OrderedDict()

    @app.middleware("http")
    async def observe(request, call_next):
        start = monotonic()
        if (
            request.url.path not in ("/health", "/ready", "/live")
            and request.method != "OPTIONS"
        ):
            ip = request.client.host if request.client else "unknown"
            since, count = buckets.pop(ip, (start, 0))
            if start - since >= 60:
                since, count = start, 0
            buckets[ip] = (since, count + 1)
            if len(buckets) > 10000:
                buckets.popitem(last=False)
            if count >= limit:
                return JSONResponse(
                    {"detail": "Too many requests"}, 429, headers={"Retry-After": "60"}
                )
        response = await call_next(request)
        response.headers["Cache-Control"] = "no-store"
        logging.getLogger("uvicorn.error").info(
            json.dumps(
                dict(
                    route=getattr(request.scope.get("route"), "path", "unknown"),
                    status=response.status_code,
                    ms=round(1000 * (monotonic() - start), 1),
                )
            )
        )
        return response

    app.state.engine = engine
    verified = identity_provider(engine)

    def identity(actor=Depends(verified)):
        if actor.get("pending"):
            raise HTTPException(428, "Set your password before continuing")
        return actor

    app.state.identity = identity
    app.include_router(accounts(engine, identity, verified))
    app.include_router(build_router(engine, app.state.identity, threading.Lock()))
    return app
