from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.user import User
from app.schemas.auth import UserRegisterRequest, UserLoginRequest, TokenResponse, UserResponse, DemoSwitchRequest
from app.auth.security import verify_password, get_password_hash, create_access_token, require_current_user

router = APIRouter(prefix="/api/auth", tags=["Authentication"])

@router.post("/register", response_model=TokenResponse)
def register(req: UserRegisterRequest, db: Session = Depends(get_db)):
    existing = db.query(User).filter(User.email == req.email.lower()).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="User with this email already exists"
        )
    user = User(
        full_name=req.full_name,
        email=req.email.lower(),
        password_hash=get_password_hash(req.password),
        role="USER",
        organization_type=req.organization_type or "AGENCY"
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    token = create_access_token({"sub": user.email, "role": user.role})
    return TokenResponse(
        access_token=token,
        role=user.role,
        email=user.email,
        full_name=user.full_name,
        organization_type=user.organization_type
    )

@router.post("/login", response_model=TokenResponse)
def login(req: UserLoginRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == req.email.lower()).first()
    if not user or not verify_password(req.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password"
        )
    token = create_access_token({"sub": user.email, "role": user.role})
    return TokenResponse(
        access_token=token,
        role=user.role,
        email=user.email,
        full_name=user.full_name,
        organization_type=user.organization_type
    )

@router.get("/me", response_model=UserResponse)
def get_me(current_user: User = Depends(require_current_user)):
    return current_user

@router.post("/demo-switch", response_model=TokenResponse)
def demo_switch(req: DemoSwitchRequest, db: Session = Depends(get_db)):
    """1-Click Role Switcher for Hackathon Judges to toggle between USER and SUPER_ADMIN instantly."""
    target_role = "SUPER_ADMIN" if req.target_role.upper() == "SUPER_ADMIN" else "USER"
    demo_email = "admin@pactarena.ai" if target_role == "SUPER_ADMIN" else "demo@pactarena.ai"
    
    user = db.query(User).filter(User.email == demo_email).first()
    if not user:
        # Create user on the fly if not yet seeded
        user = User(
            full_name="Lead Judge (Super Admin)" if target_role == "SUPER_ADMIN" else "Demo Developer (User)",
            email=demo_email,
            password_hash=get_password_hash("demo123"),
            role=target_role,
            organization_type="NRB_INVESTOR" if target_role == "SUPER_ADMIN" else "AGENCY"
        )
        db.add(user)
        db.commit()
        db.refresh(user)
        
    token = create_access_token({"sub": user.email, "role": user.role})
    return TokenResponse(
        access_token=token,
        role=user.role,
        email=user.email,
        full_name=user.full_name,
        organization_type=user.organization_type
    )

