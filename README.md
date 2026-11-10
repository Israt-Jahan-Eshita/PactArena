# PactArena AI
**Autonomous Neuro-Symbolic Contract Topology Graph, Deterministic Financial Exposure Simulator & 3-Agent Negotiation Engine**

```
Domain & Track: JusticeSphere AI — ContractMind (Challenge #46)
Target Audience: Software Exporters, Freelance Agencies, Non-Resident Bangladeshi (NRB) Investors & SMEs
Compliance Standard: Pre-Signature Operational Decision Support System (Non-Law Firm Replacement)
Core Stack: Python (FastAPI), PostgreSQL 18, Next.js 15, NetworkX, NumPy, SciPy, PyMuPDF, Groq API, MCP SDK
```

---

## 1. Executive Summary

PactArena AI is an enterprise-grade pre-signature contract risk simulation system designed to solve the fatal failure modes of modern Large Language Model (LLM) legal assistants. Standard generative AI contract tools review clauses in isolation, routinely missing multi-page circular deadlock traps, hidden cash-flow liabilities, and operational service-level agreement (SLA) mismatches.

PactArena introduces a hybrid Neuro-Symbolic architecture combining:
1. **Topological Graph Cycle Analysis (`NetworkX`):** Formal directed graph mapping with safe Directed Acyclic Graph (DAG) condensation to detect multi-hop circular traps across pages.
2. **Deterministic Financial Math Engine (`NumPy`/`SciPy`):** Sub-millisecond worst-case exposure calculation ($E_{\text{worst}}$) coupled with a 500-run vectorized Monte Carlo Value-at-Risk (VaR) simulator.
3. **105 Canonical Risk Rules:** Distilled from the Atticus Contract Understanding Dataset (CUAD v1) across 41 legal categories.
4. **Standardized Model Context Protocol (MCP) Server:** Exposing 5 symbolic verification tools with millisecond database audit logging.
5. **3-Agent Adversarial Negotiation War-Room:** Opposing Counsel, User Defender, and Arbiter personas generating 3 Pareto-optimal redline choices with quantified Client Acceptance Probabilities.

---

## 2. The Core Problem

Real-world commercial agreements for software development, IT outsourcing, and cross-border joint ventures contain systemic structural vulnerabilities:

```
+-------------------------------------------------------------------------------------------------------+
|                                    THE THREE COMMERCIAL DEADFALLS                                    |
+-----------------------------------+-----------------------------------+-------------------------------+
| 1. Cross-Clause Circular Traps    | 2. Operational SLA Mismatches     | 3. Unhedged Financial Exposure|
| Clause 3.1 ties payment to UAT    | Contract promises 4.0h Severity 1 | Uncapped consequential damages|
| sign-off; Annex B.4 allows        | recovery; engineering historical  | combined with subjective UAT  |
| infinite client revisions; Clause | P90 resolution time is 9.5 hours. | acceptance withholding 100% of|
| 14.2 assesses 5% weekly delay     | Signing creates instant breach    | milestone capital indefinitely|
| penalties. Deadlock is guaranteed.| and EUR 2,500/hr cash penalties.  | without statutory interest.   |
+-----------------------------------+-----------------------------------+-------------------------------+
```

---

## 3. System Architecture & Data Flow

```mermaid
graph TD
    A[Contract PDF / 1-Click Demo] --> B[PyMuPDF Fast Parser]
    B --> C[PII Anonymization Shield]
    C -->|Emails, Phones, IBANs Masked| D[Structured Clause & Table Ingestion]
    
    subgraph Symbolic Engine
        D --> E[105-Rule CUAD v1 Registry]
        D --> F[NetworkX Directed Graph Engine]
        F --> G[Tarjan SCC & nx.condensation DAG]
        D --> H[Deterministic Math Engine]
        H --> I[500-Run NumPy Monte Carlo Simulator]
    end

    subgraph MCP Plugin Telemetry
        E <--> J[MCP JSON-RPC Server]
        F <--> J
        H <--> J
        K[(PostgreSQL: sla_telemetry_profiles)] <--> J
        J --> L[(PostgreSQL: mcp_execution_logs)]
    end

    subgraph Adversarial Negotiation
        D & E & G & J --> M[3-Agent War-Room]
        M --> N[Agent 1: Opposing Counsel]
        M --> O[Agent 2: User Defender]
        M --> P[Agent 3: Arbiter & Optimizer]
        P --> Q[3 Pareto Redlines: Aggressive, Balanced, Fallback]
    end

    subgraph Client Deliverables
        Q & I --> R[ContractMind Interactive Dashboard]
        R --> S[Structured Obligations JSON]
        R --> T[RFC-5545 .ics Calendar]
        R --> U[Redlined Contract Markdown]
    end
```

