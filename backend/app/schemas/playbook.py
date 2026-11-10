from pydantic import BaseModel
from typing import Optional

class RuleUpdateRequest(BaseModel):
    is_active: Optional[bool] = None
    risk_weight: Optional[int] = None
    rule_title: Optional[str] = None
    detection_pattern: Optional[str] = None
    gold_standard_clause: Optional[str] = None

class PlaybookRuleResponse(BaseModel):
    id: str
    rule_code: str
    cuad_category: str
    playbook_type: str
    rule_title: str
    risk_weight: int
    detection_pattern: Optional[str]
    gold_standard_clause: Optional[str]
    is_active: bool

    class Config:
        from_attributes = True

