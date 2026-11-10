import uuid
from datetime import datetime
from sqlalchemy import Column, String, DateTime
from sqlalchemy.orm import relationship
from app.database import Base

class User(Base):
    __tablename__ = "users"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    full_name = Column(String(255), default="Demo User", nullable=False)
    email = Column(String(255), unique=True, index=True, nullable=False)
    password_hash = Column(String(255), nullable=False)
    role = Column(String(50), default="USER", nullable=False)  # "USER", "SUPER_ADMIN"
    organization_type = Column(String(50), default="AGENCY", nullable=False)  # "FREELANCER", "AGENCY", "NRB_INVESTOR"
    created_at = Column(DateTime, default=datetime.utcnow)

    contracts = relationship("Contract", back_populates="user", cascade="all, delete-orphan")
