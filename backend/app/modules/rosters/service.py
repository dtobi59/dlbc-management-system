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
