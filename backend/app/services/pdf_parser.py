import re
import io
import logging
from typing import Dict, Any, List, Tuple, Optional
import fitz  # PyMuPDF

logger = logging.getLogger(__name__)

# PII Patterns for Anonymization Shield
EMAIL_REGEX = re.compile(r'\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b')
BANK_IBAN_REGEX = re.compile(r'\b([A-Z]{2}\d{2}[A-Za-z0-9]{11,30}|\b\d{10,18}\b)\b')
PHONE_REGEX = re.compile(r'(\+?\d{1,3}[-.\s]?)?(\(?\d{2,4}\)?[-.\s]?)?\d{3,4}[-.\s]?\d{3,4}\b')
SSN_TAX_REGEX = re.compile(r'\b\d{3}-\d{2}-\d{4}\b|\b\d{9}\b')

# Strict Clause Header Pattern:
# Requires "Clause X.Y" or "CLAUSE X.Y" followed by a separator (—, –, -, :) and a capitalized letter or number.
# Prevents mid-sentence line-wrap false splits (e.g. "under\nClause 7.3 is certified").
CLAUSE_HEADER_RE = re.compile(
    r'^\s*(?:Clause|CLAUSE)\s+(\d+(?:\.\d+)?)\s*[—–\-:]\s*([A-Z0-9][^\n]+)',
    re.MULTILINE
)

# Section Header Pattern (for extracting preamble or Section 1 commercial scope)
SECTION_HEADER_RE = re.compile(
    r'^\s*(?:SECTION|Section)\s+(\d+)\.\s+([A-Z0-9\s,–—\-&]{3,})',
    re.MULTILINE
)

FOOTER_RE = re.compile(
    r'(?:Contract ID:[^\n]*\nPage \d+ of \d+|Page \d+ of \d+)',
    re.IGNORECASE
)

def anonymize_pii(text: str) -> str:
    """
    Masks emails, IBAN/bank account numbers, phone numbers, and tax account numbers.
    IBAN is matched first to prevent long numeric bank strings being captured as phone numbers.
    """
    text = EMAIL_REGEX.sub('[REDACTED_EMAIL]', text)
    text = BANK_IBAN_REGEX.sub('[REDACTED_BANK_ACCOUNT]', text)
    text = PHONE_REGEX.sub('[REDACTED_PHONE]', text)
    text = SSN_TAX_REGEX.sub('[REDACTED_TAX_ID]', text)
    return text

