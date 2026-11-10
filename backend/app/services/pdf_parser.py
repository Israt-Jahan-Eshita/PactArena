import re
import io
import logging
from typing import Dict, Any, List
import fitz  # PyMuPDF
from app.config import settings

logger = logging.getLogger(__name__)

# PII Patterns for Anonymization Shield
EMAIL_REGEX = re.compile(r'\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b')
BANK_IBAN_REGEX = re.compile(r'\b([A-Z]{2}\d{2}[A-Za-z0-9]{11,30}|\b\d{10,18}\b)\b')
PHONE_REGEX = re.compile(r'(\+?\d{1,3}[-.\s]?)?(\(?\d{2,4}\)?[-.\s]?)?\d{3,4}[-.\s]?\d{3,4}\b')
SSN_TAX_REGEX = re.compile(r'\b\d{3}-\d{2}-\d{4}\b|\b\d{9}\b')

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

def parse_clauses_from_text(raw_text: str) -> List[Dict[str, Any]]:
    """Splits raw text into structured clauses based on standard legal numbering patterns."""
    clauses = []
    # Pattern matching Section X, Clause X.Y, Article X, Annex X.Y, etc.
    clause_pattern = re.compile(
        r'(?:^|\n)(?:SECTION|Section|CLAUSE|Clause|ARTICLE|Article|ANNEX|Annex)\s+([A-Za-z0-9\.\-_]+)(?:[:\.\s\-]+)([^\n]+)?\n([\s\S]*?)(?=(?:\n(?:SECTION|Section|CLAUSE|Clause|ARTICLE|Article|ANNEX|Annex)\s+[A-Za-z0-9\.\-_]+)|\Z)',
        re.MULTILINE
    )
    
    matches = list(clause_pattern.finditer(raw_text))
    if matches:
        for idx, m in enumerate(matches):
            c_num = m.group(1).strip()
            c_title = (m.group(2) or f"Clause {c_num}").strip()
            c_text = m.group(3).strip()
            clauses.append({
                "clause_number": c_num,
                "title": c_title,
                "text": f"{c_title}\n{c_text}" if c_title not in c_text else c_text,
                "page": max(1, (idx // 3) + 1)
            })
    else:
        # Fallback split by numbered paragraphs (1. 2. 3. etc.)
        num_pattern = re.compile(r'(?:^|\n)(\d+\.[\d\.]*)\s+([^\n]+)\n([\s\S]*?)(?=(?:\n\d+\.[\d\.]*\s+)|\Z)', re.MULTILINE)
        n_matches = list(num_pattern.finditer(raw_text))
        if n_matches:
            for idx, m in enumerate(n_matches):
                clauses.append({
                    "clause_number": m.group(1).strip(),
                    "title": m.group(2).strip(),
                    "text": m.group(3).strip(),
                    "page": max(1, (idx // 3) + 1)
                })
        else:
            # Fallback split into paragraphs
            paras = [p.strip() for p in raw_text.split("\n\n") if len(p.strip()) > 30]
            for idx, p in enumerate(paras):
                clauses.append({
                    "clause_number": f"{idx+1}.0",
                    "title": p.split("\n")[0][:60],
                    "text": p,
                    "page": max(1, (idx // 4) + 1)
                })
                
    return clauses

def extract_pdf_content(file_bytes: bytes) -> Dict[str, Any]:
    """
    Hybrid PDF extraction using PyMuPDF (fitz) for sub-second text/table parsing,
    with automatic PII masking and fallback image detection.
    """
    doc = fitz.open(stream=file_bytes, filetype="pdf")
    pages_text = []
    extracted_tables = []
    has_scanned_images = False
    
    for page_idx in range(len(doc)):
        page = doc[page_idx]
        text = page.get_text()
        pages_text.append(text)
        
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
            
    full_raw_text = "\n\n".join(pages_text)
    anonymized_text = anonymize_pii(full_raw_text)
    clauses = parse_clauses_from_text(anonymized_text)
    
    return {
        "page_count": len(doc),
        "raw_text": full_raw_text,
        "anonymized_text": anonymized_text,
        "clauses": clauses,
        "tables": extracted_tables,
        "has_scanned_images": has_scanned_images
    }

