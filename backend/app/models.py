
from typing import Literal

from pydantic import BaseModel, Field


class RouteRequest(BaseModel):
    origin: str
    destination: str
    cargo_type: str
    containers: int = Field(gt=0)



class QuotationRequest(BaseModel):
    origin: str
    destination: str
    cargo_type: str
    containers: int = Field(gt=0)
    selected_route_id: str | None = None



class RegisterRequest(BaseModel):
    name: str
    country: str
    phone: str
    email: str
    password: str = Field(min_length=8)


class LoginRequest(BaseModel):
    email: str
    password: str


class QuotationSaveRequest(BaseModel):
    user_id: int = Field(gt=0)
    origin: str
    destination: str
    cargo_type: str
    containers: int = Field(gt=0)

    # Customer's preferred route
    selected_option: Literal[
        "cheapest",
        "fastest",
        "balanced"
    ] = "balanced"

    route_result: dict
