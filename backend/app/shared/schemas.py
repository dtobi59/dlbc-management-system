from pydantic import BaseModel
from typing import Any

class Change(BaseModel):
    version:int
    value:Any
