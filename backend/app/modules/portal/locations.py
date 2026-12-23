from sqlalchemy import select

from app.core.exceptions import fail
from app.core.models import locations, revision
from app.modules.audit.service import record
from app.modules.portal.relational import append_audit


def approved(conn):
    names = conn.scalars(select(locations.c.name).where(locations.c.approved))
    return sorted(
        names, key=lambda name: (name != "Warsaw", name != "Gliwice", name.casefold())
    )


def validate_location(name, choices):
    if name and name not in choices:
        fail(422, "Select a location from the approved list.")


def add(conn, actor, value):
    if actor["role"] != "head_pastor":
        fail(403, "Head Pastor only")
    name = " ".join(value.split())
    if (
        not name
        or len(name) > 80
        or not any(c.isalpha() for c in name)
        or not name.isprintable()
    ):
        fail(422, "Enter a location name with up to 80 characters.")
    conn.execute(select(revision.c.id).with_for_update()).one()
    if any(n.casefold() == name.casefold() for n in approved(conn)):
        fail(409, "That location already exists.")
    # An unapproved historical reference may already have this exact spelling.
    if not conn.execute(
        locations.update().where(locations.c.name == name).values(approved=True)
    ).rowcount:
        conn.execute(locations.insert().values(name=name, approved=True))
    conn.execute(revision.update().values(version=revision.c.version + 1))
    state: dict = {"activityLog": []}
    record(state, actor, "Created", "Locations")
    state["activityLog"][0].update(targetLabel=name, details="Added location " + name)
    append_audit(conn, state["activityLog"])
    return {"name": name, "locations": approved(conn)}
