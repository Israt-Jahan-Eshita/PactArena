import uuid
from datetime import datetime
from sqlalchemy import Column, String, Float, DateTime, Text, ForeignKey
from sqlalchemy.orm import relationship
from app.database import Base

class Contract(Base):
    __tablename__ = "contracts"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=True)
    title = Column(String(255), nullable=False)
    counterparty_name = Column(String(255), default="Counterparty Inc.", nullable=False)
    jurisdiction = Column(String(100), default="State of Delaware, USA", nullable=False)
    playbook_used = Column(String(50), default="SAAS_VENDOR", nullable=False)  # IT_EXPORTER, NRB_CROSS_BORDER, SAAS_VENDOR
    raw_text = Column(Text, nullable=False)
    extracted_parameters_json = Column(Text, nullable=True)  # JSON {V, r, t_grace, L_cap, W_unpaid, etc.}
    overall_risk_score = Column(Float, default=0.0, nullable=False)  # 0 to 100
    status = Column(String(50), default="ANALYZED", nullable=False)  # PENDING, ANALYZED, REDLINED, SIGNED
    created_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", back_populates="contracts")
    clauses = relationship("ContractClause", back_populates="contract", cascade="all, delete-orphan", order_by="ContractClause.clause_number")
    graph_edges = relationship("ClauseGraphEdge", back_populates="contract", cascade="all, delete-orphan")
    obligations = relationship("ContractObligation", back_populates="contract", cascade="all, delete-orphan")
    mcp_logs = relationship("MCPExecutionLog", back_populates="contract", cascade="all, delete-orphan")
    deal_members = relationship("ContractMember", back_populates="contract", cascade="all, delete-orphan")
    audit_diff_logs = relationship("AuditDiffLog", back_populates="contract", cascade="all, delete-orphan", order_by="AuditDiffLog.timestamp.desc()")
    vault_findings = relationship("EvidenceVaultFinding", back_populates="contract", cascade="all, delete-orphan", order_by="EvidenceVaultFinding.timestamp_ms.desc()")
