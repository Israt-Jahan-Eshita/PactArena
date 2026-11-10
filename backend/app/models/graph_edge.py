import uuid
from sqlalchemy import Column, String, Boolean, Text, ForeignKey
from sqlalchemy.orm import relationship
from app.database import Base

class ClauseGraphEdge(Base):
    __tablename__ = "clause_graph_edges"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    contract_id = Column(String(36), ForeignKey("contracts.id", ondelete="CASCADE"), nullable=False)
    source_clause_id = Column(String(36), nullable=False)
    target_clause_id = Column(String(36), nullable=False)
    relationship_type = Column(String(50), nullable=False)  # TRIGGERS_PENALTY, BLOCKS_PAYMENT, OVERRIDES_CAP, CIRCULAR_DEADLOCK
    is_in_cycle = Column(Boolean, default=False, nullable=False)
    trap_explanation = Column(Text, nullable=True)

    contract = relationship("Contract", back_populates="graph_edges")