def classify_cuad_category(title: str, text: str) -> Dict[str, Any]:
    """
    Deterministic CUAD Category Classifier.
    Evaluates clause title and body text against standard CUAD playbook risk categories.
    Never returns generic 'Document Name' for body clauses.
    """
    def check_match(target: str) -> Optional[Dict[str, Any]]:
        t = target.lower()
        if re.search(r'\b(uncapped|indemnif\w*|indemnit\w*|consequential damages|liquidated damages|liquidated delay penalty|limitation of client liability|liability trap|aggregate liability|lost profits|punitive)\b', t):
            return {"category": "Uncapped Liability & Indemnification", "rule_code": "CUAD-LIAB-006", "risk_score": 95.0, "risk_level": "CRITICAL"}
        if re.search(r'\b(uat|acceptance testing|acceptance prerequisite|deemed rejection|sign-off|scope revisions)\b', t):
            return {"category": "UAT & Acceptance Conditioning", "rule_code": "CUAD-UAT-004", "risk_score": 90.0, "risk_level": "CRITICAL"}
        if re.search(r'\b(intellectual property|work made for hire|vest\w*|source code|background tools|copyleft|open-source|patents|copyrights|trade secrets|proprietary rights)\b', t):
            return {"category": "IP Ownership & License Assignment", "rule_code": "CUAD-IP-003", "risk_score": 88.0, "risk_level": "CRITICAL"}
        if re.search(r'\b(sla|uptime|99\.\d+|mttr|incident response|downtime|service credit|on-call)\b', t):
            return {"category": "SLA & Engineering Capacity", "rule_code": "CUAD-SLA-005", "risk_score": 85.0, "risk_level": "HIGH"}
        if re.search(r'\b(tax|currency|exchange rate|bdt|usd|fx|wire fee|withholding tax|devaluation|repatriat\w*|remittance)\b', t):
            return {"category": "Cross-Border Tax & FX Risk", "rule_code": "CUAD-FX-002", "risk_score": 82.0, "risk_level": "HIGH"}
        if re.search(r'\b(terminat\w*|convenience|cause|clawback|24 hours|cure period|at will)\b', t):
            return {"category": "Unilateral Termination", "rule_code": "CUAD-TERM-007", "risk_score": 80.0, "risk_level": "HIGH"}
        if re.search(r'\b(payment|invoice|net-\d+|withhold|milestone|remit|fee|late interest|disbursement)\b', t):
            return {"category": "Payment Terms & Holdback", "rule_code": "CUAD-PAY-001", "risk_score": 75.0, "risk_level": "HIGH"}
        if re.search(r'\b(non-compete|non-solicitation|exclusiv\w*|36 months|solicit\w*|employee solicitation)\b', t):
            return {"category": "Restrictive Covenants & Non-Compete", "rule_code": "CUAD-COMP-008", "risk_score": 75.0, "risk_level": "HIGH"}
        if re.search(r'\b(scope|change directive|engineering hours|sprint|dependency delay|delay absorption|variation order)\b', t):
            return {"category": "Scope Creep & Change Control", "rule_code": "CUAD-SCP-010", "risk_score": 70.0, "risk_level": "HIGH"}
        if re.search(r'\b(governing law|arbitration|jurisdiction|venue|waiver of jury|delaware)\b', t):
            return {"category": "Governing Law & Dispute Venue", "rule_code": "CUAD-GOV-009", "risk_score": 65.0, "risk_level": "SAFE"}
        if re.search(r'\b(precedence|conflict|ambiguity|survival|interpretation|prevails)\b', t):
            return {"category": "Order of Precedence", "rule_code": "CUAD-ORD-011", "risk_score": 65.0, "risk_level": "SAFE"}
        if re.search(r'\b(data privacy|privacy|subprocessor|security breach|audit|soc-2|iso\s*27001|aes-256|encrypt\w*)\b', t):
            return {"category": "Compliance, Privacy & Security Audit", "rule_code": "CUAD-SEC-012", "risk_score": 75.0, "risk_level": "HIGH"}
        return None

    # 1. Match against Title first (highest specificity)
    matched = check_match(title)
    if matched:
        return matched

    # 2. Fallback: match against body text
    matched = check_match(text)
    if matched:
        return matched

    return {
        "category": "Operational Commitment",
        "rule_code": "CUAD-OPS-012",
        "risk_score": 50.0,
        "risk_level": "SAFE"
    }

