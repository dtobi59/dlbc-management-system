import threading
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.core.config import database_url as configured_url, cors_origins
from app.core.database import initialize
from app.modules.auth.dependencies import identity_provider
from app.modules.portal.router import build_router

def create_app(database_url=None):
    engine = initialize(database_url or configured_url())
    app = FastAPI(title="DLBC Operations API")
    app.add_middleware(CORSMiddleware, allow_origins=cors_origins(), allow_methods=["GET", "PUT"], allow_headers=["Authorization", "Content-Type"])
    app.state.engine = engine
    app.state.identity = identity_provider(engine)
    app.include_router(build_router(engine, app.state.identity, threading.Lock()))
    return app
