from app.core.exceptions import fail
from app.shared.validation import required, valid_date


def validate(r):
    required(r, "fullName")
    valid_date(r, "visitDate")
    if type(r.get("archived")) is not bool:
        fail(422, "Invalid archive state")
    if r.get("status") not in ("First-Timer", "Second Visit", "Established"):
        fail(422, "Invalid newcomer status")
