"""Manage portal profiles. Only Supabase holds credentials and sends mail."""

import os
from datetime import date
from typing import Literal
from uuid import UUID, uuid4

import httpx
from fastapi import APIRouter, Depends, Header
from pydantic import BaseModel, ConfigDict, Field, SecretStr
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError

from app.core.config import cors_origins
from app.core.exceptions import fail
from app.core.models import people, profiles, revision
from app.core.permissions import editable
from app.modules.audit.service import record
from app.modules.portal import locations, repository
from app.modules.portal.relational import append_audit

Role = Literal["public_member", "usher_entry", "full_access", "head_pastor"]
Permission = Literal[
    "user.create",
    "user.read",
    "user.update",
    "user.assign_role",
    "user.deactivate",
    "user.reset_password",
]


class Input(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)


class WorkerDetails(Input):
    title: str = "Bro"
    phone: str = ""
    address: str = ""
    location: str = ""
    emergencyName: str = ""
    emergencyPhone: str = ""
    units: list[str] = Field(default_factory=lambda: ["General Service"])


class Invite(Input):
    details: WorkerDetails = Field(default_factory=WorkerDetails)
    personId: str | None = None
    existingLogin: UUID | None = None
    version: int | None = None
    name: str = Field(min_length=1, max_length=100)
    email: str = Field(max_length=254, pattern=r"^[^\s@]+@[^\s@]+\.[^\s@]+$")
    role: Role = "public_member"


class Edit(Input):
    name: str | None = Field(default=None, min_length=1, max_length=100)
    role: Role | None = None
    active: bool | None = None
    permissions: list[Permission] | None = None


class Password(BaseModel):
    password: SecretStr = Field(min_length=12, max_length=128)


def require(actor, permission):
    if actor["role"] != "head_pastor" and permission not in actor.get(
        "permissions", []
    ):
        fail(403, "Permission required: " + permission)


def manageable(actor, target):
    if actor["id"] == target["id"]:
        fail(403, "You cannot administer your own account")
    if target["role"] == "head_pastor" or (
        actor["role"] != "head_pastor"
        and (target["role"] == "full_access" or target["permissions"])
    ):
        fail(403, "Protected account")


def check_role(actor, role):
    require(actor, "user.assign_role")
    if role == "head_pastor" or (
        role == "full_access" and actor["role"] != "head_pastor"
    ):
        fail(403, "Protected role")


def audit(conn, actor, target, details):
    conn.execute(select(revision.c.id).with_for_update()).one()
    state: dict = {"activityLog": []}
    record(state, actor, "Permission Changed", "User Management")
    state["activityLog"][0].update(targetLabel=target, details=details)
    append_audit(conn, state["activityLog"])


def provider(method, path, body=None, authorization=None, redirect=False):
    key = os.getenv(
        "SUPABASE_ANON_KEY" if authorization else "SUPABASE_SERVICE_ROLE_KEY"
    )
    url = os.getenv("SUPABASE_URL", "")
    if not key or not url.startswith("https://"):
        fail(503, "Supabase account management is not configured")
    headers = {"apikey": key}
    if authorization or not key.startswith("sb_secret_"):
        headers["Authorization"] = authorization or "Bearer " + key
    params = {}
    if redirect:
        origin = os.getenv("PORTAL_ORIGIN", "")
        if origin not in cors_origins():
            fail(503, "Configure the portal email redirect origin")
        params["redirect_to"] = origin + "/?setup=password"
    try:
        response = httpx.request(
            method,
            url.rstrip("/") + "/auth/v1/" + path,
            headers=headers,
            json=body,
            params=params,
            timeout=12,
        )
        if response.status_code == 429:
            fail(429, "Email or authentication rate limit reached. Try again later.")
        if response.status_code in (400, 409, 422):
            if path == "invite":
                fail(
                    409,
                    "Invitation rejected. Check the email and whether the account already exists.",
                )
            fail(
                422,
                "Request rejected by Supabase. Check password policy or email settings.",
            )
        if not response.is_success:
            fail(
                503, "Supabase request failed. Check authentication and email settings."
            )
        return response.json() if response.content else {}
    except (httpx.RequestError, ValueError):
        fail(503, "Supabase request could not be confirmed")


