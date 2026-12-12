import threading
import logging
import json
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from sqlalchemy.exc import SQLAlchemyError
from time import monotonic
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.core.config import database_url as configured_url, cors_origins
from app.core.database import initialize
from app.modules.auth.dependencies import identity_provider
from app.modules.portal.router import build_router


def create_app(database_url=None):
    engine = initialize(database_url or configured_url())
    app = FastAPI(title="DLBC Operations API")
    app.add_middleware(
        CORSMiddleware,
        allow_origins=cors_origins(),
        allow_methods=["GET", "PUT"],
        allow_headers=["Authorization", "Content-Type"],
    )

    @app.exception_handler(RequestValidationError)
    async def invalid(request, exc):
        return JSONResponse({"detail": "Invalid request"}, 422)

    @app.exception_handler(SQLAlchemyError)
    async def db_failure(request, exc):
        return JSONResponse({"detail": "Database unavailable"}, 503)

    @app.middleware("http")
    async def observe(request, call_next):
        start = monotonic()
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
    app.state.identity = identity_provider(engine)
    app.include_router(build_router(engine, app.state.identity, threading.Lock()))
    return app
