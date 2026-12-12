from fastapi import APIRouter, Depends
from sqlalchemy import text
from app.core.permissions import view
from app.shared.schemas import Change
from app.modules.portal import repository, service

def build_router(engine, identity, lock):
    router = APIRouter()

    @router.get("/health")
    def health():
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
        return {"status": "healthy"}

    @router.get("/state")
    def get_state(actor=Depends(identity)):
        with engine.begin() as conn:
            row = repository.load(conn)
        return view(actor, row["data"], row["version"])

    @router.put("/modules/{module}")
    def write(module: str, payload: Change, actor=Depends(identity)):
        return service.write(engine, lock, module, payload, actor)

    return router
