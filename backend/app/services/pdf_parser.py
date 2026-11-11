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
        if re.search(r'\b(uncapped|indemnif|consequential damages|liquidated damages|liquidated delay penalty|limitation of client liability|liability trap|aggregate liability)\b', t):
            return {"category": "Uncapped Liability & Indemnification", "rule_code": "CUAD-LIAB-006", "risk_score": 95.0, "risk_level": "CRITICAL"}
        if re.search(r'\b(uat|acceptance testing|acceptance prerequisite|deemed rejection|sign-off|scope revisions)\b', t):
            return {"category": "UAT & Acceptance Conditioning", "rule_code": "CUAD-UAT-004", "risk_score": 90.0, "risk_level": "CRITICAL"}
        if re.search(r'\b(intellectual property|work made for hire|vest|source code|background tools|copyleft|open-source)\b', t):
            return {"category": "IP Ownership & License Assignment", "rule_code": "CUAD-IP-003", "risk_score": 88.0, "risk_level": "CRITICAL"}
        if re.search(r'\b(sla|uptime|99\.\d+|mttr|incident response|downtime|service credit|on-call)\b', t):
            return {"category": "SLA & Engineering Capacity", "rule_code": "CUAD-SLA-005", "risk_score": 85.0, "risk_level": "HIGH"}
        if re.search(r'\b(tax|currency|exchange rate|bdt|usd|fx|wire fee|withholding tax|devaluation)\b', t):
            return {"category": "Cross-Border Tax & FX Risk", "rule_code": "CUAD-FX-002", "risk_score": 82.0, "risk_level": "HIGH"}
        if re.search(r'\b(terminat|convenience|cause|clawback|24 hours|cure period)\b', t):
            return {"category": "Unilateral Termination", "rule_code": "CUAD-TERM-007", "risk_score": 80.0, "risk_level": "HIGH"}
        if re.search(r'\b(payment|invoice|net-\d+|withhold|milestone|remit|fee|late interest)\b', t):
            return {"category": "Payment Terms & Holdback", "rule_code": "CUAD-PAY-001", "risk_score": 75.0, "risk_level": "HIGH"}
        if re.search(r'\b(non-compete|non-solicitation|exclusiv|36 months|solicit|employee solicitation)\b', t):
            return {"category": "Restrictive Covenants & Non-Compete", "rule_code": "CUAD-COMP-008", "risk_score": 75.0, "risk_level": "HIGH"}
        if re.search(r'\b(scope|change directive|engineering hours|sprint|dependency delay|delay absorption)\b', t):
            return {"category": "Scope Creep & Change Control", "rule_code": "CUAD-SCP-010", "risk_score": 70.0, "risk_level": "HIGH"}
        if re.search(r'\b(governing law|arbitration|jurisdiction|venue|waiver of jury|delaware)\b', t):
            return {"category": "Governing Law & Dispute Venue", "rule_code": "CUAD-GOV-009", "risk_score": 65.0, "risk_level": "SAFE"}
        if re.search(r'\b(precedence|conflict|ambiguity|survival|interpretation)\b', t):
            return {"category": "Order of Precedence", "rule_code": "CUAD-ORD-011", "risk_score": 65.0, "risk_level": "SAFE"}
        if re.search(r'\b(data privacy|privacy|subprocessor|security breach|audit|soc-2)\b', t):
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

    return {
        "page_count": len(doc),
        "raw_text": combined_text,
        "anonymized_text": anonymized_text,
        "clauses": clauses,
        "tables": extracted_tables,
        "has_scanned_images": has_scanned_images
    }
