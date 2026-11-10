import uuid
from sqlalchemy import Column, String, Integer, Text, ForeignKey
from sqlalchemy.orm import relationship
from app.database import Base

class ContractObligation(Base):
    __tablename__ = "contract_obligations"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    contract_id = Column(String(36), ForeignKey("contracts.id", ondelete="CASCADE"), nullable=False)
    party = Column(String(20), default="VENDOR", nullable=False)  # VENDOR, CLIENT
    obligation_title = Column(String(255), nullable=False)
    due_days_from_start = Column(Integer, default=30, nullable=False)
    recurring_cycle = Column(String(50), default="ONE_OFF", nullable=False)  # ONE_OFF, MONTHLY, QUARTERLY, ANNUAL
    penalty_trigger = Column(Text, nullable=True)
    structured_json = Column(Text, nullable=True)

    contract = relationship("Contract", back_populates="obligations")