---

## 4. Algorithmic & Mathematical Formulations

### 4.1 Safe DAG Handling via Graph Condensation (Gotcha #1 Fix)
In cyclic contracts, standard topological sorting and longest-path routines fail with `NetworkXUnfeasible`. PactArena implements Strongly Connected Component (SCC) condensation:

$$\mathcal{G}_{\text{cond}} = \text{Condense}(\mathcal{G}, \text{SCC}(\mathcal{G}))$$

$$\mathcal{P}_{\text{longest}} = \text{Expand}\Big(\text{DAG\_Longest\_Path}(\mathcal{G}_{\text{cond}})\Big)$$

This deterministically flags circular deadlock loops while identifying non-cyclic multi-hop risk cascades without runtime exceptions.

### 4.2 Deterministic Worst-Case Financial Exposure ($E_{\text{worst}}$)
Computes instantaneous cash-flow loss in $<1\text{ ms}$ for 60 FPS slider interactions:

$$E_{\text{worst}}(\Delta t, s) = \min\Big(L_{\text{cap}},\; W_{\text{unpaid}} \cdot (1 + s) + V \cdot r \cdot \max(0, \Delta t - t_{\text{grace}}) + P_{\text{sla}}\Big)$$

Where:
* $V$: Total contract value ($)
* $W_{\text{unpaid}}$: Work-in-progress value subject to withholding ($)
* $s$: Scope creep percentage ($0.0 \le s \le 0.5$)
* $r$: Daily late penalty rate
* $\Delta t$: Delay in calendar days
* $t_{\text{grace}}$: Contractual cure or grace period (days)
* $L_{\text{cap}}$: Total liability cap ($\infty$ if uncapped; capped at $1.0 \times V$ under PactArena balanced redlines)
* $P_{\text{sla}}$: SLA breach penalty assessed from velocity telemetry

### 4.3 Stochastic 500-Run Monte Carlo Simulation
Evaluates Value-at-Risk (VaR) across 500 randomized parameter shocks:
* Payment delay distribution: $\Delta t \sim \text{LogNormal}(\mu, \sigma)$
* Scope expansion shocks: $s \sim \text{Beta}(2.0, 5.0) \times 0.5$
* Computes percentiles: $P_{10}$, $P_{50}$ (Median), and $P_{95}$ (Worst-Case VaR), benchmarking Original Uncapped terms against PactArena Capped terms.

### 4.4 Pareto Client Acceptance Probability
Quantifies counterparty signing likelihood for each redline proposal:

$$\text{Acceptance Score} = 100 \times \Big(1 - w_1 \cdot D_{\text{CUAD}} - w_2 \cdot \text{OneSidedPenalty}\Big)$$

* **Option A (Aggressive):** Maximum vendor protection ($\sim 45\%-60\%$ acceptance)
* **Option B (Balanced Win-Win):** Bilateral compromise with cure periods ($\sim 88\%-92\%$ acceptance) [Recommended]
* **Option C (Safe Fallback):** Minimal friction edit ($\sim 93\%-98\%$ acceptance)

---

## 5. Model Context Protocol (MCP) Server Specification

PactArena operates an internal JSON-RPC Model Context Protocol (MCP) server providing verifiable symbolic audit tools to AI reasoning agents.

| MCP Tool Name | Input Parameters | Output Payload | Telemetry Target |
| :--- | :--- | :--- | :--- |
| `lookup_cuad_playbook_rules` | `clause_text`, `category`, `playbook_type` | Matched rule codes, risk weights, gold standard clauses | `mcp_execution_logs` |
| `check_engineering_sla_capacity` | `promised_resolution_hours`, `org_name` | Mean MTTR, P90 hours, Gaussian breach probability % | `sla_telemetry_profiles` |
| `analyze_clause_dependency_graph` | `contract_id` | React Flow topology, detected cycles, domino chains | `clause_graph_edges` |
| `simulate_financial_exposure_curve` | `contract_value`, `delay_days`, `scope_creep_pct` | $E_{\text{worst}}$, P10/P50/P95 VaR, histogram distributions | Numerical Engine |
| `generate_obligations_schedule` | `contract_id` | Structured JSON schedule, RFC-5545 iCalendar data | Exporter Service |

