from app.core.exceptions import fail
from app.shared.validation import required, valid_date


def validate(r):
    required(r, "name")
    required(r, "schedule")
