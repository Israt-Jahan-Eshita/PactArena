import json
from fastapi import APIRouter, Depends, HTTPException, Body
from sqlalchemy.orm import Session
from typing import Dict, Any, List

from app.database import get_db
from app.models.mcp_log import MCPExecutionLog
from app.mcp_server.registry import MCP_TOOLS_REGISTRY
from app.mcp_server.executor import execute_mcp_tool

router = APIRouter(prefix="/api/mcp", tags=["Model Context Protocol (MCP)"])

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
    db: Session = Depends(get_db)
):
    """Allows live manual execution of any MCP tool with millisecond telemetry recording."""
    tool_name = payload.get("tool_name")
    if not tool_name:
        raise HTTPException(status_code=400, detail="Missing tool_name in request body")
    
    params = payload.get("parameters", {})
    contract_id = payload.get("contract_id") or params.get("contract_id")

    return execute_mcp_tool(tool_name, params, contract_id=contract_id, db=db)

@router.get("/logs/{contract_id}")
def get_mcp_logs(contract_id: str, db: Session = Depends(get_db)):
    """Fetches real-time MCP execution telemetry and audit trail for a contract."""
    logs = db.query(MCPExecutionLog).filter(MCPExecutionLog.contract_id == contract_id).order_by(MCPExecutionLog.timestamp.desc()).limit(20).all()
    
    return [
        {
            "id": log.id,
            "tool_name": log.tool_name,
            "input_payload": json.loads(log.input_payload_json) if log.input_payload_json else {},
            "output_payload": json.loads(log.output_payload_json) if log.output_payload_json else {},
            "execution_time_ms": log.execution_time_ms,
            "timestamp": log.timestamp.isoformat()
        }
        for log in logs
    ]
