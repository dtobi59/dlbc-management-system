import os
import re

import httpx
from fastapi import Header
from sqlalchemy import select

from app.core.exceptions import fail
from app.core.models import profiles


def identity_provider(engine):
    def identity(authorization: str | None = Header(default=None)):
        if authorization is None:
            return {"id": "public", "name": "", "role": "public_member"}
        if not re.fullmatch(r"(?i:Bearer) [A-Za-z0-9._~-]{1,8192}", authorization):
            fail(401, "Invalid authorization")
        try:
            url = os.environ["SUPABASE_URL"].rstrip("/")
            if not url.startswith("https://"):
                fail(503, "Authentication unavailable")
            response = httpx.get(
                url + "/auth/v1/user",
                headers={
                    "apikey": os.environ["SUPABASE_ANON_KEY"],
                    "Authorization": authorization,
                },
                timeout=httpx.Timeout(5, connect=3),
            )
            if response.status_code in (400, 401, 403):
                fail(401, "Invalid session")
            if response.status_code != 200:
                fail(503, "Authentication unavailable")
            user_id = response.json()["id"]
            if not isinstance(user_id, str) or not user_id:
                fail(503, "Authentication unavailable")
        except (httpx.RequestError, KeyError, ValueError, TypeError):
            fail(503, "Authentication unavailable")
        with engine.connect() as conn:
            profile = (
                conn.execute(select(profiles).where(profiles.c.id == user_id))
                .mappings()
                .first()
            )
        if (
            not profile
            or not profile["active"]
            or profile["role"]
            not in (
                "head_pastor",
                "full_access",
                "usher_entry",
                "public_member",
            )
        ):
            fail(403, "Account not provisioned")
        return dict(profile)

    return identity
