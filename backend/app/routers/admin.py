from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import List, Optional

from app.database import get_db
from app.models.playbook import PlaybookRule
from app.models.sla import SLATelemetryProfile
from app.models.user import User
from app.models.deal_room import AuditDiffLog
from app.schemas.playbook import PlaybookRuleResponse, RuleUpdateRequest
from app.auth.security import require_admin_user, require_current_user, get_current_user

router = APIRouter(tags=["Playbook Rules & Admin Governance"])

# Step 6 Deliverable: GET /api/playbooks/rules (Public or authenticated)
@router.get("/api/playbooks/rules", response_model=List[PlaybookRuleResponse])
def get_playbook_rules(
    playbook_type: Optional[str] = Query(None, description="Filter by IT_EXPORTER, NRB_CROSS_BORDER, or SAAS_VENDOR"),
    cuad_category: Optional[str] = Query(None, description="Filter by 41 CUAD v1 categories"),
    current_user: User = Depends(require_current_user),
    db: Session = Depends(get_db)
):
    query = db.query(PlaybookRule)
    if playbook_type:
        query = query.filter(PlaybookRule.playbook_type == playbook_type.upper())
    if cuad_category:
        query = query.filter(PlaybookRule.cuad_category.ilike(f"%{cuad_category}%"))
    return query.order_by(PlaybookRule.rule_code).all()

# Super Admin endpoints
@router.get("/api/admin/rules", response_model=List[PlaybookRuleResponse])
def list_all_rules_admin(
    current_user: User = Depends(require_admin_user),
    db: Session = Depends(get_db)
):
    return db.query(PlaybookRule).order_by(PlaybookRule.rule_code).all()

@router.put("/api/admin/rules/{rule_id}", response_model=PlaybookRuleResponse)
def update_playbook_rule(
    rule_id: str,
    update_data: RuleUpdateRequest,
    current_user: User = Depends(require_admin_user),
    db: Session = Depends(get_db)
):
    rule = db.query(PlaybookRule).filter(PlaybookRule.id == rule_id).first()
    if not rule:
        raise HTTPException(status_code=404, detail="Rule not found")
    
    actor_email = current_user.email
    actor_role = current_user.role
    
    old_weight = rule.risk_weight
    old_active = rule.is_active
    changes = []

    if update_data.is_active is not None and update_data.is_active != rule.is_active:
        rule.is_active = update_data.is_active
        changes.append(f"Status changed to {'ACTIVE' if rule.is_active else 'DISABLED'}")
    if update_data.risk_weight is not None and update_data.risk_weight != rule.risk_weight:
        new_w = max(1, min(10, update_data.risk_weight))
        changes.append(f"Risk Weight changed from {old_weight} to {new_w}")
        rule.risk_weight = new_w
    if update_data.rule_title is not None and update_data.rule_title != rule.rule_title:
        rule.rule_title = update_data.rule_title
        changes.append("Title updated")
    if update_data.detection_pattern is not None and update_data.detection_pattern != rule.detection_pattern:
        rule.detection_pattern = update_data.detection_pattern
        changes.append("Keywords pattern updated")
    if update_data.gold_standard_clause is not None and update_data.gold_standard_clause != rule.gold_standard_clause:
        rule.gold_standard_clause = update_data.gold_standard_clause
        changes.append("Arbiter standard compromise clause modified")
        
    db.commit()
    db.refresh(rule)

    # Record transparent Audit Diff Log
    try:
        diff_summary = f"{actor_role} updated Rule {rule.rule_code} ({rule.rule_title}): {', '.join(changes) if changes else 'Calibrated configuration'}"
        diff_log = AuditDiffLog(
            contract_id=None,
            actor_email=actor_email,
            actor_role=actor_role,
            action_type="RULE_UPDATED",
            old_value=f"Weight: {old_weight}, Active: {old_active}",
            new_value=f"Weight: {rule.risk_weight}, Active: {rule.is_active}",
            diff_summary=diff_summary
        )
        db.add(diff_log)
        db.commit()
    except Exception as log_err:
        print(f"Warning: Could not record audit diff: {log_err}")

    return rule

@router.get("/api/admin/audit-diffs")
def list_global_audit_diffs(
    current_user: User = Depends(require_current_user),
    db: Session = Depends(get_db)
):
    """Fetches global transparent audit diffs for governance transparency."""
    logs = db.query(AuditDiffLog).order_by(AuditDiffLog.timestamp.desc()).limit(50).all()
    return [
        {
            "id": l.id,
            "contract_id": l.contract_id,
            "actor_email": l.actor_email,
            "actor_role": l.actor_role,
            "action_type": l.action_type,
            "old_value": l.old_value,
            "new_value": l.new_value,
            "diff_summary": l.diff_summary,
            "timestamp": l.timestamp.isoformat()
        }
        for l in logs
    ]

@router.get("/api/admin/telemetry")
def get_telemetry_profiles(
    current_user: User = Depends(require_admin_user),
    db: Session = Depends(get_db)
):
    profiles = db.query(SLATelemetryProfile).all()
    rules_count = db.query(PlaybookRule).count()
    active_rules_count = db.query(PlaybookRule).filter(PlaybookRule.is_active == True).count()
    
    return {
        "rules_overview": {
            "total_rules": rules_count,
            "active_rules": active_rules_count,
            "cuad_v1_categories_covered": 41,
            "playbooks": ["IT_EXPORTER", "NRB_CROSS_BORDER", "SAAS_VENDOR"]
        },
        "sla_telemetry_profiles": [
            {
                "id": p.id,
                "org_name": p.org_name,
                "avg_bug_fix_hours": p.avg_bug_fix_hours,
                "p90_delivery_buffer_days": p.p90_delivery_buffer_days,
                "max_safe_penalty_pct": p.max_safe_penalty_pct,
                "historical_on_time_rate": p.historical_on_time_rate
            } for p in profiles
        ]
    }


@router.get("/api/admin/benchmark-metrics")
def get_cuad_benchmark_metrics():
    """Returns reproducible CUAD v1 precision/recall/F1, graph cycle F1, and PII shield metrics."""
    import json
    import os

    metrics_path = os.path.join(
        os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))),
        "seed_data",
        "cuad_benchmark_metrics.json",
    )
    if not os.path.exists(metrics_path):
        raise HTTPException(status_code=404, detail="Benchmark metrics not generated yet")
    with open(metrics_path, "r", encoding="utf-8") as f:
        return json.load(f)

