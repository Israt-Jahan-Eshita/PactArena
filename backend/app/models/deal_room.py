import uuid
from datetime import datetime
from sqlalchemy import Column, String, Text, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from app.database import Base

class ContractMember(Base):
    __tablename__ = "contract_members"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    contract_id = Column(String(36), ForeignKey("contracts.id", ondelete="CASCADE"), nullable=False, index=True)
    user_email = Column(String(255), nullable=False)
    full_name = Column(String(255), nullable=False)
    deal_role = Column(String(50), nullable=False, default="ASSIGNED_STAFF")  # CLIENT, ASSIGNED_STAFF, LEGAL_AUDITOR, VENDOR
    status = Column(String(50), nullable=False, default="ACTIVE")  # ACTIVE, DISABLED, REVOKED
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    contract = relationship("Contract", back_populates="deal_members")


class AuditDiffLog(Base):
    __tablename__ = "audit_diff_logs"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    contract_id = Column(String(36), ForeignKey("contracts.id", ondelete="CASCADE"), nullable=True, index=True)
    actor_email = Column(String(255), nullable=False, default="admin@pactarena.ai")
    actor_role = Column(String(50), nullable=False, default="SUPER_ADMIN")
    action_type = Column(String(50), nullable=False)  # RULE_UPDATED, REDLINE_APPLIED, MEMBER_DISABLED, MEMBER_REACTIVATED, MEMBER_ADDED
    old_value = Column(Text, nullable=True)
    new_value = Column(Text, nullable=True)
    diff_summary = Column(Text, nullable=False)
    timestamp = Column(DateTime, default=datetime.utcnow)

    contract = relationship("Contract", back_populates="audit_diff_logs")

