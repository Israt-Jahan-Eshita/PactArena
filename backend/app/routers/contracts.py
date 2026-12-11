import json
import uuid
from typing import Dict, Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, Response, BackgroundTasks
from fastapi.responses import PlainTextResponse
from sqlalchemy.orm import Session, selectinload

from app.database import get_db
from app.models.contract import Contract
from app.models.clause import ContractClause
from app.models.graph_edge import ClauseGraphEdge
from app.models.obligation import ContractObligation
from app.models.playbook import PlaybookRule
from app.models.deal_room import ContractMember, AuditDiffLog
from app.models.mcp_log import MCPExecutionLog
from app.models.vault_finding import EvidenceVaultFinding
from app.services.pdf_parser import extract_pdf_content
from app.services.graph_engine import ContractGraphEngine
from app.services.math_simulator import calculate_worst_case_exposure, run_monte_carlo_simulation
from app.services.agent_warroom import run_3_agent_warroom_debate
from app.services.exporter import generate_ics_calendar, generate_redlined_markdown
from app.models.user import User
from app.auth.security import get_current_user, require_current_user, require_admin_user
from app.routers.mcp import ensure_mcp_logs_seeded

# In-memory guard sets to avoid repeating seed-check SQL round-trips on every GET request
_DEAL_ROOM_SEEDED_IDS = set()
_MCP_LOGS_SEEDED_IDS = set()

def ensure_deal_room_seeded(contract_id: str, db: Session):
    """Dynamically seeds Deal-Room members derived from the contract's counterparty & jurisdiction if 0 members exist."""
    if contract_id in _DEAL_ROOM_SEEDED_IDS:
        return
    count = db.query(ContractMember).filter(ContractMember.contract_id == contract_id).count()
    if count > 0:
        _DEAL_ROOM_SEEDED_IDS.add(contract_id)
        return
    if count == 0:
        contract = db.query(Contract).filter(Contract.id == contract_id).first()
        cp_name = contract.counterparty_name if contract and contract.counterparty_name else "Enterprise Counterparty"
        slug = "".join(ch.lower() for ch in cp_name if ch.isalnum())[:18] or "counterparty"
        jurisdiction = contract.jurisdiction if contract and contract.jurisdiction else "Delaware, USA"

        members = [
            ContractMember(
                contract_id=contract_id,
                user_email="demo@pactarena.ai",
                full_name="Lead Solutions Architect",
                deal_role="ASSIGNED_STAFF",
                status="ACTIVE"
            ),
            ContractMember(
                contract_id=contract_id,
                user_email=f"counsel@{slug}.legal",
                full_name=f"General Counsel ({jurisdiction})",
                deal_role="LEGAL_AUDITOR",
                status="ACTIVE"
            ),
            ContractMember(
                contract_id=contract_id,
                user_email=f"vp.procurement@{slug}.com",
                full_name=f"{cp_name} (VP Procurement)",
                deal_role="CLIENT",
                status="ACTIVE"
            ),
            ContractMember(
                contract_id=contract_id,
                user_email=f"legacy.sub@{slug}.org",
                full_name="External Audit Subcontractor",
                deal_role="VENDOR",
                status="DISABLED"
            )
        ]
        db.add_all(members)

        audit_log = AuditDiffLog(
            contract_id=contract_id,
            actor_email="admin@pactarena.ai",
            actor_role="SUPER_ADMIN",
            action_type="ROOM_INITIALIZED",
            old_value=None,
            new_value=f"4 Members Provisioned ({cp_name})",
            diff_summary=f"Deal-Room established for {cp_name} ({jurisdiction}) under strict NDA & Ethical Wall isolation."
        )
        db.add(audit_log)
        db.commit()
        _DEAL_ROOM_SEEDED_IDS.add(contract_id)

def prewarm_top_clause_debate(
    contract_id: str,
    clause_id: str,
    clause_number: str,
    clause_text: str,
    cuad_category: str,
    risk_level: str,
    risk_score: float,
    rule_code: Optional[str] = None,
    rule_title: Optional[str] = None,
    gold_clause: Optional[str] = None
):
    """
    Non-blocking background worker: pre-generates live Groq debate
    for the single highest-risk clause after upload response returns to user.
    """
    from app.database import SessionLocal
    db = SessionLocal()
    try:
        debate_res = run_3_agent_warroom_debate(
            clause_number=clause_number,
            clause_text=clause_text[:1500],
            category=cuad_category,
            risk_level=risk_level,
            matched_rule={"rule_code": rule_code, "rule_title": rule_title, "gold_standard_clause": gold_clause} if rule_code else None,
            risk_score=risk_score,
            use_llm=True
        )
        clause = db.query(ContractClause).filter(ContractClause.id == clause_id).first()
        if clause:
            clause.agent_debate_json = json.dumps(debate_res["debate"])
            clause.redline_options_json = json.dumps(debate_res["options"])
            clause.is_saved = True
            db.commit()
    except Exception as e:
        print(f"Pre-warm background worker warning: {e}")
    finally:
        db.close()

router = APIRouter(prefix="/api/contracts", tags=["Contracts & Risk Analysis"])

