from fastapi import HTTPException


def fail(code, message):
    raise HTTPException(code, message)
