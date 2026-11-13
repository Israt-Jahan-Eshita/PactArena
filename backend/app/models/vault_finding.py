import uuid
from datetime import datetime
from sqlalchemy import Column, String, Text, DateTime, ForeignKey, BigInteger
from sqlalchemy.orm import relationship
from app.database import Base


class EvidenceVaultFinding(Base):
    __tablename__ = "evidence_vault_findings"

    id = Column(String(64), primary_key=True, default=lambda: f"vf-{uuid.uuid4().hex[:12]}")
    contract_id = Column(String(36), ForeignKey("contracts.id", ondelete="CASCADE"), nullable=False, index=True)
    user_email = Column(String(255), nullable=False, default="demo@pactarena.ai")
    finding_type = Column(String(50), nullable=False, default="clause")  # clause, trap, financial, agent_note
    title = Column(String(255), nullable=False)
    category = Column(String(120), nullable=False, default="General")
    severity = Column(String(50), nullable=False, default="HIGH")  # CRITICAL, HIGH, MEDIUM, SAFE
    content = Column(Text, nullable=False)
    recommendation = Column(Text, nullable=True)
    timestamp_ms = Column(BigInteger, nullable=False, default=lambda: int(datetime.utcnow().timestamp() * 1000))
    created_at = Column(DateTime, default=datetime.utcnow)

    contract = relationship("Contract", back_populates="vault_findings")

