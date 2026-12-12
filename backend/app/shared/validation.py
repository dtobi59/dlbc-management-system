from datetime import date

from app.core.exceptions import fail


def index(rows):
    if not isinstance(rows, list):
        fail(422, "Expected list")
    out = {}
    for r in rows:
        if (
            not isinstance(r, dict)
            or not isinstance(r.get("id"), str)
            or not r["id"]
            or r["id"] in out
        ):
            fail(422, "Unique record IDs required")
        out[r["id"]] = r
    return out


def required(r, key):
    if not isinstance(r.get(key), str) or not r[key].strip():
        fail(422, f"{key} required")


def valid_date(r, key):
    try:
        date.fromisoformat(r[key])
    except (ValueError, TypeError, KeyError):
        fail(422, f"Invalid {key}")
