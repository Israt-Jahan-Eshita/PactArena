from typing import List, Dict, Any

MCP_TOOLS_REGISTRY: List[Dict[str, Any]] = [
    {
        "name": "lookup_cuad_playbook_rules",
        "description": "Searches the 105 canonical rules mapped across 41 CUAD v1 categories to match contract clauses against verified operational/legal risks.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "clause_text": {
                    "type": "string",
                    "description": "Text of the contract clause to audit."
                },
                "category": {
                    "type": "string",
                    "description": "Optional CUAD v1 category filter (e.g., 'Liquidated Damages', 'Termination For Convenience')."
                },
                "playbook_type": {
                    "type": "string",
                    "enum": ["IT_EXPORTER", "NRB_CROSS_BORDER", "SAAS_VENDOR"],
                    "description": "Domain-specific playbook to apply."
                }
            },
            "required": ["clause_text"]
        }
    },
    {
        "name": "check_engineering_sla_capacity",
        "description": "Verifies contractual SLA commitments against the engineering team's historical SLA telemetry profile (P90 resolution time, bug fix capacity) to detect impossible commitments.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "promised_resolution_hours": {
                    "type": "number",
                    "description": "Promised turnaround hours in the contract."
                },
                "org_name": {
                    "type": "string",
                    "description": "Target engineering organization name."
                }
            },
            "required": ["promised_resolution_hours"]
        }
    },
    {
        "name": "analyze_clause_dependency_graph",
        "description": "Executes NetworkX topological graph analysis to detect multi-page circular deadlock traps and longest domino risk chains.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "contract_id": {
                    "type": "string",
                    "description": "Unique identifier of the contract to analyze."
                }
            },
            "required": ["contract_id"]
        }
    },
    {
        "name": "simulate_financial_exposure_curve",
        "description": "Executes deterministic worst-case exposure formula and 500-run vectorized Monte Carlo simulation to compute Value-at-Risk (P10, P50, P95).",
        "inputSchema": {
            "type": "object",
            "properties": {
                "contract_value": {"type": "number"},
                "delay_days": {"type": "integer"},
                "scope_creep_pct": {"type": "number"},
                "penalty_rate_daily": {"type": "number", "default": 0.00714}
            },
            "required": ["contract_value", "delay_days", "scope_creep_pct"]
        }
    },
    {
        "name": "generate_obligations_schedule",
        "description": "Converts extracted contractual milestones and payment commitments into structured JSON and RFC-5545 iCalendar (.ics) format.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "contract_id": {"type": "string", "description": "ID of the analyzed contract."}
            },
            "required": ["contract_id"]
        }
    }
]

