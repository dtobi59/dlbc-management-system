from app.core.exceptions import fail
from app.shared.validation import required, valid_date


def validate(r):
    required(r, "fullName")
    if r.get("category") not in ("Worker", "Member"):
        fail(422, "Invalid category")
    if r.get("category") == "Member":
        r["accessRole"] = "member"
    if not isinstance(r.get("units"), list):
        fail(422, "Units must be a list")
