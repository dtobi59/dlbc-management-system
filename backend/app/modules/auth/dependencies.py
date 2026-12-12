import os
import httpx
from fastapi import Header
from sqlalchemy import select
from app.core.database import profiles
from app.core.exceptions import fail


def identity_provider(engine):
    def identity(authorization: str | None = Header(default=None)):
        if not authorization:
            return {"id": "public", "name": "", "role": "public_member"}
        if not authorization.startswith("Bearer "):
            fail(401, "Invalid authorization")
        try:
            r = httpx.get(
                os.environ["SUPABASE_URL"].rstrip("/") + "/auth/v1/user",
                headers={
                    "apikey": os.environ["SUPABASE_ANON_KEY"],
                    "Authorization": authorization,
                },
                timeout=10,
            )
        except (httpx.RequestError, KeyError):
            fail(503, "Authentication unavailable")
        if r.status_code != 200:
            fail(401, "Invalid session")
        with engine.connect() as conn:
            p = (
                conn.execute(select(profiles).where(profiles.c.id == r.json()["id"]))
                .mappings()
                .first()
            )
        if not p or p["role"] not in (
            "head_pastor",
            "full_access",
            "usher_entry",
            "public_member",
        ):
            fail(403, "Account not provisioned")
        return dict(p)

    return identity
