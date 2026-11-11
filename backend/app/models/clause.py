import uuid
from sqlalchemy import Column, String, Integer, Float, Text, Boolean, ForeignKey
from sqlalchemy.orm import relationship
from app.database import Base

class ContractClause(Base):
    __tablename__ = "contract_clauses"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    contract_id = Column(String(36), ForeignKey("contracts.id", ondelete="CASCADE"), nullable=False)
    clause_number = Column(String(50), nullable=False)
    page_number = Column(Integer, default=1, nullable=False)
    cuad_category = Column(String(100), default="General", nullable=False)
    original_text = Column(Text, nullable=False)
    risk_level = Column(String(20), default="SAFE", nullable=False)  # CRITICAL, HIGH, MEDIUM, SAFE
    risk_score = Column(Float, default=0.0, nullable=False)  # 0 to 100
    agent_debate_json = Column(Text, nullable=True)  # JSON {opposing_counsel, user_defender, arbiter_summary}
    redline_options_json = Column(Text, nullable=True)  # JSON {aggressive: {text, prob}, balanced: {text, prob}, fallback: {text, prob}}
    selected_redline = Column(String(50), default="ORIGINAL", nullable=False)  # ORIGINAL, AGGRESSIVE, BALANCED, FALLBACK
    is_saved = Column(Boolean, default=False, nullable=False)

    contract = relationship("Contract", back_populates="clauses")
