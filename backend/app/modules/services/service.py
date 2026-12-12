from app.shared.validation import required


def validate(r):
    required(r, "name")
    required(r, "schedule")
