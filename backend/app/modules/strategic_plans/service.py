import copy

from app.core.exceptions import fail
from app.shared.validation import index, required


def validate_plans(value):
    if not isinstance(value, dict):
        fail(422, "Invalid plans")
    for year, p in value.items():
        if (
            not year.isdigit()
            or len(year) != 4
            or not isinstance(p, dict)
            or not isinstance(p.get("quarters"), dict)
        ):
            fail(422, "Invalid year plan")
        for n in index(p.get("noticeBoard")).values():
            required(n, "title")
        for q in p["quarters"].values():
            if not isinstance(q, dict):
                fail(422, "Invalid quarter")
            for a in index(q.get("activities")).values():
                required(a, "activity")
                if a.get("executionStatus") not in ("executed", "not_executed"):
                    fail(422, "Invalid execution status")


def strip_status(value):
    v = copy.deepcopy(value)
    for p in v.values():
        for q in p["quarters"].values():
            for a in q["activities"]:
                a.pop("executionStatus", None)
    return v
