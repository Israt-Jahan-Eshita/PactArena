import uuid
from sqlalchemy import Column, String, Float
from app.database import Base

class SLATelemetryProfile(Base):
    __tablename__ = "sla_telemetry_profiles"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    org_name = Column(String(255), nullable=False)
    avg_bug_fix_hours = Column(Float, default=8.0, nullable=False)
    p90_delivery_buffer_days = Column(Float, default=7.0, nullable=False)
    max_safe_penalty_pct = Column(Float, default=5.0, nullable=False)
    historical_on_time_rate = Column(Float, default=0.92, nullable=False)
