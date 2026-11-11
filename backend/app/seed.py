import json
import logging
from pathlib import Path
from sqlalchemy.orm import Session

from app.database import SessionLocal, engine, Base
from app.models.user import User
from app.models.playbook import PlaybookRule
from app.models.sla import SLATelemetryProfile
from app.models.contract import Contract
from app.models.clause import ContractClause
from app.models.graph_edge import ClauseGraphEdge
from app.models.obligation import ContractObligation
from app.models.mcp_log import MCPExecutionLog
from app.models.deal_room import ContractMember, AuditDiffLog
from app.auth.security import get_password_hash

logger = logging.getLogger(__name__)

def seed_database():
    Base.metadata.create_all(bind=engine)
    db: Session = SessionLocal()
    try:
        # 1. Seed Default Users (SUPER_ADMIN and demo USER)
        admin = db.query(User).filter(User.email == "admin@pactarena.ai").first()
        if not admin:
            admin = User(
                full_name="Lead Judge (Super Admin)",
                email="admin@pactarena.ai",
                password_hash=get_password_hash("admin123"),
                role="SUPER_ADMIN",
                organization_type="NRB_INVESTOR"
            )
            db.add(admin)
            logger.info("Seeded SUPER_ADMIN user: admin@pactarena.ai")

        demo_user = db.query(User).filter(User.email == "demo@pactarena.ai").first()
        if not demo_user:
            demo_user = User(
                full_name="Demo Developer (User)",
                email="demo@pactarena.ai",
                password_hash=get_password_hash("demo123"),
                role="USER",
                organization_type="AGENCY"
            )
            db.add(demo_user)
            logger.info("Seeded demo USER: demo@pactarena.ai")

        # 2. Seed 105 Canonical Playbook Rules
        rules_count = db.query(PlaybookRule).count()
        if rules_count < 100:
            rules_path = Path(__file__).resolve().parent.parent / "seed_data" / "cuad_100_rules.json"
            if rules_path.exists():
                with open(rules_path, "r", encoding="utf-8") as f:
                    rules_data = json.load(f)
                for r in rules_data:
                    existing_r = db.query(PlaybookRule).filter(PlaybookRule.rule_code == r["rule_code"]).first()
                    if not existing_r:
                        rule_obj = PlaybookRule(
                            rule_code=r["rule_code"],
                            cuad_category=r["cuad_category"],
                            playbook_type=r["playbook_type"],
                            rule_title=r["rule_title"],
                            risk_weight=r["risk_weight"],
                            detection_pattern=r.get("detection_pattern", ""),
                            gold_standard_clause=r.get("gold_standard_clause", ""),
                            is_active=r.get("is_active", True)
                        )
                        db.add(rule_obj)
                logger.info(f"Seeded {len(rules_data)} playbook rules.")

        # 3. Seed Realistic SLA Telemetry Profiles
        sla_count = db.query(SLATelemetryProfile).count()
        if sla_count == 0:
            profiles = [
                SLATelemetryProfile(
                    org_name="TechCore Agency (Engineering Team)",
                    avg_bug_fix_hours=6.5,
                    p90_delivery_buffer_days=5.0,
                    max_safe_penalty_pct=3.0,
                    historical_on_time_rate=0.94
                ),
                SLATelemetryProfile(
                    org_name="Bengal NRB Joint Venture",
                    avg_bug_fix_hours=12.0,
                    p90_delivery_buffer_days=10.0,
                    max_safe_penalty_pct=5.0,
                    historical_on_time_rate=0.88
                ),
                SLATelemetryProfile(
                    org_name="Titan Support Operations",
                    avg_bug_fix_hours=9.5,
                    p90_delivery_buffer_days=7.0,
                    max_safe_penalty_pct=2.5,
                    historical_on_time_rate=0.91
                )
            ]
            db.add_all(profiles)
            logger.info("Seeded 3 SLA telemetry profiles.")

        # 4. Seed Pre-loaded Trap Contracts for 1-Click Judge Demo
        contracts_count = db.query(Contract).count()
        if contracts_count == 0:
            contracts_path = Path(__file__).resolve().parent.parent / "seed_data" / "sample_contracts.json"
            if contracts_path.exists():
                with open(contracts_path, "r", encoding="utf-8") as f:
                    contracts_data = json.load(f)
                for cd in contracts_data:
                    c = Contract(
                        id=cd["id"],
                        user_id=demo_user.id if demo_user else None,
                        title=cd["title"],
                        counterparty_name=cd.get("counterparty_name", "Counterparty LLC"),
                        jurisdiction=cd.get("jurisdiction", "Delaware, USA"),
                        playbook_used=cd.get("playbook_used", "SAAS_VENDOR"),
                        raw_text=cd["raw_text"],
                        extracted_parameters_json=cd.get("extracted_parameters_json"),
                        overall_risk_score=cd.get("overall_risk_score", 85.0),
                        status=cd.get("status", "ANALYZED")
                    )
                    db.add(c)
                    db.flush()

                    # Add Clauses
                    clause_map = {}
                    for cl in cd.get("clauses", []):
                        clause_obj = ContractClause(
                            contract_id=c.id,
                            clause_number=cl["clause_number"],
                            page_number=cl.get("page_number", 1),
                            cuad_category=cl.get("cuad_category", "General"),
                            original_text=cl["original_text"],
                            risk_level=cl.get("risk_level", "HIGH"),
                            risk_score=cl.get("risk_score", 80.0),
                            agent_debate_json=cl.get("agent_debate_json"),
                            redline_options_json=cl.get("redline_options_json"),
                            selected_redline=cl.get("selected_redline", "BALANCED")
                        )
                        db.add(clause_obj)
                        db.flush()
                        clause_map[cl["clause_number"]] = clause_obj.id

                    # Add Graph Edges
                    for ed in cd.get("edges", []):
                        src_id = clause_map.get(ed["source"], ed["source"])
                        tgt_id = clause_map.get(ed["target"], ed["target"])
                        edge_obj = ClauseGraphEdge(
                            contract_id=c.id,
                            source_clause_id=src_id,
                            target_clause_id=tgt_id,
                            relationship_type=ed["relationship_type"],
                            is_in_cycle=ed.get("is_in_cycle", False),
                            trap_explanation=ed.get("trap_explanation", "")
                        )
                        db.add(edge_obj)

                    # Add Obligations
                    for ob in cd.get("obligations", []):
                        ob_obj = ContractObligation(
                            contract_id=c.id,
                            party=ob["party"],
                            obligation_title=ob["obligation_title"],
                            due_days_from_start=ob["due_days_from_start"],
                            recurring_cycle=ob.get("recurring_cycle", "ONE_OFF"),
                            penalty_trigger=ob.get("penalty_trigger", "")
                        )
                        db.add(ob_obj)
                logger.info(f"Seeded {len(contracts_data)} sample trap contracts.")

        # 5. Seed Deal-Room Members and Audit Diff Logs for Contracts
        all_contracts = db.query(Contract).all()
        for contract in all_contracts:
            mem_count = db.query(ContractMember).filter(ContractMember.contract_id == contract.id).count()
            if mem_count == 0:
                members = [
                    ContractMember(
                        contract_id=contract.id,
                        user_email="demo@pactarena.ai",
                        full_name="Demo Developer",
                        deal_role="ASSIGNED_STAFF",
                        status="ACTIVE"
                    ),
                    ContractMember(
                        contract_id=contract.id,
                        user_email="sarah.counsel@techcore.io",
                        full_name="Sarah Jenkins (General Counsel)",
                        deal_role="LEGAL_AUDITOR",
                        status="ACTIVE"
                    ),
                    ContractMember(
                        contract_id=contract.id,
                        user_email="john.vance@enterprise-client.com",
                        full_name="John Vance (Client VP of Engineering)",
                        deal_role="CLIENT",
                        status="ACTIVE"
                    ),
                    ContractMember(
                        contract_id=contract.id,
                        user_email="ex.vendor@legacy-partner.org",
                        full_name="David Ross (Former Subcontractor)",
                        deal_role="VENDOR",
                        status="DISABLED"  # Soft-Disable demonstration
                    )
                ]
                db.add_all(members)

                init_diff = AuditDiffLog(
                    contract_id=contract.id,
                    actor_email="admin@pactarena.ai",
                    actor_role="SUPER_ADMIN",
                    action_type="ROOM_INITIALIZED",
                    old_value=None,
                    new_value="4 Members Provisioned",
                    diff_summary="Deal-Room established under strict NDA & Ethical Wall isolation. 3 active members, 1 soft-disabled former vendor."
                )
                db.add(init_diff)

            # Ensure 5 MCP Execution Logs per contract
            mcp_count = db.query(MCPExecutionLog).filter(MCPExecutionLog.contract_id == contract.id).count()
            if mcp_count == 0:
                mcp_samples = [
                    MCPExecutionLog(
                        contract_id=contract.id,
                        tool_name="lookup_cuad_playbook_rules",
                        input_payload_json=json.dumps({"category": "Liquidated Damages", "playbook_type": "SAAS_VENDOR"}),
                        output_payload_json=json.dumps({"matched_count": 3, "top_rule": "CUAD-14.2 (Liquidated Damages Trap)"}),
                        execution_time_ms=3.4
                    ),
                    MCPExecutionLog(
                        contract_id=contract.id,
                        tool_name="check_engineering_sla_capacity",
                        input_payload_json=json.dumps({"promised_resolution_hours": 4.0, "org": "TechCore Agency"}),
                        output_payload_json=json.dumps({"breach_probability_pct": 82.4, "verdict": "HIGH_RISK_BREACH_IMMINENT"}),
                        execution_time_ms=4.1
                    ),
                    MCPExecutionLog(
                        contract_id=contract.id,
                        tool_name="analyze_clause_dependency_graph",
                        input_payload_json=json.dumps({"contract_id": contract.id, "engine": "NetworkX DAG"}),
                        output_payload_json=json.dumps({"circular_deadlock": True, "detected_cycles": [["3.1", "Annex B.4", "14.2"]]}),
                        execution_time_ms=5.9
                    ),
                    MCPExecutionLog(
                        contract_id=contract.id,
                        tool_name="simulate_financial_exposure_curve",
                        input_payload_json=json.dumps({"contract_value": 150000, "delay_days": 14, "scope_creep_pct": 0.15}),
                        output_payload_json=json.dumps({"deterministic_e_worst": 67500, "p50_var": 54200, "risk_reduction_pct": 51.6}),
                        execution_time_ms=7.8
                    ),
                    MCPExecutionLog(
                        contract_id=contract.id,
                        tool_name="generate_obligations_schedule",
                        input_payload_json=json.dumps({"contract_id": contract.id, "format": "RFC-5545"}),
                        output_payload_json=json.dumps({"total_obligations": 5, "calendar_sync": "SUCCESS"}),
                        execution_time_ms=2.7
                    )
                ]
                db.add_all(mcp_samples)

        db.commit()
        print("SEEDING_COMPLETED_SUCCESSFULLY")
    except Exception as e:
        db.rollback()
        logger.error(f"Seeding error: {e}")
        raise e
    finally:
        db.close()

if __name__ == "__main__":
    seed_database()

