import copy

from sqlalchemy.exc import DataError, IntegrityError

from app.core.exceptions import fail
from app.core.permissions import editable, offering, view
from app.modules.attendance.service import validate as validate_attendance
from app.modules.audit.service import record
from app.modules.directory.service import validate as validate_directory
from app.modules.newcomers.service import validate as validate_newcomers
from app.modules.portal import locations, repository
from app.modules.rosters.service import validate as validate_rosters
from app.modules.rosters.service import validate_workers
from app.modules.services.service import validate as validate_services
from app.modules.strategic_plans.service import strip_status, validate_plans
from app.shared.constants import DEFAULT, MODULES
from app.shared.schemas import Change
from app.shared.validation import index

VALIDATORS = dict(
    people=validate_directory,
    newcomers=validate_newcomers,
    attendance=validate_attendance,
    weeklyServices=validate_services,
    rosters=validate_rosters,
)


def write(engine, lock, module: str, payload: Change, actor):
    if module not in MODULES:
        fail(404, "Unknown module")
    if actor["role"] == "public_member" or (
        actor["role"] == "usher_entry" and module not in ("attendance", "newcomers")
    ):
        fail(403, "Module write denied")
    with lock, engine.begin() as conn:
        row = repository.load(conn, lock=True)
        if payload.version != row["version"]:
            fail(409, "Records changed; reload and retry")
        choices = locations.approved(conn)
        state = copy.deepcopy(row["data"])
        old = state[module]
        new = copy.deepcopy(payload.value)
        role = actor["role"]
        edit = editable(actor, state, MODULES[module])
        action = "Edited"
        if module == "faPolicy":
            if role != "head_pastor":
                fail(403, "Head Pastor only")
            if (
                not isinstance(new, dict)
                or set(new) != set(DEFAULT["faPolicy"])
                or type(new["canEdit"]) is not bool
                or not isinstance(new["restrictedModules"], dict)
                or set(new["restrictedModules"])
                != set(DEFAULT["faPolicy"]["restrictedModules"])
                or any(type(v) is not bool for v in new["restrictedModules"].values())
            ):
                fail(422, "Invalid policy")
            action = "Permission Changed"
        elif module == "plansByYear":
            validate_plans(new)
            if not edit:
                if role != "full_access" or strip_status(old) != strip_status(new):
                    fail(403, "Cannot edit plan")
                action = "Execution Status Changed"
        else:
            before = index(old)
            after = index(new)
            added = after.keys() - before.keys()
            removed = before.keys() - after.keys()
            changed = {k for k in before.keys() & after.keys() if before[k] != after[k]}
            if module == "attendance" and not offering(actor, state):
                for k, r in after.items():
                    r["offeringPln"] = before.get(k, {}).get("offeringPln", 0)
                changed = {
                    k for k in before.keys() & after.keys() if before[k] != after[k]
                }
            if module == "attendance":
                for k in before.keys() & after.keys():
                    after[k]["recordedBy"] = before[k]["recordedBy"]
                changed = {
                    k for k in before.keys() & after.keys() if before[k] != after[k]
                }
            if not edit and not (
                role == "usher_entry"
                and module in ("attendance", "newcomers")
                and [k for k in after if k in before] == list(before)
                and not removed
                and not changed
            ):
                fail(403, "Module write denied")
            if module == "people":
                for key in added | changed | removed:
                    old_person = before.get(key, {})
                    person = after.get(key, {})
                    if (
                        person.get("category") == "Worker"
                        and old_person.get("category") != "Worker"
                    ):
                        fail(422, "Use the worker invitation form to add a worker.")
                    if any(
                        person.get(field) != old_person.get(field)
                        for field in ("email", "profileId")
                    ):
                        fail(
                            422,
                            "Worker login links cannot be changed through directory edits.",
                        )
                    if old_person.get("profileId") and (
                        person.get("category") != "Worker"
                        or person.get("fullName") != old_person["fullName"]
                    ):
                        fail(
                            422,
                            "Use account management to rename or disable a linked worker.",
                        )
            if module == "rosters":
                workers = {
                    p["fullName"].strip()
                    for p in state["people"]
                    if p["category"] == "Worker"
                }
            for k, r in after.items():
                VALIDATORS[module](r)
                if r.get("location") != before.get(k, {}).get("location"):
                    locations.validate_location(r.get("location"), choices)
                if module == "rosters" and k in added | changed:
                    validate_workers(r, before.get(k, {}), workers)
                if module == "attendance":
                    if k in added:
                        r["recordedBy"] = actor["name"]
                    elif k in before:
                        r["recordedBy"] = before[k]["recordedBy"]
            if module == "attendance":
                keys = [
                    (r["date"], r["location"].casefold(), r["serviceType"].casefold())
                    for r in new
                ]
                if len(keys) != len(set(keys)):
                    fail(409, "Duplicate attendance session")
            action = (
                "Created"
                if added and not removed and not changed
                else "Deleted"
                if removed and not added and not changed
                else "Edited"
            )
        state[module] = new
        events = []
        if old != new:
            record(state, actor, action, module)
            events = [state["activityLog"][0]]
        version = row["version"] + 1
        try:
            result = repository.save(conn, row["version"], state, module, events)
        except IntegrityError:
            fail(422, "Record violates database constraints")
        except (ValueError, TypeError, OverflowError, DataError):
            fail(422, "Unsupported or invalid record fields")
        if result != 1:
            fail(409, "Concurrent update")
        return {
            **view(actor, repository.load(conn)["data"], version),
            "locations": choices,
        }
