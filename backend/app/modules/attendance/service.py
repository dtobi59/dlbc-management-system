from datetime import date
from decimal import Decimal, InvalidOperation

from app.core.exceptions import fail
from app.shared.constants import COUNTS
from app.shared.validation import required, valid_date


def validate(r):
    valid_date(r, "date")
    required(r, "location")
    required(r, "serviceType")
    for k in COUNTS:
        v = r.get(k, 0)
        if type(v) is not int or v < 0 or v > 2147483647:
            fail(422, "Attendance must be nonnegative integers")
        r[k] = v
    try:
        money = Decimal(str(r.get("offeringPln", 0)))
        if (
            not money.is_finite()
            or money < 0
            or money > Decimal("100000000")
            or money != money.quantize(Decimal(".01"))
        ):
            raise ValueError()
    except (ValueError, InvalidOperation):
        fail(422, "Invalid offering")
    r["offeringPln"] = float(money)
    for i, k in enumerate(("adults", "youths", "children", "visitors")):
        r[k] = r[COUNTS[2 * i]] + r[COUNTS[2 * i + 1]]
    d = date.fromisoformat(r["date"])
    r["period"] = f"{d.year}-Q{(d.month - 1) // 3 + 1}"
