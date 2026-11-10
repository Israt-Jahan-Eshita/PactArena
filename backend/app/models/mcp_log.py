import uuid
from datetime import datetime
from sqlalchemy import Column, String, Float, DateTime, Text, ForeignKey
from sqlalchemy.orm import relationship
from app.database import Base

class MCPExecutionLog(Base):
    __tablename__ = "mcp_execution_logs"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    contract_id = Column(String(36), ForeignKey("contracts.id", ondelete="CASCADE"), nullable=True)
    tool_name = Column(String(100), nullable=False)
    input_payload_json = Column(Text, nullable=False)
    output_payload_json = Column(Text, nullable=False)
    execution_time_ms = Column(Float, default=0.0, nullable=False)
    timestamp = Column(DateTime, default=datetime.utcnow)

    contract = relationship("Contract", back_populates="mcp_logs")
