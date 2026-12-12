from typing import Any

from pydantic import BaseModel


class Change(BaseModel):
    model_config = {"strict": True, "extra": "forbid"}
    version: int
    value: Any
