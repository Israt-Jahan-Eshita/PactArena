import uuid
from sqlalchemy import Column, String, Integer, Boolean, Text
from app.database import Base

class PlaybookRule(Base):
    __tablename__ = "playbook_rules"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    rule_code = Column(String(50), unique=True, index=True, nullable=False)  # e.g., CUAD-TERM-001 to 105
    cuad_category = Column(String(100), index=True, nullable=False)  # one of 41 CUAD v1 categories
    playbook_type = Column(String(50), index=True, nullable=False)  # "IT_EXPORTER", "NRB_CROSS_BORDER", "SAAS_VENDOR"
    rule_title = Column(String(255), nullable=False)
    risk_weight = Column(Integer, default=5, nullable=False)  # 1 to 10
    detection_pattern = Column(Text, nullable=True)
    gold_standard_clause = Column(Text, nullable=True)
    is_active = Column(Boolean, default=True, nullable=False)