---

## 6. Relational Database Schema (PostgreSQL 18)

```
users
├── id (UUID / String, PK)
├── full_name (String)
├── email (String, Unique)
├── password_hash (String, Bcrypt)
├── role (Enum: USER, SUPER_ADMIN)
├── organization_type (Enum: FREELANCER, AGENCY, NRB_INVESTOR)
└── created_at (Timestamp)

playbook_rules (105 Canonical Rules across 41 CUAD v1 Categories)
├── id (UUID / String, PK)
├── rule_code (String, Unique, e.g., CUAD-TERM-001)
├── cuad_category (String, Indexed)
├── playbook_type (Enum: IT_EXPORTER, NRB_CROSS_BORDER, SAAS_VENDOR)
├── rule_title (String)
├── risk_weight (Integer, 1 to 10)
├── detection_pattern (Text)
├── gold_standard_clause (Text)
└── is_active (Boolean)

sla_telemetry_profiles
├── id (UUID / String, PK)
├── org_name (String)
├── avg_bug_fix_hours (Float)
├── p90_delivery_buffer_days (Float)
├── max_safe_penalty_pct (Float)
└── historical_on_time_rate (Float)

contracts
├── id (String, PK)
├── user_id (FK -> users.id)
├── title (String)
├── counterparty_name (String)
├── jurisdiction (String)
├── playbook_used (String)
├── raw_text (Text)
├── extracted_parameters_json (Text, V, r, t_grace, L_cap)
├── overall_risk_score (Float, 0-100)
├── status (String)
└── created_at (Timestamp)

contract_clauses
├── id (String, PK)
├── contract_id (FK -> contracts.id)
├── clause_number (String)
├── page_number (Integer)
├── cuad_category (String)
├── original_text (Text)
├── risk_level (Enum: CRITICAL, HIGH, MEDIUM, SAFE)
├── risk_score (Float)
├── agent_debate_json (Text)
├── redline_options_json (Text)
└── selected_redline (Enum: ORIGINAL, AGGRESSIVE, BALANCED, FALLBACK)

clause_graph_edges
├── id (String, PK)
├── contract_id (FK -> contracts.id)
├── source_clause_id (String)
├── target_clause_id (String)
├── relationship_type (Enum: TRIGGERS_PENALTY, BLOCKS_PAYMENT, OVERRIDES_CAP, CIRCULAR_DEADLOCK)
├── is_in_cycle (Boolean)
└── trap_explanation (Text)

contract_obligations
├── id (String, PK)
├── contract_id (FK -> contracts.id)
├── party (Enum: VENDOR, CLIENT)
├── obligation_title (String)
├── due_days_from_start (Integer)
├── recurring_cycle (String)
└── penalty_trigger (Text)

mcp_execution_logs
├── id (String, PK)
├── contract_id (String)
├── tool_name (String)
├── input_payload_json (Text)
├── output_payload_json (Text)
├── execution_time_ms (Float)
└── timestamp (Timestamp)
```

---

## 7. API Specification

