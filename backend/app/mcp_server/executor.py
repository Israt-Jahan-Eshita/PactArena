import json
import time
import logging
from typing import Dict, Any
from sqlalchemy.orm import Session
from scipy import stats

from app.database import SessionLocal
from app.models.playbook import PlaybookRule
from app.models.sla import SLATelemetryProfile
from app.models.contract import Contract
from app.models.clause import ContractClause
from app.models.mcp_log import MCPExecutionLog
from app.services.graph_engine import ContractGraphEngine
from app.services.math_simulator import calculate_worst_case_exposure, run_monte_carlo_simulation

logger = logging.getLogger(__name__)

def execute_mcp_tool(tool_name: str, payload: Dict[str, Any], contract_id: str = None, db: Session = None) -> Dict[str, Any]:
    """
    Executes a registered MCP Tool with millisecond latency measurement
    and automatic PostgreSQL audit logging in mcp_execution_logs.
    """
    start_time = time.perf_counter()
    close_db_after = False
    if db is None:
        db = SessionLocal()
        close_db_after = True

    result_data = {}
    status_str = "SUCCESS"

    try:
        # Tool 1: lookup_cuad_playbook_rules
        if tool_name == "lookup_cuad_playbook_rules":
            clause_text = payload.get("clause_text", "").lower()
            category = payload.get("category")
            playbook_type = payload.get("playbook_type")
            
            query = db.query(PlaybookRule).filter(PlaybookRule.is_active == True)
            if playbook_type:
                query = query.filter(PlaybookRule.playbook_type == playbook_type.upper())
            if category:
                query = query.filter(PlaybookRule.cuad_category.ilike(f"%{category}%"))
            
            all_rules = query.all()
            matched = []
            for r in all_rules:
                # Score keyword match
                keywords = [w for w in (r.rule_title + " " + r.cuad_category).lower().split() if len(w) > 3]
                matches = sum(1 for kw in keywords if kw in clause_text)
                if matches > 0 or not clause_text:
                    matched.append({
                        "rule_code": r.rule_code,
                        "cuad_category": r.cuad_category,
                        "rule_title": r.rule_title,
                        "risk_weight": r.risk_weight,
                        "gold_standard_clause": r.gold_standard_clause
                    })
            result_data = {
                "matched_count": len(matched),
                "rules": matched[:5]
            }

        # Tool 2: check_engineering_sla_capacity
        elif tool_name == "check_engineering_sla_capacity":
            promised_hours = float(payload.get("promised_resolution_hours", 4.0))
            org_name = payload.get("org_name")
            
            profile = None
            if org_name:
                profile = db.query(SLATelemetryProfile).filter(SLATelemetryProfile.org_name.ilike(f"%{org_name}%")).first()
            if not profile:
                profile = db.query(SLATelemetryProfile).first()

            if profile:
                # Calculate breach probability using normal CDF approximation
                # Mean: avg_bug_fix_hours, Std: (p90 - mean) / 1.28
                mean_h = profile.avg_bug_fix_hours
                p90_h = 9.5 if profile.avg_bug_fix_hours < 8 else profile.avg_bug_fix_hours * 1.5
                std_h = max(1.0, (p90_h - mean_h) / 1.28)
                
                # Probability that actual resolution time > promised_hours
                breach_prob = float(round((1.0 - stats.norm.cdf(promised_hours, loc=mean_h, scale=std_h)) * 100.0, 1))
                is_safe = bool(breach_prob < 20.0)
                
                result_data = {
                    "org_name": profile.org_name,
                    "promised_hours": float(promised_hours),
                    "historical_mean_hours": float(mean_h),
                    "historical_p90_hours": float(p90_h),
                    "breach_probability_pct": float(breach_prob),
                    "is_safe": bool(is_safe),
                    "verdict": "FEASIBLE" if is_safe else "HIGH_RISK_BREACH_IMMINENT",
                    "telemetry_source": "PostgreSQL: sla_telemetry_profiles"
                }
            else:
                result_data = {"error": "No SLA telemetry profiles found."}

        # Tool 3: analyze_clause_dependency_graph
        elif tool_name == "analyze_clause_dependency_graph":
            c_id = payload.get("contract_id") or contract_id
            contract = db.query(Contract).filter(Contract.id == c_id).first()
            if not contract:
                result_data = {"error": f"Contract {c_id} not found."}
            else:
                clauses_data = [
                    {
                        "id": cl.id,
                        "clause_number": cl.clause_number,
                        "title": cl.cuad_category,
                        "cuad_category": cl.cuad_category,
                        "risk_level": cl.risk_level,
                        "risk_score": cl.risk_score,
                        "page_number": cl.page_number,
                        "original_text": cl.original_text
                    }
                    for cl in contract.clauses
                ]
                edges_data = [
                    {
                        "source": ed.source_clause_id,
                        "target": ed.target_clause_id,
                        "relationship_type": ed.relationship_type,
                        "trap_explanation": ed.trap_explanation
                    }
                    for ed in contract.graph_edges
                ]
                engine = ContractGraphEngine()
                engine.build_graph(clauses_data, edges_data)
                result_data = engine.export_react_flow_topology()

        # Tool 4: simulate_financial_exposure_curve
        elif tool_name == "simulate_financial_exposure_curve":
            v = float(payload.get("contract_value", 100000))
            delay = int(payload.get("delay_days", 14))
            creep = float(payload.get("scope_creep_pct", 0.15))
            r = float(payload.get("penalty_rate_daily", 0.05 / 7.0))
            
            result_data = run_monte_carlo_simulation(
                contract_value=v,
                unpaid_wip=v * 0.3,
                penalty_rate_daily=r,
                delay_days_input=delay,
                scope_creep_pct_input=creep
            )

        # Tool 5: generate_obligations_schedule
        elif tool_name == "generate_obligations_schedule":
            c_id = payload.get("contract_id") or contract_id
            contract = db.query(Contract).filter(Contract.id == c_id).first()
            if not contract:
                result_data = {"error": f"Contract {c_id} not found."}
            else:
                obligations = [
                    {
                        "id": ob.id,
                        "party": ob.party,
                        "title": ob.obligation_title,
                        "due_days": ob.due_days_from_start,
                        "cycle": ob.recurring_cycle,
                        "penalty_trigger": ob.penalty_trigger
                    }
                    for ob in contract.obligations
                ]
                result_data = {
                    "contract_id": c_id,
                    "title": contract.title,
                    "total_obligations": len(obligations),
                    "schedule": obligations
                }

        else:
            result_data = {"error": f"Unknown MCP tool: {tool_name}"}
            status_str = "ERROR"

    except Exception as e:
        logger.error(f"Error executing MCP tool {tool_name}: {e}")
        result_data = {"error": str(e)}
        status_str = "ERROR"

    elapsed_ms = round((time.perf_counter() - start_time) * 1000, 2)

    # Save execution log to PostgreSQL
    try:
        log_entry = MCPExecutionLog(
            contract_id=contract_id if contract_id else payload.get("contract_id"),
            tool_name=tool_name,
            input_payload_json=json.dumps(payload),
            output_payload_json=json.dumps(result_data),
            execution_time_ms=elapsed_ms
        )
        db.add(log_entry)
        db.commit()
    except Exception as db_err:
        logger.warning(f"Could not persist MCP log: {db_err}")

    if close_db_after:
        db.close()

    return {
        "tool_name": tool_name,
        "status": status_str,
        "execution_time_ms": elapsed_ms,
        "output": result_data
    }
