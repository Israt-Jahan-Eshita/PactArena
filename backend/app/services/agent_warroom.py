import json
import logging
from typing import Dict, Any, List, Optional
from groq import Groq

from app.config import settings

logger = logging.getLogger(__name__)

def calculate_acceptance_probability(option_type: str, cuad_distance: float = 0.1, one_sided_penalty: float = 0.05) -> float:
    """
    Pareto equilibrium acceptance formula:
    Acceptance Score = 100 * (1 - w1 * D_CUAD - w2 * OneSidedPenalty)
    """
    if option_type == "AGGRESSIVE":
        # Aggressive edits heavily favor the user, reducing counterparty acceptance
        score = 100.0 * (1.0 - (0.25 * (1.0 + cuad_distance)) - 0.15)
        return round(max(35.0, min(65.0, score)), 1)
    elif option_type == "BALANCED":
        # Balanced Win-Win aligns with market standard bilateral terms
        score = 100.0 * (1.0 - (0.08 * cuad_distance) - (0.04 * one_sided_penalty))
        return round(max(82.0, min(92.0, score)), 1)
    else:  # SAFE_FALLBACK
        # Minimal friction edit has highest counterparty acceptance
        score = 100.0 * (1.0 - (0.03 * cuad_distance) - (0.02 * one_sided_penalty))
        return round(max(92.0, min(98.0, score)), 1)

def run_3_agent_warroom_debate(
    clause_number: str,
    clause_text: str,
    category: str,
    risk_level: str,
    matched_rule: Optional[Dict[str, Any]] = None,
    graph_cycle_info: Optional[str] = None,
    sla_telemetry_info: Optional[str] = None
) -> Dict[str, Any]:
    """
    Orchestrates the 3-Agent Adversarial Negotiation War-Room.
    Calls Groq (llama-3.3-70b-versatile) with single-pass prompt if key is present,
    or runs deterministic domain-expert synthesis fallback.
    """
    prompt = f"""You are the PactArena AI 3-Agent Contract Negotiation War-Room.
Analyze this high-risk contract clause and generate a structured debate followed by 3 Pareto-optimal redlines.

CONTRACT CLAUSE:
- Number: {clause_number}
- Category: {category}
- Risk Level: {risk_level}
- Text: "{clause_text}"
{f"- Violated Rule: {matched_rule.get('rule_code')} - {matched_rule.get('rule_title')}" if matched_rule else ""}
{f"- Graph Cycle Alert: {graph_cycle_info}" if graph_cycle_info else ""}
{f"- SLA Telemetry Mismatch: {sla_telemetry_info}" if sla_telemetry_info else ""}

PERSONAS:
1. Agent 1 (Opposing Counsel): Explain why the counterparty drafted this clause and their commercial justification.
2. Agent 2 (User Defender): Point out the lethal trap, graph cycle, or financial risk to the user.
3. Agent 3 (Arbiter & Deal Optimizer): Synthesize 3 concrete redline options with legal Chain-of-Thought rationale:
   - Option A (Aggressive): Maximum protection for user.
   - Option B (Balanced Win-Win): Industry-standard mutual compromise (Recommended).
   - Option C (Safe Fallback): Smallest friction edit to get signed quickly.

Output ONLY valid JSON matching this exact schema:
{{
  "debate": {{
    "opposing_counsel": "...",
    "user_defender": "...",
    "arbiter_summary": "..."
  }},
  "options": {{
    "aggressive": {{
      "text": "...",
      "acceptance_prob": 58.0
    }},
    "balanced": {{
      "text": "...",
      "acceptance_prob": 88.5
    }},
    "fallback": {{
      "text": "...",
      "acceptance_prob": 95.0
    }}
  }}
}}"""

    if settings.GROQ_API_KEY and settings.GROQ_API_KEY.strip():
        try:
            client = Groq(api_key=settings.GROQ_API_KEY)
            completion = client.chat.completions.create(
                model=settings.GROQ_TEXT_MODEL,
                messages=[
                    {"role": "system", "content": "You are a professional legal-tech reasoning engine. Output valid JSON only."},
                    {"role": "user", "content": prompt}
                ],
                temperature=0.2,
                response_format={"type": "json_object"}
            )
            raw_content = completion.choices[0].message.content
            parsed = json.loads(raw_content)
            if "debate" in parsed and "options" in parsed:
                return parsed
        except Exception as e:
            logger.warning(f"Groq API call failed, falling back to deterministic synthesis: {e}")

    # Deterministic Expert Fallback (Safe offline execution)
    rule_code = matched_rule.get("rule_code", "CUAD-RULE") if matched_rule else "CUAD-SPEC-01"
    gold = matched_rule.get("gold_standard_clause") if matched_rule else None

    balanced_text = gold if gold else f"The provisions of Clause {clause_number} shall be subject to a ten (10) business day cure period and capped at mutual aggregate liability equal to fees paid in preceding 12 months."
    aggressive_text = f"Clause {clause_number} is hereby deleted and superseded by standard vendor protection terms without delay liquidated damages."
    fallback_text = f"The terms of Clause {clause_number} shall apply solely after written notice and a fifteen (15) day remediation window."

    prob_agg = calculate_acceptance_probability("AGGRESSIVE")
    prob_bal = calculate_acceptance_probability("BALANCED")
    prob_fal = calculate_acceptance_probability("SAFE_FALLBACK")

    return {
        "debate": {
            "opposing_counsel": f"Client inserted Clause {clause_number} to safeguard project completion velocity and retain maximum contractual leverage.",
            "user_defender": f"Violates {rule_code}. Creates an unhedged operational risk exposure without bilateral grace periods or reciprocity.",
            "arbiter_summary": f"Recommend transitioning from unilateral enforcement to bilateral commercially balanced standards with objective milestones."
        },
        "options": {
            "aggressive": {
                "text": aggressive_text,
                "acceptance_prob": prob_agg
            },
            "balanced": {
                "text": balanced_text,
                "acceptance_prob": prob_bal
            },
            "fallback": {
                "text": fallback_text,
                "acceptance_prob": prob_fal
            }
        }
    }