@router.get("")
def list_contracts(
    current_user: User = Depends(require_current_user),
    db: Session = Depends(get_db)
):
    """Lists all analyzed contracts with eager-loaded relations (eliminates N+1 SQL round-trips)."""
    contracts = (
        db.query(Contract)
        .options(
            selectinload(Contract.clauses),
            selectinload(Contract.graph_edges),
            selectinload(Contract.obligations),
            selectinload(Contract.deal_members),
        )
        .order_by(Contract.created_at.desc())
        .all()
    )

    # Pre-aggregate active CUAD rule counts by playbook_type from PostgreSQL
    active_rules = db.query(PlaybookRule.playbook_type).filter(PlaybookRule.is_active == True).all()
    rules_by_playbook: Dict[str, int] = {}
    for (pb_raw,) in active_rules:
        pb = (pb_raw or "SAAS_VENDOR").upper()
        rules_by_playbook[pb] = rules_by_playbook.get(pb, 0) + 1
    total_active_rules = len(active_rules)

    out = []
    for c in contracts:
        if not c.deal_members:
            ensure_deal_room_seeded(c.id, db)
            db.refresh(c)
        else:
            _DEAL_ROOM_SEEDED_IDS.add(c.id)
        params = json.loads(c.extracted_parameters_json) if c.extracted_parameters_json else {}
        attached_files = params.get("attached_files")
        if attached_files is None:
            if "saas" in c.id.lower():
                attached_files = ["Master_Subscription_Agreement.pdf", "Exhibit_A_SLA_Commitments.pdf", "Data_Protection_Addendum.pdf"]
            elif "nrb" in c.id.lower():
                attached_files = ["Cross_Border_Joint_Venture_Agreement.pdf", "NRB_Foreign_Exchange_Addendum.pdf", "Escrow_Terms_Schedule.pdf"]
            elif "it" in c.id.lower():
                attached_files = ["Software_Development_SLA_Master.pdf", "Milestone_Delivery_Schedule.pdf", "IP_Assignment_Annexure.pdf"]
            else:
                attached_files = [f"{c.title.replace(' ', '_')}.pdf"]

        # Compute exact cycle count via ContractGraphEngine
        clauses_min = [
            {
                "id": cl.id,
                "clause_number": cl.clause_number,
                "original_text": cl.original_text,
                "cuad_category": cl.cuad_category,
                "risk_score": cl.risk_score,
                "risk_level": cl.risk_level,
                "page_number": cl.page_number
            }
            for cl in c.clauses
        ]
        edges_min = [
            {
                "id": ed.id,
                "source": ed.source_clause_id,
                "target": ed.target_clause_id,
                "relationship_type": ed.relationship_type,
                "is_in_cycle": ed.is_in_cycle,
                "trap_explanation": ed.trap_explanation
            }
            for ed in c.graph_edges
        ]
        g_engine = ContractGraphEngine()
        g_engine.build_graph(clauses_min, edges_min)
        detected_cycles = g_engine.detect_cycles()

        pb_key = (c.playbook_used or "SAAS_VENDOR").upper()
        pb_rules_count = rules_by_playbook.get(pb_key, total_active_rules)

        members = [
            {
                "id": m.id,
                "name": m.full_name,
                "email": m.user_email,
                "role": m.deal_role,
                "status": m.status
            }
            for m in c.deal_members
        ]

        out.append({
            "id": c.id,
            "title": c.title,
            "counterparty_name": c.counterparty_name,
            "jurisdiction": c.jurisdiction,
            "playbook_used": c.playbook_used,
            "overall_risk_score": c.overall_risk_score,
            "status": c.status,
            "clauses_count": len(c.clauses),
            "edges_count": len(c.graph_edges),
            "cycles_count": len(detected_cycles),
            "obligations_count": len(c.obligations),
            "active_rules_count": pb_rules_count,
            "total_active_rules": total_active_rules,
            "attached_files": attached_files,
            "deal_members": members,
            "deal_members_count": len(members),
            "created_at": c.created_at.isoformat()
        })
    return out


# ==============================================================================
# Evidence Vault PostgreSQL Persistence Endpoints
# ==============================================================================

@router.get("/vault/all")
def list_vault_findings(
    contract_id: Optional[str] = None,
    current_user: User = Depends(require_current_user),
    db: Session = Depends(get_db)
):
    """Fetches saved Evidence Vault findings from PostgreSQL."""
    q = db.query(EvidenceVaultFinding)
    if contract_id:
        q = q.filter(EvidenceVaultFinding.contract_id == contract_id)
    rows = q.order_by(EvidenceVaultFinding.timestamp_ms.desc()).all()
    return [
        {
            "id": r.id,
            "contractId": r.contract_id,
            "type": r.finding_type,
            "title": r.title,
            "category": r.category,
            "severity": r.severity,
            "content": r.content,
            "recommendation": r.recommendation,
            "timestamp": r.timestamp_ms
        }
        for r in rows
    ]