def accounts(engine, identity, verified):
    router = APIRouter()

    @router.get("/users")
    def users(actor=Depends(identity)):
        require(actor, "user.read")
        with engine.connect() as conn:
            return [
                dict(row)
                for row in conn.execute(
                    select(profiles).order_by(profiles.c.name)
                ).mappings()
            ]

    @router.post("/users", status_code=201)
    def invite(payload: Invite, actor=Depends(identity)):
        require(actor, "user.create")
        if payload.role != "public_member":
            check_role(actor, payload.role)
        email = payload.email.lower()
        try:
            with engine.begin() as conn:
                row = repository.load(conn, lock=True)
                if payload.version is not None and payload.version != row["version"]:
                    fail(409, "Records changed. Refresh and retry.")
                directory = row["data"]["people"]
                if any(p.get("email") == email for p in directory):
                    fail(409, "That email is already linked to a worker.")
                if payload.personId is not None:
                    if not editable(actor, row["data"], "directory"):
                        fail(403, "Directory edit access required")
                    person = next(
                        (p for p in directory if p["id"] == payload.personId), None
                    )
                    if (
                        not person
                        or person.get("profileId")
                        or person["fullName"] != payload.name
                    ):
                        fail(409, "Select a current directory entry without a login.")
                else:
                    locations.validate_location(
                        payload.details.location, locations.approved(conn)
                    )
                    person = dict(
                        id="p-" + str(uuid4()),
                        fullName=payload.name,
                        joinDate=date.today().isoformat(),
                        status="Active",
                        **payload.details.model_dump(),
                    )
                    directory.insert(0, person)
                person.update(category="Worker", email=email, accessRole="member")
                # Validate and stage the directory write before requesting any email.
                if not repository.save(conn, row["version"], row["data"], "people", []):
                    fail(409, "Records changed. Refresh and retry.")
                if payload.existingLogin:
                    if (
                        actor["role"] != "head_pastor"
                        or not payload.personId
                        or payload.role != "public_member"
                    ):
                        fail(
                            403,
                            "Only the Head Pastor can link an existing login without changing its role.",
                        )
                    uid = str(payload.existingLogin)
                    if not conn.scalar(
                        select(profiles.c.id).where(profiles.c.id == uid)
                    ) or conn.scalar(
                        select(people.c.id).where(people.c.profileId == uid)
                    ):
                        fail(409, "Choose an unlinked portal login.")
                    user = provider("GET", "admin/users/" + uid)
                    if (
                        user.get("id") != uid
                        or (user.get("email") or "").lower() != email
                    ):
                        fail(422, "Email does not match the selected login.")
                    action = "Linked existing worker login"
                else:
                    result = provider("POST", "invite", {"email": email}, redirect=True)
                    try:
                        uid = str(UUID(result["id"]))
                        if result["email"].casefold() != email.casefold():
                            fail(502, "Unexpected invitation recipient")
                    except (ValueError, KeyError, TypeError, AttributeError):
                        fail(502, "Invalid Supabase invitation response")
                    conn.execute(
                        profiles.insert().values(
                            id=uid, name=payload.name, role=payload.role, pending=True
                        )
                    )
                    action = "Invited worker as " + payload.role
                conn.execute(
                    people.update()
                    .where(people.c.id == person["id"])
                    .values(profileId=uid)
                )
                audit(conn, actor, uid, action)
        except IntegrityError:
            fail(
                409, "Worker or account already exists. Existing access was preserved."
            )
        return {"id": uid, "workerId": person["id"]}

    @router.patch("/users/{uid}")
    def edit(uid: UUID, payload: Edit, actor=Depends(identity)):
        changes = payload.model_dump(exclude_none=True)
        if not changes:
            fail(422, "No changes supplied")
        for field, perm in (("name", "user.update"), ("active", "user.deactivate")):
            if field in changes:
                require(actor, perm)
        if payload.role:
            check_role(actor, payload.role)
        if payload.permissions is not None and actor["role"] != "head_pastor":
            fail(403, "Only the Head Pastor can delegate permissions")
        with engine.begin() as conn:
            conn.execute(select(revision.c.id).with_for_update()).one()
            match = profiles.c.id == str(uid)
            row = (
                conn.execute(select(profiles).where(match).with_for_update())
                .mappings()
                .first()
            )
            if not row:
                fail(404, "Account unavailable")
            manageable(actor, row)
            conn.execute(profiles.update().where(match).values(**changes))
            if (
                payload.name
                and conn.execute(
                    people.update()
                    .where(people.c.profileId == str(uid))
                    .values(fullName=payload.name)
                ).rowcount
            ):
                conn.execute(revision.update().values(version=revision.c.version + 1))
            audit(
                conn,
                actor,
                str(uid),
                "Updated "
                + ", ".join(
                    key if key == "name" else f"{key}={value}"
                    for key, value in changes.items()
                ),
            )
        return {"ok": True}

    @router.post("/users/{uid}/reset")
    def reset(uid: UUID, actor=Depends(identity)):
        require(actor, "user.reset_password")
        with engine.connect() as conn:
            row = (
                conn.execute(select(profiles).where(profiles.c.id == str(uid)))
                .mappings()
                .first()
            )
        if not row or not row["active"]:
            fail(404, "Account unavailable")
        manageable(actor, row)
        user = provider("GET", "admin/users/" + str(uid))
        if not user.get("email") or user.get("id") != str(uid):
            fail(502, "Account email unavailable")
        provider("POST", "recover", {"email": user["email"]}, redirect=True)
        with engine.begin() as conn:
            audit(conn, actor, str(uid), "Requested password reset email")
        return {"ok": True}

    @router.put("/me/password")
    def password(
        payload: Password, authorization: str = Header(), actor=Depends(verified)
    ):
        if not actor.get("pending"):
            fail(403, "Initial setup unavailable")
        provider(
            "PUT",
            "user",
            {"password": payload.password.get_secret_value()},
            authorization=authorization,
        )
        with engine.begin() as conn:
            conn.execute(
                profiles.update()
                .where(profiles.c.id == actor["id"])
                .values(pending=False)
            )
            audit(conn, actor, actor["id"], "Completed first login")
        return {"ok": True}

    return router