def parse_clauses_from_text(raw_text: str, page_boundaries: Optional[List[Tuple[int, int, int]]] = None) -> List[Dict[str, Any]]:
    """
    Deterministic Legal Clause Parser.
    Extracts numbered legal clauses, captures Section 1 Preamble, ignores empty section headers,
    and accurately maps each clause to its PDF page number.
    """
    def find_page_for_pos(pos: int) -> int:
        if not page_boundaries:
            return 1
        for p_num, s_pos, e_pos in page_boundaries:
            if s_pos <= pos < e_pos:
                return p_num
        return 1

    cleaned_text = FOOTER_RE.sub('', raw_text)
    matches = list(CLAUSE_HEADER_RE.finditer(cleaned_text))
    clauses = []

    # Check for Section 1 Commercial Scope / Preamble before the first Clause X.Y
    sec1_match = SECTION_HEADER_RE.search(cleaned_text)
    if sec1_match and matches:
        first_clause_start = matches[0].start()
        if sec1_match.start() < first_clause_start:
            preamble_text = cleaned_text[sec1_match.start():first_clause_start].strip()
            # If preamble has substantive sentences (> 80 chars beyond header)
            lines = [l.strip() for l in preamble_text.split('\n') if l.strip()]
            if len(lines) > 1 and len(preamble_text) > 80:
                p_title = lines[0].replace("SECTION 1.", "").strip() or "Background, Definitions & Commercial Scope"
                p_body = "\n".join(lines[1:])
                c_class = classify_cuad_category(p_title, p_body)
                clauses.append({
                    "clause_number": "1.0",
                    "title": p_title,
                    "text": preamble_text,
                    "page": find_page_for_pos(sec1_match.start()),
                    "cuad_category": c_class["category"],
                    "rule_code": c_class["rule_code"],
                    "risk_score": c_class["risk_score"],
                    "risk_level": c_class["risk_level"]
                })

    # Parse all primary clauses
    if matches:
        for i, m in enumerate(matches):
            c_num = m.group(1).strip()
            c_title = m.group(2).strip()
            # Remove trailing colon or dash from title
            c_title = re.sub(r'[\s:—–\-]+$', '', c_title)

            start_idx = m.start()
            end_idx = matches[i + 1].start() if i + 1 < len(matches) else len(cleaned_text)

            raw_clause_content = cleaned_text[start_idx:end_idx].strip()

            # If last clause, truncate any trailing obligation matrix or signature table
            if i == len(matches) - 1:
                table_cut = re.search(r'\n(?:OBLIGATION\s+CODE|IN WITNESS WHEREOF)', raw_clause_content)
                if table_cut:
                    raw_clause_content = raw_clause_content[:table_cut.start()].strip()

            c_class = classify_cuad_category(c_title, raw_clause_content)
            clauses.append({
                "clause_number": c_num,
                "title": c_title,
                "text": raw_clause_content,
                "page": find_page_for_pos(start_idx),
                "cuad_category": c_class["category"],
                "rule_code": c_class["rule_code"],
                "risk_score": c_class["risk_score"],
                "risk_level": c_class["risk_level"]
            })
    else:
        # Fallback split into numbered paragraphs (1. 2. 3. etc.)
        num_pattern = re.compile(r'(?:^|\n)(\d+\.[\d\.]*)\s+([^\n]+)\n([\s\S]*?)(?=(?:\n\d+\.[\d\.]*\s+)|\Z)', re.MULTILINE)
        n_matches = list(num_pattern.finditer(cleaned_text))
        if n_matches:
            for idx, m in enumerate(n_matches):
                c_num = m.group(1).strip()
                c_title = m.group(2).strip()
                c_text = m.group(3).strip()
                c_class = classify_cuad_category(c_title, c_text)
                clauses.append({
                    "clause_number": c_num,
                    "title": c_title,
                    "text": c_text,
                    "page": find_page_for_pos(m.start()),
                    "cuad_category": c_class["category"],
                    "rule_code": c_class["rule_code"],
                    "risk_score": c_class["risk_score"],
                    "risk_level": c_class["risk_level"]
                })
        else:
            # Paragraph fallback
            paras = [p.strip() for p in cleaned_text.split("\n\n") if len(p.strip()) > 30]
            for idx, p in enumerate(paras):
                p_title = p.split("\n")[0][:60]
                c_class = classify_cuad_category(p_title, p)
                clauses.append({
                    "clause_number": f"{idx+1}.0",
                    "title": p_title,
                    "text": p,
                    "page": max(1, (idx // 4) + 1),
                    "cuad_category": c_class["category"],
                    "rule_code": c_class["rule_code"],
                    "risk_score": c_class["risk_score"],
                    "risk_level": c_class["risk_level"]
                })

    return clauses


def extract_financial_parameters(raw_text: str, clauses: List[Dict[str, Any]]) -> Dict[str, Any]:
    """
    Dynamically extracts financial parameters (V, r, t_grace, L_cap, W_unpaid, P_sla)
    from parsed PDF text and clause classifications instead of static defaults.
    """
    text_lower = raw_text.lower()

    # 1. Extract Contract Value (V) from explicit currency patterns ($150,000, USD 250,000, etc.)
    money_matches = re.findall(
        r'(?:\$|usd\s*|eur\s*|gbp\s*|bdt\s*)(\d{1,3}(?:,\d{3})+(?:\.\d{1,2})?|\d{4,9}(?:\.\d{1,2})?)',
        raw_text,
        re.IGNORECASE
    )
    parsed_amounts: List[float] = []
    for m in money_matches:
        try:
            val = float(m.replace(',', ''))
            if 2000.0 <= val <= 50000000.0:
                parsed_amounts.append(val)
        except ValueError:
            pass

    if parsed_amounts:
        # Use the primary commercial value (largest substantive figure or median of top figures)
        parsed_amounts.sort(reverse=True)
        v_val = float(parsed_amounts[0])
    else:
        # Scale deterministically by extracted clause count and average risk
        v_val = round(max(45000.0, len(clauses) * 6500.0), 2)

    # 2. Extract Delay Penalty Rate (r, daily fractional rate)
    r_val = 0.035 / 7.0  # default ~0.5% per day (3.5%/week)
    pct_match = re.search(
        r'(\d+(?:\.\d+)?)\s*%\s*(?:per\s+|every\s+|each\s+)?(day|daily|week|weekly|month|monthly)',
        text_lower
    )
    if pct_match:
        pct = float(pct_match.group(1)) / 100.0
        unit = pct_match.group(2)
        if 'day' in unit or 'daily' in unit:
            r_val = min(0.05, max(0.0005, pct))
        elif 'week' in unit:
            r_val = min(0.05, max(0.0005, pct / 7.0))
        elif 'month' in unit:
            r_val = min(0.05, max(0.0005, pct / 30.0))

    # 3. Extract Grace / Cure Period (t_grace in days)
    t_grace = 0
    grace_match = re.search(
        r'(?:grace\s+period|cure\s+period|right\s+to\s+cure|cure\s+within)[^\d\n]{0,30}(\d{1,2})\s*(?:business\s+|calendar\s+)?days',
        text_lower
    )
    if grace_match:
        t_grace = min(60, max(0, int(grace_match.group(1))))

    # 4. Extract Liability Cap (L_cap: 0 means uncapped)
    has_uncapped = bool(
        re.search(r'\b(uncapped|unlimited\s+liability|without\s+limit|no\s+limitation\s+of\s+liability)\b', text_lower)
        or any(c.get("cuad_category") == "Uncapped Liability & Indemnification" for c in clauses)
    )
    if has_uncapped:
        l_cap = 0.0
    else:
        cap_pct_match = re.search(r'(?:cap|exceed|limited\s+to)[^\d%\n]{0,35}(\d{2,3})\s*%\s*of\s*(?:the\s+)?(?:total\s+|aggregate\s+)?fees', text_lower)
        if cap_pct_match:
            l_cap = round((float(cap_pct_match.group(1)) / 100.0) * v_val, 2)
        else:
            l_cap = round(v_val * 0.5, 2)

    # 5. Extract Unpaid Milestone / Holdback Exposure (W_unpaid) & SLA Penalty (P_sla)
    holdback_match = re.search(r'(\d{1,2}(?:\.\d+)?)\s*%\s*(?:holdback|retention|withheld|final\s+milestone)', text_lower)
    if holdback_match:
        w_unpaid = round(v_val * (float(holdback_match.group(1)) / 100.0), 2)
    else:
        w_unpaid = round(v_val * 0.25, 2)

    has_sla = any(c.get("cuad_category") == "SLA & Engineering Capacity" for c in clauses)
    if len(parsed_amounts) > 1 and parsed_amounts[-1] < v_val * 0.25:
        p_sla = float(parsed_amounts[-1])
    else:
        p_sla = round(v_val * (0.06 if has_sla else 0.03), 2)

    return {
        "V": v_val,
        "r": r_val,
        "t_grace": t_grace,
        "L_cap": l_cap,
        "W_unpaid": w_unpaid,
        "P_sla": p_sla
    }


def extract_dynamic_obligations(clauses: List[Dict[str, Any]], raw_text: str = "") -> List[Dict[str, Any]]:
    """
    Dynamically extracts operational and commercial obligations from parsed contract clauses
    by inspecting deadlines, notice periods, payment terms, and CUAD risk categories.
    """
    obligations: List[Dict[str, Any]] = []
    seen_titles = set()

    for idx, cl in enumerate(clauses):
        c_num = cl.get("clause_number", f"{idx + 1}.0")
        c_title = cl.get("title", "Contractual Commitment")
        c_text = cl.get("text", "")
        c_cat = cl.get("cuad_category", "Operational Commitment")
        t_low = c_text.lower()

        # Determine responsible party from clause text
        if re.search(r'\b(client\s+shall|customer\s+shall|company\s+shall\s+pay|client\s+agrees)\b', t_low):
            party = "CLIENT"
        elif re.search(r'\b(each\s+party|both\s+parties|mutual)\b', t_low):
            party = "MUTUAL"
        else:
            party = "VENDOR"

        # Detect day/hour deadlines in clause
        due_days: Optional[int] = None
        day_match = re.search(r'(?:within|net[\s\-]*|after|no\s+later\s+than|at\s+least)\s*(\d{1,3})\s*(?:business\s+|calendar\s+)?days', t_low)
        hour_match = re.search(r'(\d{1,3})\s*hours', t_low)
        month_match = re.search(r'(\d{1,2})\s*months', t_low)

        if day_match:
            due_days = max(1, min(365, int(day_match.group(1))))
        elif hour_match:
            hrs = int(hour_match.group(1))
            due_days = max(1, round(hrs / 24))
        elif month_match:
            due_days = max(7, min(365, int(month_match.group(1)) * 30))

        # Detect recurrence
        if re.search(r'\b(weekly|each\s+week|per\s+week)\b', t_low):
            cycle = "WEEKLY"
        elif re.search(r'\b(monthly|each\s+month|per\s+month)\b', t_low):
            cycle = "MONTHLY"
        elif re.search(r'\b(quarterly|each\s+quarter)\b', t_low):
            cycle = "QUARTERLY"
        elif re.search(r'\b(annual|annually|yearly)\b', t_low):
            cycle = "ANNUAL"
        elif re.search(r'\b(24/7|continuous|uptime|incident\s+response)\b', t_low):
            cycle = "CONTINUOUS"
        else:
            cycle = "ONE_OFF"

        # Include clause if it has an explicit time window or belongs to an actionable category
        actionable_cats = {
            "Uncapped Liability & Indemnification",
            "IP Ownership & License Assignment",
            "Payment Terms & Holdback",
            "UAT & Acceptance Conditioning",
            "SLA & Engineering Capacity",
            "Unilateral Termination",
            "Compliance, Privacy & Security Audit",
            "Scope Creep & Change Control",
            "Cross-Border Tax & FX Risk",
        }
        if due_days is not None or c_cat in actionable_cats:
            if due_days is None:
                due_days = min(90, 14 + idx * 7)

            clean_title = f"Clause {c_num}: {c_title[:65]}"
            if clean_title in seen_titles:
                continue
            seen_titles.add(clean_title)

            # Derive penalty trigger from clause category and text
            if "penalty" in t_low or "liquidated" in t_low:
                trigger = f"Liquidated damages under Clause {c_num}"
            elif "withhold" in t_low or "holdback" in t_low:
                trigger = f"Milestone payment holdback (Clause {c_num})"
            elif "terminat" in t_low:
                trigger = f"Termination for cause / breach (Clause {c_num})"
            elif "sla" in t_low or "uptime" in t_low:
                trigger = f"SLA service credit / penalty (Clause {c_num})"
            else:
                trigger = f"{c_cat} enforcement (Clause {c_num})"

            obligations.append({
                "party": party,
                "obligation_title": clean_title,
                "due_days_from_start": due_days,
                "recurring_cycle": cycle,
                "penalty_trigger": trigger
            })

        if len(obligations) >= 8:
            break

    # Fallback if document had zero actionable clauses: derive from first 2 extracted clauses
    if not obligations and clauses:
        for idx, cl in enumerate(clauses[:2]):
            c_num = cl.get("clause_number", f"{idx + 1}.0")
            c_title = cl.get("title", "Contractual Deliverable")
            obligations.append({
                "party": "VENDOR" if idx == 0 else "CLIENT",
                "obligation_title": f"Clause {c_num}: {c_title[:65]}",
                "due_days_from_start": 15 * (idx + 1),
                "recurring_cycle": "ONE_OFF",
                "penalty_trigger": f"Clause {c_num} compliance review"
            })

    return obligations


def extract_pdf_content(file_bytes: bytes) -> Dict[str, Any]:
    """
    Hybrid PDF extraction using PyMuPDF (fitz) for sub-second text/table parsing,
    with automatic PII masking, exact page boundary mapping, and deterministic CUAD classification.
    """
    doc = fitz.open(stream=file_bytes, filetype="pdf")
    pages_text = []
    page_boundaries = []
    extracted_tables = []
    has_scanned_images = False

    combined_text = ""
    for page_idx in range(len(doc)):
        page = doc[page_idx]
        text = page.get_text()
        pages_text.append(text)

        start_pos = len(combined_text)
        combined_text += text + "\n\n"
        end_pos = len(combined_text)
        page_boundaries.append((page_idx + 1, start_pos, end_pos))

        # Check for tables using PyMuPDF 1.23+ table finder
        try:
            tabs = page.find_tables()
            for t in tabs:
                extracted_tables.append({
                    "page": page_idx + 1,
                    "headers": t.header.names if t.header else [],
                    "rows": t.extract()
                })
        except Exception:
            pass

        # Check if page has images or is mostly scanned
        images = page.get_images()
        if len(images) > 0 and len(text.strip()) < 100:
            has_scanned_images = True

    anonymized_text = anonymize_pii(combined_text)
    clauses = parse_clauses_from_text(anonymized_text, page_boundaries)
    financial_params = extract_financial_parameters(combined_text, clauses)
    dynamic_obligations = extract_dynamic_obligations(clauses, combined_text)

    return {
        "page_count": len(doc),
        "raw_text": combined_text,
        "anonymized_text": anonymized_text,
        "clauses": clauses,
        "tables": extracted_tables,
        "has_scanned_images": has_scanned_images,
        "financial_params": financial_params,
        "obligations": dynamic_obligations
    }