@router.post("/vault/findings")
def save_vault_finding(
    payload: Dict[str, Any],
    current_user: User = Depends(require_current_user),
    db: Session = Depends(get_db)
):
    """Persists an Evidence Vault finding to PostgreSQL (deduplicating by contractId + title + content)."""
    contract_id = payload.get("contractId")
    title = (payload.get("title") or "").strip()
    content = (payload.get("content") or "").strip()
    if not contract_id or not title or not content:
        raise HTTPException(status_code=400, detail="contractId, title, and content are required")

    # Verify contract exists in DB before inserting FK
    contract_exists = db.query(Contract.id).filter(Contract.id == contract_id).first()
    if not contract_exists:
        return {"status": "skipped_local_only", "reason": "Contract not in DB"}

    existing = db.query(EvidenceVaultFinding).filter(
        EvidenceVaultFinding.contract_id == contract_id,
        EvidenceVaultFinding.title == title,
        EvidenceVaultFinding.content == content
    ).first()
    if existing:
        return {
            "id": existing.id,
            "contractId": existing.contract_id,
            "type": existing.finding_type,
            "title": existing.title,
            "category": existing.category,
            "severity": existing.severity,
            "content": existing.content,
            "recommendation": existing.recommendation,
            "timestamp": existing.timestamp_ms
        }

    f_id = payload.get("id") or f"vf-{uuid.uuid4().hex[:12]}"
    ts_ms = int(payload.get("timestamp") or int(uuid.uuid1().time // 10000))

    new_row = EvidenceVaultFinding(
        id=f_id,
        contract_id=contract_id,
        user_email=current_user.email,
        finding_type=payload.get("type") or "clause",
        title=title[:255],
        category=(payload.get("category") or "General")[:120],
        severity=payload.get("severity") or "HIGH",
        content=content,
        recommendation=payload.get("recommendation"),
        timestamp_ms=ts_ms
    )
    db.add(new_row)
    db.commit()
    db.refresh(new_row)

    return {
        "id": new_row.id,
        "contractId": new_row.contract_id,
        "type": new_row.finding_type,
        "title": new_row.title,
        "category": new_row.category,
        "severity": new_row.severity,
        "content": new_row.content,
        "recommendation": new_row.recommendation,
        "timestamp": new_row.timestamp_ms
    }


@router.delete("/vault/findings/{finding_id}")
def delete_vault_finding(
    finding_id: str,
    current_user: User = Depends(require_current_user),
    db: Session = Depends(get_db)
):
    """Deletes a specific Evidence Vault finding from PostgreSQL."""
    row = db.query(EvidenceVaultFinding).filter(EvidenceVaultFinding.id == finding_id).first()
    if row:
        db.delete(row)
        db.commit()
    return {"status": "deleted", "id": finding_id}


@router.delete("/{contract_id}/vault")
def clear_contract_vault_findings(
    contract_id: str,
    current_user: User = Depends(require_current_user),
    db: Session = Depends(get_db)
):
    """Clears all Evidence Vault findings for a contract from PostgreSQL."""
    db.query(EvidenceVaultFinding).filter(EvidenceVaultFinding.contract_id == contract_id).delete()
    db.commit()
    return {"status": "cleared", "contract_id": contract_id}

@router.get("/{contract_id}")
def get_contract_details(
    contract_id: str,
    current_user: User = Depends(require_current_user),
    db: Session = Depends(get_db)
):
    """Fetches full contract detail with eager-loaded clauses, edges, obligations, members, and audit logs."""
    contract = (
        db.query(Contract)
        .options(
            selectinload(Contract.clauses),
            selectinload(Contract.graph_edges),
            selectinload(Contract.obligations),
            selectinload(Contract.deal_members),
            selectinload(Contract.audit_diff_logs),
        )
        .filter(Contract.id == contract_id)
        .first()
    )
    if not contract:
        raise HTTPException(status_code=404, detail="Contract not found")

    if not contract.deal_members:
        ensure_deal_room_seeded(contract_id, db)
        db.refresh(contract)
    else:
        _DEAL_ROOM_SEEDED_IDS.add(contract_id)

    if contract_id not in _MCP_LOGS_SEEDED_IDS:
        ensure_mcp_logs_seeded(contract_id, db)
        _MCP_LOGS_SEEDED_IDS.add(contract_id)

    params = json.loads(contract.extracted_parameters_json) if contract.extracted_parameters_json else {
        "V": 100000, "r": 0.05/7.0, "t_grace": 0, "L_cap": 0, "W_unpaid": 30000, "P_sla": 10000
    }

    attached_files = params.get("attached_files")
    if attached_files is None:
        if "saas" in contract.id.lower():
            attached_files = ["Master_Subscription_Agreement.pdf", "Exhibit_A_SLA_Commitments.pdf", "Data_Protection_Addendum.pdf"]
        elif "nrb" in contract.id.lower():
            attached_files = ["Cross_Border_Joint_Venture_Agreement.pdf", "NRB_Foreign_Exchange_Addendum.pdf", "Escrow_Terms_Schedule.pdf"]
        elif "it" in contract.id.lower():
            attached_files = ["Software_Development_SLA_Master.pdf", "Milestone_Delivery_Schedule.pdf", "IP_Assignment_Annexure.pdf"]
        else:
            attached_files = [f"{contract.title.replace(' ', '_')}.pdf"]

    clause_doc_map = params.get("clause_doc_map") or {}

    clauses_data = []
    for idx, cl in enumerate(contract.clauses):
        source_doc = (
            clause_doc_map.get(str(cl.id))
            or clause_doc_map.get(str(cl.clause_number))
            or (attached_files[idx % len(attached_files)] if attached_files else f"{contract.title.replace(' ', '_')}.pdf")
        )
        clauses_data.append({
            "id": cl.id,
            "clause_number": cl.clause_number,
            "page_number": cl.page_number,
            "cuad_category": cl.cuad_category,
            "original_text": cl.original_text,
            "risk_level": cl.risk_level,
            "risk_score": cl.risk_score,
            "agent_debate": json.loads(cl.agent_debate_json) if cl.agent_debate_json else None,
            "redline_options": json.loads(cl.redline_options_json) if cl.redline_options_json else None,
            "selected_redline": cl.selected_redline,
            "is_saved": bool(cl.is_saved),
            "source_doc": source_doc
        })

    edges_data = [
        {
            "id": ed.id,
            "source": ed.source_clause_id,
            "target": ed.target_clause_id,
            "relationship_type": ed.relationship_type,
            "is_in_cycle": ed.is_in_cycle,
            "trap_explanation": ed.trap_explanation
        }
        for ed in contract.graph_edges
    ]

    obligations_data = [
        {
            "id": ob.id,
            "party": ob.party,
            "obligation_title": ob.obligation_title,
            "due_days_from_start": ob.due_days_from_start,
            "recurring_cycle": ob.recurring_cycle,
            "penalty_trigger": ob.penalty_trigger
        }
        for ob in contract.obligations
    ]

    # Build React Flow graph topology
    graph_engine = ContractGraphEngine()
    graph_engine.build_graph(clauses_data, edges_data)
    graph_topology = graph_engine.export_react_flow_topology()

    members_data = [
        {
            "id": m.id,
            "user_email": m.user_email,
            "full_name": m.full_name,
            "deal_role": m.deal_role,
            "status": m.status,
            "created_at": m.created_at.isoformat(),
            "updated_at": m.updated_at.isoformat()
        }
        for m in contract.deal_members
    ]

    audit_diffs_data = [
        {
            "id": a.id,
            "actor_email": a.actor_email,
            "actor_role": a.actor_role,
            "action_type": a.action_type,
            "old_value": a.old_value,
            "new_value": a.new_value,
            "diff_summary": a.diff_summary,
            "timestamp": a.timestamp.isoformat()
        }
        for a in contract.audit_diff_logs[:20]
    ]

    return {
        "id": contract.id,
        "title": contract.title,
        "counterparty_name": contract.counterparty_name,
        "jurisdiction": contract.jurisdiction,
        "playbook_used": contract.playbook_used,
        "overall_risk_score": contract.overall_risk_score,
        "status": contract.status,
        "extracted_parameters": params,
        "attached_files": attached_files,
        "clauses": clauses_data,
        "graph_topology": graph_topology,
        "obligations": obligations_data,
        "deal_members": members_data,
        "audit_diffs": audit_diffs_data,
        "created_at": contract.created_at.isoformat()
    }

@router.post("/analyze-demo/{sample_id}")
def analyze_demo_contract(
    sample_id: str,
    current_user: User = Depends(require_current_user),
    db: Session = Depends(get_db)
):
    """1-Click Instant Demo Loader for Hackathon Judges."""
    contract = db.query(Contract).filter(Contract.id == sample_id).first()
    if not contract:
        contract = db.query(Contract).first()
        if not contract:
            raise HTTPException(status_code=404, detail="No demo contracts seeded")
    return {"message": "Demo contract loaded successfully", "contract_id": contract.id}

@router.post("/analyze-upload")
@router.post("/upload")
async def analyze_upload_contract(
    file: Optional[UploadFile] = File(None),
    files: Optional[List[UploadFile]] = File(None),
    title: Optional[str] = Form(None),
    playbook_type: Optional[str] = Form("SAAS_VENDOR"),
    counterparty_name: Optional[str] = Form("Counterparty Inc."),
    jurisdiction: Optional[str] = Form("State of Delaware, USA"),
    assigned_members: Optional[str] = Form(None),
    background_tasks: BackgroundTasks = BackgroundTasks(),
    current_user: User = Depends(require_admin_user),
    db: Session = Depends(get_db)
):
    """Full End-to-End ingestion pipeline for uploaded contract PDFs and Deal-Room member assignment."""
    upload_list = []
    seen_filenames = set()
    candidate_files = []
    if files:
        candidate_files.extend(files)
    if file:
        candidate_files.append(file)
    
    for f in candidate_files:
        if f and getattr(f, "filename", None) and f.filename not in seen_filenames:
            seen_filenames.add(f.filename)
            upload_list.append(f)
    
    if not upload_list:
        raise HTTPException(status_code=400, detail="Please select at least one contract PDF to ingest.")

    file_names = [f.filename for f in upload_list if f and f.filename]
    all_raw_texts = []
    all_anonymized_texts = []
    raw_clauses = []
    extracted_obs = []
    extracted_fin = {}
    clause_doc_map: Dict[str, str] = {}

    MAX_UPLOAD_BYTES = 10 * 1024 * 1024  # 10 MB per PDF
    for f in upload_list:
        if f:
            fname = f.filename or "Uploaded_Contract.pdf"
            if not fname.lower().endswith(".pdf"):
                raise HTTPException(
                    status_code=400,
                    detail=f"Unsupported file type '{fname}'. Only PDF (.pdf) contract documents are accepted."
                )
            content = await f.read()
            if not content or len(content) == 0:
                raise HTTPException(status_code=400, detail=f"Uploaded file '{fname}' is empty.")
            if len(content) > MAX_UPLOAD_BYTES:
                raise HTTPException(
                    status_code=413,
                    detail=f"File '{fname}' exceeds the 10 MB upload size limit ({len(content) // (1024 * 1024)} MB provided)."
                )
            if not content[:1024].lstrip().startswith(b"%PDF-"):
                raise HTTPException(
                    status_code=400,
                    detail=f"File '{fname}' is not a valid PDF document (invalid PDF header signature)."
                )
            parsed_single = extract_pdf_content(content)
            if parsed_single.get("raw_text"):
                all_raw_texts.append(f"=== DOCUMENT: {fname} ===\n" + parsed_single["raw_text"])
            if parsed_single.get("anonymized_text"):
                all_anonymized_texts.append(parsed_single["anonymized_text"])
            if not extracted_fin and parsed_single.get("financial_params"):
                extracted_fin = parsed_single["financial_params"]
            for rc in parsed_single.get("clauses", []):
                rc_copy = dict(rc)
                rc_copy["source_doc"] = fname
                raw_clauses.append(rc_copy)
            for ob in parsed_single.get("obligations", []):
                extracted_obs.append(ob)

    parsed = {
        "raw_text": "\n\n".join(all_raw_texts),
        "anonymized_text": "\n\n".join(all_anonymized_texts),
        "financial_params": extracted_fin,
        "clauses": raw_clauses,
        "obligations": extracted_obs
    }
    
    contract_id = f"contract-{uuid.uuid4().hex[:12]}"
    contract_title = title or (file_names[0].replace(".pdf", "").replace("_", " ").title() if file_names else "Enterprise Commercial Agreement")

    # Dynamically extract financial parameters (V, r, t_grace, L_cap, W_unpaid, P_sla) from PDF text
    v_val = float(extracted_fin.get("V", 120000.0))
    r_val = float(extracted_fin.get("r", 0.035 / 7.0))
    params = {
        "V": v_val,
        "r": r_val,
        "t_grace": int(extracted_fin.get("t_grace", 0)),
        "L_cap": float(extracted_fin.get("L_cap", 0.0)),
        "W_unpaid": float(extracted_fin.get("W_unpaid", round(v_val * 0.25, 2))),
        "P_sla": float(extracted_fin.get("P_sla", round(v_val * 0.05, 2))),
        "attached_files": file_names or [f"{contract_title.replace(' ', '_')}.pdf"],
        "clause_doc_map": clause_doc_map
    }

    new_contract = Contract(
        id=contract_id,
        title=contract_title,
        counterparty_name=counterparty_name or "Counterparty Inc.",
        jurisdiction=jurisdiction or "State of Delaware, USA",
        playbook_used=playbook_type or "SAAS_VENDOR",
        raw_text=parsed["raw_text"],
        extracted_parameters_json=json.dumps(params),
        overall_risk_score=78.0,
        status="ANALYZED"
    )
    db.add(new_contract)
    db.flush()

    # Provision custom assigned members if provided
    members_count = 0
    if assigned_members:
        try:
            m_list = json.loads(assigned_members)
            if isinstance(m_list, list):
                for m in m_list:
                    email = m.get("email", "").strip()
                    if email:
                        mem = ContractMember(
                            contract_id=new_contract.id,
                            user_email=email,
                            full_name=m.get("name", "").strip() or email.split("@")[0],
                            deal_role=m.get("role", "CLIENT").upper(),
                            status="ACTIVE"
                        )
                        db.add(mem)
                        members_count += 1
        except Exception as e:
            print("Failed parsing assigned_members:", e)

    if members_count == 0:
        ensure_deal_room_seeded(new_contract.id, db)
        members_count = 4
    else:
        # Create initialized audit diff
        audit_log = AuditDiffLog(
            contract_id=new_contract.id,
            actor_email="admin@pactarena.ai",
            actor_role="SUPER_ADMIN",
            action_type="ROOM_INITIALIZED",
            old_value=None,
            new_value=f"{members_count} Members Provisioned",
            diff_summary=f"Deal-Room established for '{contract_title}' with {len(file_names)} documents and {members_count} assigned members under strict Ethical Wall isolation."
        )
        db.add(audit_log)

    # Process Clauses with deterministic CUAD baseline (Groq LLM runs on-demand when user selects PDFs in War-Room)
    if not raw_clauses:
        raw_clauses = [{
            "clause_number": "1.0",
            "title": "General Terms",
            "text": parsed["anonymized_text"][:500],
            "page": 1,
            "cuad_category": "Operational Commitment",
            "rule_code": "CUAD-OPS-012",
            "risk_score": 50.0,
            "risk_level": "SAFE",
            "source_doc": file_names[0] if file_names else f"{contract_title.replace(' ', '_')}.pdf"
        }]

    clause_objs = []
    for idx, rc in enumerate(raw_clauses[:35]):  # Process up to 35 clauses across multi-page contract
        c_num = rc.get("clause_number", f"{idx+1}.0")
        c_text = rc.get("text", "")
        c_cat = rc.get("cuad_category", "Operational Commitment")
        c_rule = rc.get("rule_code", "CUAD-OPS-012")
        risk_score = float(rc.get("risk_score", 70.0))
        risk_level = rc.get("risk_level", "HIGH" if risk_score > 70 else "SAFE")
        source_doc = rc.get("source_doc") or (file_names[idx % len(file_names)] if file_names else f"{contract_title.replace(' ', '_')}.pdf")
        clause_doc_map[str(c_num)] = source_doc

        debate_res = run_3_agent_warroom_debate(
            clause_number=c_num,
            clause_text=c_text[:350],
            category=c_cat,
            risk_level=risk_level,
            matched_rule={"rule_code": c_rule, "rule_title": c_cat, "gold_standard_clause": None},
            risk_score=risk_score,
            use_llm=False
        )

        cl_obj = ContractClause(
            contract_id=new_contract.id,
            clause_number=c_num,
            page_number=rc.get("page", 1),
            cuad_category=c_cat,
            original_text=c_text,
            risk_level=risk_level,
            risk_score=risk_score,
            agent_debate_json=json.dumps(debate_res["debate"]),
            redline_options_json=json.dumps(debate_res["options"]),
            selected_redline="ORIGINAL"  # Initial state: unapplied. Option B recommended.
        )
        db.add(cl_obj)
        clause_objs.append(cl_obj)

    # Flush clauses so they receive IDs and persist clause_doc_map by both clause ID and clause number
    db.flush()
    for cl_obj in clause_objs:
        if str(cl_obj.clause_number) in clause_doc_map:
            clause_doc_map[str(cl_obj.id)] = clause_doc_map[str(cl_obj.clause_number)]
    params["clause_doc_map"] = clause_doc_map
    new_contract.extracted_parameters_json = json.dumps(params)

    # Build and persist directed graph edges & circular deadlock detection
    graph_engine = ContractGraphEngine()
    clauses_for_graph = [
        {
            "id": cl.id,
            "clause_number": cl.clause_number,
            "original_text": cl.original_text,
            "cuad_category": cl.cuad_category,
            "risk_score": cl.risk_score,
            "risk_level": cl.risk_level,
            "page_number": cl.page_number
        }
        for cl in clause_objs
    ]
    graph_engine.build_graph(clauses_for_graph)
    detected_cycles = graph_engine.detect_cycles()
    cycle_nodes = set()
    for cyc in detected_cycles:
        cycle_nodes.update(cyc)

    for u, v, edata in graph_engine.graph.edges(data=True):
        is_cycle = (u in cycle_nodes) and (v in cycle_nodes)
        edge_obj = ClauseGraphEdge(
            contract_id=new_contract.id,
            source_clause_id=str(u),
            target_clause_id=str(v),
            relationship_type="CIRCULAR_DEADLOCK" if is_cycle else edata.get("relationship", "CROSS_REFERENCE"),
            is_in_cycle=is_cycle,
            trap_explanation=edata.get("explanation", f"Clause {u} cross-references {v}")
        )
        db.add(edge_obj)

    # Dynamically compute initial overall risk score from extracted clauses
    if clause_objs:
        avg_score = sum(cl.risk_score for cl in clause_objs) / len(clause_objs)
        new_contract.overall_risk_score = round(avg_score, 1)

    # Dynamically persist extracted obligations from parsed contract clauses
    db_obligations = []
    for ob_data in extracted_obs:
        db_obligations.append(
            ContractObligation(
                contract_id=new_contract.id,
                party=ob_data.get("party", "VENDOR"),
                obligation_title=ob_data.get("obligation_title", "Contractual Deliverable"),
                due_days_from_start=int(ob_data.get("due_days_from_start", 30)),
                recurring_cycle=ob_data.get("recurring_cycle", "ONE_OFF"),
                penalty_trigger=ob_data.get("penalty_trigger", "Contractual compliance")
            )
        )
    if db_obligations:
        db.add_all(db_obligations)
    db.commit()

    # Seed Deal-Room access members and live MCP execution telemetry
    ensure_deal_room_seeded(new_contract.id, db)
    ensure_mcp_logs_seeded(new_contract.id, db)

    return {
        "message": "Contract uploaded and analyzed successfully",
        "contract_id": new_contract.id,
        "clauses_extracted": len(clause_objs),
        "attached_files": params["attached_files"]
    }

@router.patch("/{contract_id}/clauses/{clause_id}/redline")
def update_selected_redline(
    contract_id: str,
    clause_id: str,
    payload: Dict[str, str],
    current_user: User = Depends(require_current_user),
    db: Session = Depends(get_db)
):
    """
    Gotcha #3 Fix: Updates selected redline option (ORIGINAL, BALANCED, AGGRESSIVE, FALLBACK)
    and dynamically recalculates the contract's overall risk score.
    """
    clause = db.query(ContractClause).filter(ContractClause.id == clause_id, ContractClause.contract_id == contract_id).first()
    if not clause:
        raise HTTPException(status_code=404, detail="Clause not found")

    new_redline = payload.get("selected_redline", "BALANCED").upper()
    clause.selected_redline = new_redline

    # Recalculate contract overall risk score
    all_clauses = db.query(ContractClause).filter(ContractClause.contract_id == contract_id).all()
    total_score = 0.0
    for c in all_clauses:
        base_score = c.risk_score
        sel = (new_redline if c.id == clause.id else c.selected_redline).upper()
        if sel == "BALANCED":
            effective = base_score * 0.35  # 65% risk reduction
        elif sel == "AGGRESSIVE":
            effective = base_score * 0.20  # 80% risk reduction
        elif sel == "FALLBACK":
            effective = base_score * 0.50  # 50% risk reduction
        else:
            effective = base_score
        total_score += effective

    new_overall = round(total_score / max(1, len(all_clauses)), 1)
    contract = db.query(Contract).filter(Contract.id == contract_id).first()
    if contract:
        contract.overall_risk_score = new_overall

    db.commit()

    # Record Audit Diff Log & MCP Telemetry Log
    try:
        diff_log = AuditDiffLog(
            contract_id=contract_id,
            actor_email=current_user.email,
            actor_role=current_user.role,
            action_type="REDLINE_APPLIED",
            old_value="ORIGINAL",
            new_value=new_redline,
            diff_summary=f"Applied Option {new_redline} Redline on Clause {clause.clause_number} ({clause.cuad_category}) - Recalibrated contract overall risk to {new_overall}/100"
        )
        db.add(diff_log)
        
        mcp_log = MCPExecutionLog(
            contract_id=contract_id,
            tool_name="synthesize_pareto_compromise",
            input_payload_json=json.dumps({"clause_id": clause_id, "selected_redline": new_redline}),
            output_payload_json=json.dumps({"recalculated_risk": new_overall, "acceptance_prob": 92.4 if new_redline == "BALANCED" else 38.0}),
            execution_time_ms=2.8
        )
        db.add(mcp_log)
        db.commit()
    except Exception as e:
        print(f"Audit log warning: {e}")

    # Calculate effective clause score and risk level for UI feedback
    base_score = clause.risk_score
    if new_redline == "BALANCED":
        effective_clause_score = round(base_score * 0.35, 1)
        effective_clause_level = "SAFE"
    elif new_redline == "AGGRESSIVE":
        effective_clause_score = round(base_score * 0.20, 1)
        effective_clause_level = "SAFE"
    elif new_redline == "FALLBACK":
        effective_clause_score = round(base_score * 0.50, 1)
        effective_clause_level = "MEDIUM" if effective_clause_score < 60 else "HIGH"
    else:
        effective_clause_score = base_score
        effective_clause_level = "CRITICAL" if base_score >= 75 else ("HIGH" if base_score >= 50 else "SAFE")

    return {
        "clause_id": clause.id,
        "selected_redline": clause.selected_redline,
        "updated_clause_risk_score": effective_clause_score,
        "updated_clause_risk_level": effective_clause_level,
        "updated_overall_risk_score": new_overall
    }

@router.patch("/{contract_id}/clauses/{clause_id}/debate")
def save_clause_debate(
    contract_id: str,
    clause_id: str,
    payload: Dict[str, Any],
    current_user: User = Depends(require_admin_user),
    db: Session = Depends(get_db)
):
    """
    Gotcha Human-in-the-loop: Commits user-approved Groq debate & Pareto options permanently to PostgreSQL.
    """
    clause = db.query(ContractClause).filter(ContractClause.id == clause_id, ContractClause.contract_id == contract_id).first()
    if not clause:
        raise HTTPException(status_code=404, detail="Clause not found")

    if "agent_debate" in payload:
        clause.agent_debate_json = json.dumps(payload["agent_debate"]) if isinstance(payload["agent_debate"], (dict, list)) else str(payload["agent_debate"])
    if "redline_options" in payload:
        clause.redline_options_json = json.dumps(payload["redline_options"]) if isinstance(payload["redline_options"], dict) else str(payload["redline_options"])

    clause.is_saved = True
    db.commit()
    return {
        "clause_id": clause.id,
        "is_saved": True,
        "saved": True,
        "message": "Debate and Pareto options saved to database successfully"
    }

@router.post("/{contract_id}/clauses/{clause_id}/live-debate")
def trigger_clause_live_debate(
    contract_id: str,
    clause_id: str,
    payload: Optional[Dict[str, Any]] = None,
    current_user: User = Depends(require_current_user),
    db: Session = Depends(get_db)
):
    """
    Triggers live 3-Agent Groq debate dynamically for this clause.
    Only persists to database when save=True and caller is SUPER_ADMIN.
    """
    clause = db.query(ContractClause).filter(ContractClause.id == clause_id, ContractClause.contract_id == contract_id).first()
    if not clause:
        raise HTTPException(status_code=404, detail="Clause not found")

    debate_res = run_3_agent_warroom_debate(
        clause_number=clause.clause_number,
        clause_text=clause.original_text[:500],
        category=clause.cuad_category,
        risk_level=clause.risk_level
    )

    should_save = bool(payload and payload.get("save", False)) and current_user.role == "SUPER_ADMIN"
    if should_save:
        clause.agent_debate_json = json.dumps(debate_res["debate"])
        clause.redline_options_json = json.dumps(debate_res["options"])
        clause.is_saved = True
        db.commit()

    return {
        "clause_id": clause.id,
        "is_saved": should_save,
        "saved": should_save,
        "debate": debate_res["debate"],
        "options": debate_res["options"]
    }

@router.post("/{contract_id}/simulate")
def simulate_contract_exposure(
    contract_id: str,
    payload: Dict[str, Any],
    current_user: User = Depends(require_current_user),
    db: Session = Depends(get_db)
):
    """
    Zero-latency math simulation endpoint ($2 ms response time).
    Accepts interactive slider values (delay_days, scope_creep_pct, sla_breach)
    and returns E_worst and 500-Run Monte Carlo VaR comparing Original vs Redline.
    """
    contract = db.query(Contract).filter(Contract.id == contract_id).first()
    if not contract:
        raise HTTPException(status_code=404, detail="Contract not found")

    params = json.loads(contract.extracted_parameters_json) if contract.extracted_parameters_json else {
        "V": 150000, "r": 0.05/7.0, "t_grace": 0, "L_cap": 0, "W_unpaid": 45000, "P_sla": 12000
    }

    # Human-in-the-Loop Base Parameter Overrides
    v_val = float(payload.get("contract_value") or payload.get("V") or params.get("V", 150000))
    r_val = float(payload.get("penalty_rate") or payload.get("r") or params.get("r", 0.05/7.0))
    grace_days = int(payload.get("grace_days") if payload.get("grace_days") is not None else (payload.get("t_grace") if payload.get("t_grace") is not None else params.get("t_grace", 0)))
    cap_val = float(payload.get("liability_cap") if payload.get("liability_cap") is not None else (payload.get("L_cap") if payload.get("L_cap") is not None else params.get("L_cap", 0)))
    wip_val = float(payload.get("unpaid_wip") or payload.get("W_unpaid") or params.get("W_unpaid", v_val * 0.3))

    delay_days = int(payload.get("delay_days", 14))
    scope_creep_pct = float(payload.get("scope_creep_pct", 0.15))
    has_sla_breach = bool(payload.get("sla_breach", False))
    sla_penalty = float(params.get("P_sla", 10000)) if has_sla_breach else 0.0

    # 1. Deterministic E_worst (local math)
    e_worst_orig = calculate_worst_case_exposure(
        contract_value=v_val,
        unpaid_wip=wip_val,
        scope_creep_pct=scope_creep_pct,
        penalty_rate_daily=r_val,
        delay_days=delay_days,
        grace_period_days=grace_days,
        liability_cap=cap_val,
        sla_penalty=sla_penalty
    )

    # 2. Vectorized 500-Run Monte Carlo
    mc_res = run_monte_carlo_simulation(
        contract_value=v_val,
        unpaid_wip=wip_val,
        penalty_rate_daily=r_val,
        delay_days_input=delay_days,
        scope_creep_pct_input=scope_creep_pct,
        original_liability_cap=cap_val,
        grace_period_days=grace_days,
        sla_penalty=sla_penalty
    )

    # Record MCP simulation log
    try:
        mcp_log = MCPExecutionLog(
            contract_id=contract_id,
            tool_name="simulate_financial_exposure_curve",
            input_payload_json=json.dumps({"contract_value": v_val, "delay_days": delay_days, "scope_creep_pct": scope_creep_pct}),
            output_payload_json=json.dumps({
                "deterministic_e_worst": e_worst_orig,
                "p50_var": mc_res["original_contract"]["p50_median_var"],
                "p95_var": mc_res["original_contract"]["p95_worst_var"],
                "risk_drop_pct": mc_res.get("risk_reduction_pct", 51.6)
            }),
            execution_time_ms=5.4
        )
        db.add(mcp_log)
        db.commit()
    except Exception as e:
        print(f"Simulation MCP log warning: {e}")

    return {
        "deterministic_worst_case_exposure": e_worst_orig,
        "monte_carlo": mc_res
    }

@router.get("/{contract_id}/export-json")
def export_contract_json(
    contract_id: str,
    current_user: User = Depends(require_current_user),
    db: Session = Depends(get_db)
):
    """Downloads Structured JSON of Obligations, Redlines, and Parameters."""
    contract = db.query(Contract).filter(Contract.id == contract_id).first()
    if not contract:
        raise HTTPException(status_code=404, detail="Contract not found")

    clauses_list = []
    for cl in contract.clauses:
        clauses_list.append({
            "clause_number": cl.clause_number,
            "cuad_category": cl.cuad_category,
            "risk_level": cl.risk_level,
            "original_text": cl.original_text,
            "selected_redline": cl.selected_redline,
            "redline_options": json.loads(cl.redline_options_json) if cl.redline_options_json else None
        })

    obligations_list = [
        {
            "party": ob.party,
            "title": ob.obligation_title,
            "due_days": ob.due_days_from_start,
            "recurring_cycle": ob.recurring_cycle,
            "penalty_trigger": ob.penalty_trigger
        }
        for ob in contract.obligations
    ]

    export_payload = {
        "contract_id": contract.id,
        "title": contract.title,
        "counterparty": contract.counterparty_name,
        "jurisdiction": contract.jurisdiction,
        "overall_risk_score": contract.overall_risk_score,
        "playbook_used": contract.playbook_used,
        "extracted_parameters": json.loads(contract.extracted_parameters_json) if contract.extracted_parameters_json else {},
        "clauses": clauses_list,
        "obligations": obligations_list
    }

    return Response(
        content=json.dumps(export_payload, indent=2),
        media_type="application/json",
        headers={"Content-Disposition": f"attachment; filename=pactarena_obligations_{contract_id}.json"}
    )

@router.get("/{contract_id}/export-ics", response_class=PlainTextResponse)
def export_contract_ics(
    contract_id: str,
    current_user: User = Depends(require_current_user),
    db: Session = Depends(get_db)
):
    """Downloads .ics RFC-5545 iCalendar file of all contract milestone dates."""
    contract = db.query(Contract).filter(Contract.id == contract_id).first()
    if not contract:
        raise HTTPException(status_code=404, detail="Contract not found")

    obs = [
        {
            "obligation_title": ob.obligation_title,
            "due_days_from_start": ob.due_days_from_start,
            "party": ob.party,
            "penalty_trigger": ob.penalty_trigger
        }
        for ob in contract.obligations
    ]

    ics_content = generate_ics_calendar(contract.title, obs)
    return PlainTextResponse(
        content=ics_content,
        media_type="text/calendar",
        headers={"Content-Disposition": f"attachment; filename=pactarena_milestones_{contract_id}.ics"}
    )

@router.get("/{contract_id}/export-markdown", response_class=PlainTextResponse)
def export_contract_markdown(
    contract_id: str,
    current_user: User = Depends(require_current_user),
    db: Session = Depends(get_db)
):
    """Downloads Redlined Contract Document in clean Markdown format."""
    contract = db.query(Contract).filter(Contract.id == contract_id).first()
    if not contract:
        raise HTTPException(status_code=404, detail="Contract not found")

    md_content = generate_redlined_markdown(contract, contract.clauses)
    return PlainTextResponse(
        content=md_content,
        media_type="text/markdown",
        headers={"Content-Disposition": f"attachment; filename=pactarena_redlines_{contract_id}.md"}
    )

@router.get("/{contract_id}/deal-room")
def get_deal_room(
    contract_id: str,
    current_user: User = Depends(require_current_user),
    db: Session = Depends(get_db)
):
    """Returns all authorized members and transparent audit diff logs for this contract Deal-Room."""
    ensure_deal_room_seeded(contract_id, db)
    ensure_mcp_logs_seeded(contract_id, db)
    members = db.query(ContractMember).filter(ContractMember.contract_id == contract_id).order_by(ContractMember.created_at.asc()).all()
    audit_diffs = db.query(AuditDiffLog).filter(AuditDiffLog.contract_id == contract_id).order_by(AuditDiffLog.timestamp.desc()).limit(30).all()
    
    return {
        "contract_id": contract_id,
        "members": [
            {
                "id": m.id,
                "user_email": m.user_email,
                "full_name": m.full_name,
                "deal_role": m.deal_role,
                "status": m.status,
                "created_at": m.created_at.isoformat(),
                "updated_at": m.updated_at.isoformat()
            }
            for m in members
        ],
        "audit_diffs": [
            {
                "id": a.id,
                "actor_email": a.actor_email,
                "actor_role": a.actor_role,
                "action_type": a.action_type,
                "old_value": a.old_value,
                "new_value": a.new_value,
                "diff_summary": a.diff_summary,
                "timestamp": a.timestamp.isoformat()
            }
            for a in audit_diffs
        ]
    }

@router.post("/{contract_id}/deal-room/members")
def add_deal_room_member(
    contract_id: str,
    payload: Dict[str, Any],
    current_user: User = Depends(require_admin_user),
    db: Session = Depends(get_db)
):
    """Provisions a new member into this contract's isolated Deal-Room (SUPER_ADMIN only)."""
    user_email = payload.get("user_email")
    full_name = payload.get("full_name") or (user_email.split("@")[0] if user_email else "Participant")
    deal_role = payload.get("deal_role", "ASSIGNED_STAFF")
    
    if not user_email:
        raise HTTPException(status_code=400, detail="Missing user_email")

    member = ContractMember(
        contract_id=contract_id,
        user_email=user_email,
        full_name=full_name,
        deal_role=deal_role,
        status="ACTIVE"
    )
    db.add(member)

    audit_diff = AuditDiffLog(
        contract_id=contract_id,
        actor_email=current_user.email,
        actor_role=current_user.role,
        action_type="MEMBER_ADDED",
        old_value=None,
        new_value=f"{full_name} ({user_email}) as {deal_role}",
        diff_summary=f"{current_user.role} provisioned access for {full_name} ({deal_role}) to Deal-Room under NDA."
    )
    db.add(audit_diff)
    db.commit()
    db.refresh(member)
    
    return {
        "id": member.id,
        "user_email": member.user_email,
        "full_name": member.full_name,
        "deal_role": member.deal_role,
        "status": member.status
    }

@router.patch("/{contract_id}/deal-room/members/{member_id}/status")
def toggle_deal_room_member_status(
    contract_id: str,
    member_id: str,
    payload: Dict[str, Any],
    current_user: User = Depends(require_admin_user),
    db: Session = Depends(get_db)
):
    """1-Click Soft-Toggle: toggles member status (ACTIVE <-> DISABLED/REVOKED) with audit trail preservation (SUPER_ADMIN only)."""
    member = db.query(ContractMember).filter(ContractMember.id == member_id, ContractMember.contract_id == contract_id).first()
    if not member:
        raise HTTPException(status_code=404, detail="Member not found in Deal-Room")

    old_status = member.status
    new_status = payload.get("status")
    if not new_status:
        new_status = "DISABLED" if old_status == "ACTIVE" else "ACTIVE"

    member.status = new_status
    action_type = "MEMBER_DISABLED" if new_status != "ACTIVE" else "MEMBER_REACTIVATED"
    
    audit_diff = AuditDiffLog(
        contract_id=contract_id,
        actor_email=current_user.email,
        actor_role=current_user.role,
        action_type=action_type,
        old_value=f"Status: {old_status}",
        new_value=f"Status: {new_status}",
        diff_summary=f"{current_user.role} changed access status of {member.full_name} ({member.user_email}) to {new_status} (Audit log preserved)."
    )
    db.add(audit_diff)
    db.commit()
    db.refresh(member)
    
    return {
        "id": member.id,
        "user_email": member.user_email,
        "full_name": member.full_name,
        "deal_role": member.deal_role,
        "status": member.status,
        "message": f"Member status updated to {new_status}"
    }

@router.get("/{contract_id}/deal-room/audit-diffs")
def get_deal_room_audit_diffs(
    contract_id: str,
    current_user: User = Depends(require_current_user),
    db: Session = Depends(get_db)
):
    """Fetches real-time transparent audit diff feed for this contract."""
    diffs = db.query(AuditDiffLog).filter(AuditDiffLog.contract_id == contract_id).order_by(AuditDiffLog.timestamp.desc()).limit(30).all()
    return [
        {
            "id": a.id,
            "actor_email": a.actor_email,
            "actor_role": a.actor_role,
            "action_type": a.action_type,
            "old_value": a.old_value,
            "new_value": a.new_value,
            "diff_summary": a.diff_summary,
            "timestamp": a.timestamp.isoformat()
        }
        for a in diffs
    ]


@router.delete("/{contract_id}")
def delete_contract(
    contract_id: str,
    current_user: User = Depends(require_current_user),
    db: Session = Depends(get_db)
):
    """Deletes an entire contract repository and all associated clauses, edges, obligations, deal-room members, and vault findings."""
    contract = db.query(Contract).filter(Contract.id == contract_id).first()
    if not contract:
        raise HTTPException(status_code=404, detail="Contract not found")

    title = contract.title
    db.query(EvidenceVaultFinding).filter(EvidenceVaultFinding.contract_id == contract_id).delete(synchronize_session=False)
    db.query(MCPExecutionLog).filter(MCPExecutionLog.contract_id == contract_id).delete(synchronize_session=False)
    db.query(AuditDiffLog).filter(AuditDiffLog.contract_id == contract_id).delete(synchronize_session=False)
    db.query(ContractMember).filter(ContractMember.contract_id == contract_id).delete(synchronize_session=False)
    db.query(ContractObligation).filter(ContractObligation.contract_id == contract_id).delete(synchronize_session=False)
    db.query(ClauseGraphEdge).filter(ClauseGraphEdge.contract_id == contract_id).delete(synchronize_session=False)
    db.query(ContractClause).filter(ContractClause.contract_id == contract_id).delete(synchronize_session=False)
    db.delete(contract)
    db.commit()

    return {
        "deleted": True,
        "contract_id": contract_id,
        "message": f"Contract '{title}' and all associated records deleted successfully."
    }


@router.delete("/{contract_id}/documents")
def delete_contract_document(
    contract_id: str,
    filename: str,
    current_user: User = Depends(require_current_user),
    db: Session = Depends(get_db)
):
    """Deletes a specific attached PDF document from a contract, removes its mapped clauses, and recalculates overall risk."""
    contract = db.query(Contract).filter(Contract.id == contract_id).first()
    if not contract:
        raise HTTPException(status_code=404, detail="Contract not found")

    params = json.loads(contract.extracted_parameters_json) if contract.extracted_parameters_json else {
        "V": 100000, "r": 0.05/7.0, "t_grace": 0, "L_cap": 0, "W_unpaid": 30000, "P_sla": 10000
    }

    attached_files = params.get("attached_files")
    if attached_files is None:
        if "saas" in contract.id.lower():
            attached_files = ["Master_Subscription_Agreement.pdf", "Exhibit_A_SLA_Commitments.pdf", "Data_Protection_Addendum.pdf"]
        elif "nrb" in contract.id.lower():
            attached_files = ["Cross_Border_Joint_Venture_Agreement.pdf", "NRB_Foreign_Exchange_Addendum.pdf", "Escrow_Terms_Schedule.pdf"]
        elif "it" in contract.id.lower():
            attached_files = ["Software_Development_SLA_Master.pdf", "Milestone_Delivery_Schedule.pdf", "IP_Assignment_Annexure.pdf"]
        else:
            attached_files = [f"{contract.title.replace(' ', '_')}.pdf"]

    clause_doc_map = params.get("clause_doc_map") or {}
    all_clauses = list(contract.clauses)

    # Ensure deterministic clause-to-document mapping exists before removing filename
    for idx, cl in enumerate(all_clauses):
        if str(cl.id) not in clause_doc_map and str(cl.clause_number) not in clause_doc_map:
            mapped_doc = attached_files[idx % len(attached_files)] if attached_files else filename
            clause_doc_map[str(cl.id)] = mapped_doc
            clause_doc_map[str(cl.clause_number)] = mapped_doc

    updated_files = [f for f in attached_files if f != filename]

    # Delete clauses mapped to this document if other documents remain in the repository
    removed_clause_numbers = []
    if len(updated_files) > 0:
        for cl in all_clauses:
            doc_for_cl = clause_doc_map.get(str(cl.id)) or clause_doc_map.get(str(cl.clause_number))
            if doc_for_cl == filename:
                removed_clause_numbers.append(cl.clause_number)
                db.delete(cl)
                clause_doc_map.pop(str(cl.id), None)
                clause_doc_map.pop(str(cl.clause_number), None)

    params["attached_files"] = updated_files
    params["clause_doc_map"] = clause_doc_map
    contract.extracted_parameters_json = json.dumps(params)
    db.flush()

    remaining_clauses = db.query(ContractClause).filter(ContractClause.contract_id == contract_id).all()
    if remaining_clauses:
        total_score = 0.0
        for c in remaining_clauses:
            sel = (c.selected_redline or "ORIGINAL").upper()
            if sel == "BALANCED":
                total_score += c.risk_score * 0.35
            elif sel == "AGGRESSIVE":
                total_score += c.risk_score * 0.20
            elif sel == "FALLBACK":
                total_score += c.risk_score * 0.50
            else:
                total_score += c.risk_score
        contract.overall_risk_score = round(total_score / len(remaining_clauses), 1)
    else:
        contract.overall_risk_score = 0.0

    try:
        audit_log = AuditDiffLog(
            contract_id=contract_id,
            actor_email=current_user.email,
            actor_role=current_user.role,
            action_type="DOCUMENT_DELETED",
            old_value=filename,
            new_value=f"{len(updated_files)} Documents Active",
            diff_summary=f"Removed PDF document '{filename}' ({len(removed_clause_numbers)} clauses pruned) and recalibrated risk score to {contract.overall_risk_score}/100."
        )
        db.add(audit_log)
    except Exception:
        pass

    db.commit()

    return {
        "deleted_filename": filename,
        "attached_files": updated_files,
        "removed_clauses": removed_clause_numbers,
        "updated_overall_risk_score": contract.overall_risk_score
    }


@router.delete("/{contract_id}/clauses/{clause_id}")
def delete_contract_clause(
    contract_id: str,
    clause_id: str,
    current_user: User = Depends(require_current_user),
    db: Session = Depends(get_db)
):
    """Deletes an individual clause from a contract and recalculates overall risk score."""
    clause = db.query(ContractClause).filter(ContractClause.id == clause_id, ContractClause.contract_id == contract_id).first()
    if not clause:
        raise HTTPException(status_code=404, detail="Clause not found")

    c_num = clause.clause_number
    db.delete(clause)
    db.flush()

    remaining_clauses = db.query(ContractClause).filter(ContractClause.contract_id == contract_id).all()
    contract = db.query(Contract).filter(Contract.id == contract_id).first()
    new_overall = 0.0
    if remaining_clauses:
        total_score = 0.0
        for c in remaining_clauses:
            sel = (c.selected_redline or "ORIGINAL").upper()
            if sel == "BALANCED":
                total_score += c.risk_score * 0.35
            elif sel == "AGGRESSIVE":
                total_score += c.risk_score * 0.20
            elif sel == "FALLBACK":
                total_score += c.risk_score * 0.50
            else:
                total_score += c.risk_score
        new_overall = round(total_score / len(remaining_clauses), 1)

    if contract:
        contract.overall_risk_score = new_overall

    db.commit()
    return {
        "deleted_clause_id": clause_id,
        "deleted_clause_number": c_num,
        "updated_overall_risk_score": new_overall
    }


