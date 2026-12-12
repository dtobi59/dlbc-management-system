from pydantic import BaseModel
from typing import Any


class Change(BaseModel):
    model_config = {"strict": True, "extra": "forbid"}
    version: int
    value: Any
