from typing import NoReturn

from fastapi import HTTPException


def fail(code, message) -> NoReturn:
    raise HTTPException(code, message)
