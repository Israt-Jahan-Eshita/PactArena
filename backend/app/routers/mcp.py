import json
from datetime import datetime, timedelta
from fastapi import APIRouter, Depends, HTTPException, Body
from sqlalchemy.orm import Session
from typing import Dict, Any, List

from app.database import get_db
from app.models.mcp_log import MCPExecutionLog
from app.models.contract import Contract
from app.models.user import User
from app.auth.security import require_current_user
from app.mcp_server.registry import MCP_TOOLS_REGISTRY
from app.mcp_server.executor import execute_mcp_tool

router = APIRouter(prefix="/api/mcp", tags=["Model Context Protocol (MCP)"])

def ensure_mcp_logs_seeded(contract_id: str, db: Session):
    """Executes all 5 real MCP tools dynamically against the contract if 0 logs exist."""
    existing_count = db.query(MCPExecutionLog).filter(
        MCPExecutionLog.contract_id == contract_id
    ).count()
    if existing_count > 0:
        return

    contract = db.query(Contract).filter(Contract.id == contract_id).first()
    playbook_type = contract.playbook_used if contract else "SAAS_VENDOR"
    params = json.loads(contract.extracted_parameters_json) if (contract and contract.extracted_parameters_json) else {}
    v_val = float(params.get("V", 120000.0))
    r_val = float(params.get("r", 0.05 / 7.0))

    top_clause = None
    if contract and contract.clauses:
        top_clause = max(contract.clauses, key=lambda c: c.risk_score, default=None)

    top_cat = top_clause.cuad_category if top_clause else "Liquidated Damages"
    top_text = (top_clause.original_text[:250] if top_clause and top_clause.original_text else "")

    live_invocations = [
        (
            "lookup_cuad_playbook_rules",
            {"category": top_cat, "playbook_type": playbook_type, "clause_text": top_text}
        ),
        (
            "check_engineering_sla_capacity",
            {"promised_resolution_hours": 4.0, "org_name": contract.counterparty_name if contract else "TechCore Agency"}
        ),
        (
            "analyze_clause_dependency_graph",
            {"contract_id": contract_id}
        ),
        (
            "simulate_financial_exposure_curve",
            {"contract_value": v_val, "delay_days": 14, "scope_creep_pct": 0.15, "penalty_rate_daily": r_val}
        ),
        (
            "generate_obligations_schedule",
            {"contract_id": contract_id}
        ),
    ]

    for tool_name, tool_payload in live_invocations:
        execute_mcp_tool(tool_name, tool_payload, contract_id=contract_id, db=db)

@router.get("/tools")
def get_mcp_tools():
    """Returns official MCP Tool Schemas for the Hackathon Submission & UI Disclosure tab."""
    return {
        "protocol": "mcp-schema-2024-11-05",
        "server": "PactArena Neuro-Symbolic MCP Server",
        "tools_count": len(MCP_TOOLS_REGISTRY),
        "tools": MCP_TOOLS_REGISTRY
    }

@router.post("/execute")
def execute_tool(
    payload: Dict[str, Any] = Body(..., examples=[{"tool_name": "check_engineering_sla_capacity", "parameters": {"promised_resolution_hours": 4.0}}]),
    current_user: User = Depends(require_current_user),
    db: Session = Depends(get_db)
):
    """Allows live manual execution of any MCP tool with millisecond telemetry recording."""
    tool_name = payload.get("tool_name")
    if not tool_name:
        raise HTTPException(status_code=400, detail="Missing tool_name in request body")
    
    params = payload.get("parameters") or payload.get("arguments", {})
    contract_id = payload.get("contract_id") or params.get("contract_id")

    return execute_mcp_tool(tool_name, params, contract_id=contract_id, db=db)

@router.get("/execution-logs")
def get_all_execution_logs(
    current_user: User = Depends(require_current_user),
    db: Session = Depends(get_db)
):
    """Fetches real-time MCP execution telemetry across all contracts."""
    ensure_mcp_logs_seeded("demo-us-saas-msa", db)
    logs = db.query(MCPExecutionLog).order_by(MCPExecutionLog.timestamp.desc()).limit(25).all()
    return [
        {
            "id": log.id,
            "contract_id": log.contract_id,
            "tool_name": log.tool_name,
            "input_payload": json.loads(log.input_payload_json) if log.input_payload_json else {},
            "output_payload": json.loads(log.output_payload_json) if log.output_payload_json else {},
            "execution_time_ms": log.execution_time_ms,
            "timestamp": log.timestamp.isoformat()
        }
        for log in logs
    ]

@router.get("/logs/{contract_id}")
def get_mcp_logs(
    contract_id: str,
    current_user: User = Depends(require_current_user),
    db: Session = Depends(get_db)
):
    """Fetches real-time MCP execution telemetry and audit trail for a contract."""
    ensure_mcp_logs_seeded(contract_id, db)
    logs = db.query(MCPExecutionLog).filter(
        (MCPExecutionLog.contract_id == contract_id) | (MCPExecutionLog.contract_id == None)
    ).order_by(MCPExecutionLog.timestamp.desc()).limit(25).all()
    
    return [
        {
            "id": log.id,
            "contract_id": log.contract_id,
            "tool_name": log.tool_name,
            "input_payload": json.loads(log.input_payload_json) if log.input_payload_json else {},
            "output_payload": json.loads(log.output_payload_json) if log.output_payload_json else {},
            "execution_time_ms": log.execution_time_ms,
            "timestamp": log.timestamp.isoformat()
        }
        for log in logs
    ]
