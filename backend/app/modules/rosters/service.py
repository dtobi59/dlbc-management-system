from collections import Counter

from app.core.exceptions import fail
from app.shared.validation import required, valid_date


def validate(r):
    valid_date(r, "date")
    required(r, "location")
    required(r, "serviceType")
    if not isinstance(r.get("assignments"), list):
        fail(422, "Assignments required")
    for a in r["assignments"]:
        if not isinstance(a, dict):
            fail(422, "Invalid assignment")
        for k in ("time", "slot", "worker"):
            required(a, k)


def validate_workers(roster, previous, workers):
    # Keep historical assignments even after a worker leaves the directory.
    def key(slot):
        return slot["time"], slot["slot"], slot["worker"]

    historical = Counter(key(a) for a in previous.get("assignments", []))
    for slot in roster["assignments"]:
        if slot["worker"] == "Unassigned" or slot["worker"] in workers:
            continue
        if historical[key(slot)] <= 0:
            fail(
                422,
                "Select a current worker from the directory or leave the slot unassigned.",
            )
        historical[key(slot)] -= 1
