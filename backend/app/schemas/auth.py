from pydantic import BaseModel, EmailStr
from typing import Optional
from datetime import datetime

class UserRegisterRequest(BaseModel):
    full_name: str
    email: EmailStr
    password: str
    organization_type: Optional[str] = "AGENCY"  # FREELANCER, AGENCY, NRB_INVESTOR

class UserLoginRequest(BaseModel):
    email: EmailStr
    password: str

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    role: str
    email: str
    full_name: str
    organization_type: str

class UserResponse(BaseModel):
    id: str
    full_name: str
    email: str
    role: str
    organization_type: str
    created_at: datetime

    class Config:
        from_attributes = True

class DemoSwitchRequest(BaseModel):
    target_role: str  # "USER" or "SUPER_ADMIN"