| Method | Endpoint | Description | Auth Required |
| :--- | :--- | :--- | :---: |
| `GET` | `/api/health` | Service health status and database connectivity check | None |
| `POST` | `/api/auth/register` | User registration with password hashing | None |
| `POST` | `/api/auth/login` | JWT Bearer token generation | None |
| `GET` | `/api/auth/me` | Fetch active user identity and profile | Bearer Token |
| `POST` | `/api/auth/demo-switch` | 1-Click judge role toggle (`USER` $\leftrightarrow$ `SUPER_ADMIN`) | None |
| `GET` | `/api/contracts` | List all analyzed contracts | None |
| `GET` | `/api/contracts/{id}` | Full contract graph, clauses, parameters & debate state | None |
| `POST` | `/api/contracts/upload` | Ingestion pipeline for custom contract PDFs | None |
| `POST` | `/api/contracts/analyze-demo/{id}` | Instant 1-click judge loader for pre-seeded contracts | None |
| `PATCH` | `/api/contracts/{id}/clauses/{cid}/redline` | Apply redline option & recalculate contract risk score | None |
| `POST` | `/api/contracts/{id}/simulate` | Zero-latency financial calculation ($E_{\text{worst}}$ + Monte Carlo) | None |
| `GET` | `/api/contracts/{id}/export-json` | Download structured obligations & parameters JSON | None |
| `GET` | `/api/contracts/{id}/export-ics` | Download RFC-5545 iCalendar deliverable schedule | None |
| `GET` | `/api/contracts/{id}/export-markdown` | Download formatted Redlined Contract Document | None |
| `GET` | `/api/mcp/tools` | Return registered MCP schemas (2024-11-05 spec) | None |
| `POST` | `/api/mcp/execute` | Live execution testbed for MCP tools | None |
| `GET` | `/api/mcp/logs/{contract_id}` | Real-time audit trail of tool invocations | None |
| `GET` | `/api/playbooks/rules` | Search and filter 105 canonical legal rules | None |
| `PUT` | `/api/admin/rules/{id}` | Super Admin toggle for rule activation and risk weight | Super Admin |
| `GET` | `/api/admin/telemetry` | Governance metrics & engineering SLA profiles | Super Admin |

---

## 8. Ethical AI Safeguards & Legal Compliance

* **Operational Decision-Support Standard:** PactArena AI is badged and governed as a pre-signature risk simulation tool, not a replacement for a qualified attorney.
* **PII Anonymization Shield:** An automated regex masking pass redacts sensitive personal identifers before any external LLM inference:
  * Emails $\rightarrow$ `[REDACTED_EMAIL]`
  * IBAN & Bank Accounts $\rightarrow$ `[REDACTED_BANK_ACCOUNT]`
  * Phone Numbers $\rightarrow$ `[REDACTED_PHONE]`
  * Tax IDs & SSNs $\rightarrow$ `[REDACTED_TAX_ID]`
* **Human-in-the-Loop Override:** All extracted parameters ($V, r, t_{\text{grace}}, L_{\text{cap}}$) feature direct manual override fields in the UI, ensuring legal practitioners retain full control over analytical assumptions.

---

## 9. Local Installation & Development

### 9.1 Prerequisites
* Python 3.11+
* Node.js 20+
* PostgreSQL 15+ (local instance or cloud Supabase)

### 9.2 Backend Setup
```bash
cd backend
python -m venv venv

# Windows:
.\venv\Scripts\activate
# Linux/macOS:
source venv/bin/activate

pip install -r requirements.txt

# Configure environment:
cp .env.example .env
# Update DATABASE_URL with your PostgreSQL credentials

# Run database seeder (seeds 105 rules, SLA profiles, and 3 demo contracts):
python -m app.seed

# Start FastAPI development server:
uvicorn app.main:app --reload --port 8000
```

### 9.3 Frontend Setup
```bash
cd frontend
npm install --legacy-peer-deps

# Start Next.js development server:
npm run dev
```

Access the application in your browser at `http://localhost:3000`.

---

## 10. Production Deployment

### Database (Supabase Managed PostgreSQL)
1. Create a free project at [supabase.com](https://supabase.com).
2. Retrieve the PostgreSQL URI from `Project Settings -> Database -> Connection String (URI)`.
3. Set this connection string as `DATABASE_URL` in your backend environment.

### Backend (Render Web Service)
1. Deploy `backend/` as a Python Web Service on Render.
2. Build Command: `pip install -r requirements.txt`
3. Start Command: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
4. Set Environment Variables: `DATABASE_URL`, `JWT_SECRET`, `ENVIRONMENT=production`.

### Frontend (Vercel)
1. Import repository on [vercel.com](https://vercel.com).
2. Set Root Directory to `frontend`.
3. Set Environment Variable: `NEXT_PUBLIC_API_URL` pointing to your deployed backend URL.

---

## 11. License & Academic Attribution
Developed for the **JusticeSphere AI Hackathon 2026 (Challenge #46: ContractMind)** under the MIT License. Grounded in the open-source Contract Understanding Atticus Dataset (CUAD v1).
