import json
from datetime import datetime, timedelta
from typing import Dict, Any, List

def generate_ics_calendar(contract_title: str, obligations: List[Dict[str, Any]]) -> str:
    """
    Generates an RFC-5545 compliant .ics iCalendar file for contract milestone dates.
    """
    now_str = datetime.utcnow().strftime("%Y%m%dT%H%M%SZ")
    lines = [
        "BEGIN:VCALENDAR",
        "VERSION:2.0",
        "PRODID:-//PactArena AI//ContractMind Milestone Scheduler//EN",
        "CALSCALE:GREGORIAN",
        "METHOD:PUBLISH",
        f"X-WR-CALNAME:PactArena - {contract_title}"
    ]

    base_date = datetime.utcnow()
    for idx, ob in enumerate(obligations):
        due_days = int(ob.get("due_days_from_start", 30))
        event_date = base_date + timedelta(days=due_days)
        date_str = event_date.strftime("%Y%m%d")
        
        uid = f"pactarena-{idx}-{date_str}@pactarena.ai"
        title = ob.get("obligation_title", f"Milestone #{idx+1}")
        party = ob.get("party", "VENDOR")
        penalty = ob.get("penalty_trigger", "None")

        lines.extend([
            "BEGIN:VEVENT",
            f"UID:{uid}",
            f"DTSTAMP:{now_str}",
            f"DTSTART;VALUE=DATE:{date_str}",
            f"DTEND;VALUE=DATE:{date_str}",
            f"SUMMARY:[{party}] {title}",
            f"DESCRIPTION:PactArena Contract Milestone.\\nParty: {party}\\nPenalty Risk: {penalty}",
            "STATUS:CONFIRMED",
            "END:VEVENT"
        ])

    lines.append("END:VCALENDAR")
    return "\r\n".join(lines)

def generate_redlined_markdown(contract: Any, clauses: List[Any]) -> str:
    """
    Generates a professional Markdown document showing Original vs Redlined text
    with Acceptance Probabilities and Chain-of-Thought Rationale.
    """
    md = [
        f"# Redlined Contract Document: {contract.title}",
        f"**Jurisdiction:** {contract.jurisdiction}  ",
        f"**Counterparty:** {contract.counterparty_name}  ",
        f"**Audit Status:** {contract.status} (Overall Risk Score: {contract.overall_risk_score}/100)  ",
        f"**Generated:** {datetime.utcnow().strftime('%Y-%m-%d %H:%M:%S UTC')}  ",
        "",
        "> *Legal Notice: This document is produced by PactArena AI as an operational and financial risk simulation tool. Consult licensed local legal counsel prior to formal signing.*",
        "",
        "---",
        "## Clause-by-Clause Redline Analysis",
        ""
    ]

    for cl in clauses:
        md.append(f"### Clause {cl.clause_number}: {cl.cuad_category} (Risk Level: {cl.risk_level} - {cl.risk_score}/100)")
        md.append("#### Original Text:")
        md.append(f"> {cl.original_text.replace(chr(10), ' ')}")
        md.append("")
        
        # Parse redline options
        sel_upper = (cl.selected_redline or "ORIGINAL").upper()
        selected_text = cl.original_text
        if cl.redline_options_json:
            try:
                opts = json.loads(cl.redline_options_json)
                if sel_upper == "ORIGINAL":
                    bal_opt = opts.get("balanced", {})
                    rec_text = bal_opt.get("text", cl.original_text) if isinstance(bal_opt, dict) else str(bal_opt)
                    prob = bal_opt.get("acceptance_prob", 92.0) if isinstance(bal_opt, dict) else 92.0
                    md.append("#### Status: UNMODIFIED ORIGINAL (No Redline Applied Yet)")
                    md.append(f"**Recommended Balanced Option (Acceptance Probability: {prob}%):**\n```\n{rec_text}\n```")
                else:
                    sel_key = sel_upper.lower()
                    selected_opt = opts.get(sel_key, opts.get("balanced", {}))
                    selected_text = selected_opt.get("text", cl.original_text) if isinstance(selected_opt, dict) else str(selected_opt)
                    prob = selected_opt.get("acceptance_prob", 85.0) if isinstance(selected_opt, dict) else 85.0
                    md.append(f"#### Active Applied Redline ({sel_upper} - Client Acceptance Probability: {prob}%):")
                    md.append(f"**Applied Amendment:**\n```\n{selected_text}\n```")
            except Exception:
                md.append(f"#### Active Redline ({sel_upper}):\n```\n{selected_text}\n```")
        else:
            md.append(f"#### Active Redline ({sel_upper}):\n```\n{selected_text}\n```")
        md.append("")

        if cl.agent_debate_json:
            try:
                debate = json.loads(cl.agent_debate_json)
                md.append(f"**Legal Rationale (Arbiter):** {debate.get('arbiter_summary', '')}")
            except Exception:
                pass
        md.append("\n---\n")

    return "\n".join(md)

