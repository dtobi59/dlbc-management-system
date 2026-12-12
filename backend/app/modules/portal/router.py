from fastapi import APIRouter, Depends, Query
from sqlalchemy import text

from app.core.exceptions import fail
from app.core.permissions import view
from app.modules.portal import repository, service
from app.shared.schemas import Change


def build_router(engine, identity, lock):
    router = APIRouter()

    @router.get("/live")
    def live():
        return {"status": "alive"}

    @router.get("/ready")
    def ready():
        with engine.connect() as conn:
            repository.check_ready(conn)
        return {"status": "ready"}

    @router.get("/health")
    def health():
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
        return {"status": "healthy"}

    @router.get("/state")
    def get_state(actor=Depends(identity)):
        with engine.begin() as conn:
            row = repository.load(conn, role=actor["role"])
        return view(actor, row["data"], row["version"])

    @router.put("/modules/{module}")
    def write(module: str, payload: Change, actor=Depends(identity)):
        return service.write(engine, lock, module, payload, actor)

    @router.get("/audit")
    def audit(
        limit: int = Query(50, ge=1, le=100),
        offset: int = Query(0, ge=0),
        actor=Depends(identity),
    ):
        if actor["role"] != "head_pastor":
            fail(403, "Head Pastor only")
        with engine.connect() as conn:
            return {"items": repository.audit_page(conn, limit, offset)}

    return router
