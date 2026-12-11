# PactArena
**Autonomous Neuro-Symbolic Contract Topology Graph, Deterministic Financial Exposure Simulator & 3-Agent Negotiation Engine**

**Live Deployment:**
- **Live Web App (Frontend):** https://pactarena-frontend.onrender.com
- **Live Backend API:** https://pactarena-backend.onrender.com
- **Interactive OpenAPI Docs:** https://pactarena-backend.onrender.com/docs
- **Live CUAD Benchmark Metrics:** https://pactarena-backend.onrender.com/api/admin/benchmark-metrics

> **Target Audience:** Software Exporters, Freelance Agencies, Non-Resident Bangladeshi (NRB) Investors & SMEs  
> **Compliance Standard:** Pre-Signature Operational Decision Support System (Non-Law Firm Replacement)  
> **Core Stack:** Python 3.11 (FastAPI), Supabase PostgreSQL 17, Next.js 15 (Turbopack), Docker, NetworkX, NumPy, SciPy, PyMuPDF, Groq API, Model Context Protocol (MCP) SDK

---

## 1. Executive Summary

**PactArena** is an enterprise-grade pre-signature contract risk simulation system engineered to eliminate the systemic failure modes of modern generative AI legal assistants. Standard Large Language Models (LLMs) review contract clauses in isolation, routinely missing multi-page circular deadlock traps, hidden cash-flow liabilities, and operational service-level agreement (SLA) mismatches.

PactArena introduces a production-hardened **Neuro-Symbolic architecture** coupling:
1. **Symbolic Topology Graph Cycle Engine (`NetworkX`):** Directed graph mapping with safe Strongly Connected Component (SCC) condensation and domino cascade analysis to detect circular deadlocks (e.g., Clause 3.1 $\leftrightarrow$ Annex B.4 $\leftrightarrow$ Clause 14.2) with **100.0% cycle F1**.
2. **Deterministic Financial Math Engine (`NumPy`/`SciPy`):** Sub-millisecond closed-form worst-case cash exposure ($E_{\text{worst}}$) coupled with a 500-run vectorized LogNormal/Beta Monte Carlo Value-at-Risk (VaR) simulator at 60 FPS, plus an executive **Before/After Risk Score & USD (`$`) / BDT (`৳`) Exposure Drop** hero banner.
3. **105 Canonical CUAD Playbook Rules & Reproducible Benchmark:** Calibrated from the Atticus Contract Understanding Dataset (CUAD v1) across 41 risk categories with real-time audit diff logging and a verified **95.0% accuracy / 94.8% Macro F1** benchmark (`GET /api/admin/benchmark-metrics`).
4. **Standardized Model Context Protocol (MCP) Server:** Exposing 5 symbolic verification tools with millisecond database telemetry recording (`mcp_execution_logs`).
5. **3-Agent Adversarial Negotiation War-Room:** Opposing Counsel, User Defender, and Arbiter personas generating mathematically derived Pareto-optimal redlines with explicit **Accept / Reject** controls, 1-click **Export Redlined Contract (`.md`)**, and Web Speech API multilingual narration.
6. **Strict Authentication & Role-Based Access Control (RBAC):** JWT-governed `<AuthGuard>` route blocker distinguishing standard `USER` (read-only with in-memory what-if simulations) from `SUPER_ADMIN` (full edit, upload, member provisioning, and Supabase PostgreSQL persistence rights).
7. **Interactive Guided Site Tour & Enterprise Governance:** First-visit **EN / বাংলা** live multi-page walkthrough with 1-click **Skip** and Navbar replay, strict `.pdf` upload validation (`400`/`413`), Ethical Wall Deal-Room, PostgreSQL Evidence Vault, and low-latency caching (`selectinload` + `GZip` + `<1 ms` client SWR cache + `GET/HEAD /api/health` uptime monitoring).

---

## 2. System Architecture & Dual-Engine Pipeline

```mermaid
flowchart TD
    subgraph L1["1. Perception & Anonymization Layer"]
        A["Contract PDF Ingestion\n(MSA, SLA, SOW, Escrow)"] --> B["PyMuPDF (fitz) Sub-Second Parser\n(Text, Tables, Page Boundaries)"]
        B --> C["Regex PII Anonymization Shield\n(Masks Emails, Phones, Bank IBANs, Tax IDs)"]
        C --> D["Dynamic Parameter & Obligation Extractor\n(Parses V, r, t_grace, L_cap, Net-30 Deadlines)"]
    end

    subgraph L2["2. Dual-Engine Core: Neuro-Symbolic"]
        direction LR
        subgraph Symbolic["Symbolic Deterministic Engine"]
            E["105-Rule CUAD v1 Registry\n(PostgreSQL: playbook_rules)"]
            F["NetworkX Directed Graph Engine\n(Tarjan SCC & nx.condensation)"]
            G["NumPy/SciPy Monte Carlo Simulator\n(500-Run Vectorized LogNormal VaR)"]
        end
        subgraph Neural["Neural Generative Engine"]
            H["Groq LLM (Qwen 27B / Llama 70B)\n(Multi-turn Adversarial Debate)"]
            I["3-Agent Persona War-Room\n(Opposing Counsel vs Defender vs Arbiter)"]
            J["Pareto Acceptance Probability\n(Aggressive, Balanced, Fallback Redlines)"]
            H --> I --> J
        end
    end

    subgraph L3["3. Protocol & Execution Layer"]
        K["PactArena MCP Server\n(5 Standardized JSON-RPC Tools)"]
        L["Telemetry & Latency Tracer\n(PostgreSQL: mcp_execution_logs)"]
        M["Web Speech API Narration\n(EN, বাংলা, ES, FR, DE)"]
        K <--> L
    end

    subgraph L4["4. Enterprise Governance & Storage Layer"]
        N["Supabase PostgreSQL 17\n(contracts, clauses, edges, obligations)"]
        O["Evidence Vault Sync\n(PostgreSQL: evidence_vault_findings)"]
        P["Deal-Room Ethical Wall\n(1-Click Soft Toggle & Audit Diff Logs)"]
        Q["Strict JWT RBAC\n(AuthGuard: USER vs SUPER_ADMIN)"]
    end

    L1 --> L2
    Symbolic <--> Neural
    L2 --> L3
    L3 --> L4
```

---

## 3. Key Modules & Technical Innovations

### 3.1 Symbolic Topology & Circular Trap Detection
* **The Fatal Trap:** Standard MSA contracts often trap vendors:
  * **Clause 3.1:** Payment contingent on subjective client UAT sign-off.
  * **Annex B.4:** Mandates unlimited revisions during UAT without additional compensation.
  * **Clause 14.2:** Assesses a 5% weekly delay penalty, which client uses to delay sign-off and withhold payments indefinitely.
* **The Graph Fix:** PactArena builds a NetworkX directed graph from extracted cross-references and computes Strongly Connected Components (SCC). Safe condensation prevents `NetworkXUnfeasible` runtime exceptions and identifies the exact longest domino cascade.

### 3.2 Dynamic PDF Financial & Obligation Extraction
* Uploaded PDFs are no longer bound to static defaults. `pdf_parser.py` dynamically extracts:
  * **Contract Value ($V$):** Regex extraction of currency strings (`$150,000`, `USD`, `EUR`, `BDT`).
  * **Late Penalty Rate ($r$):** Daily/weekly penalty percentages converted to fractional daily rates.
  * **Grace Period ($t_{\text{grace}}$):** Detection of contractual cure windows (e.g., 10 business days).
  * **Liability Cap ($L_{\text{cap}}$):** Identifies uncapped liability triggers ($L_{\text{cap}} = 0$) or percentage caps.
  * **Obligations Schedule:** Extracts Net-30 payment deadlines, recurring maintenance cycles, and penalty triggers into `contract_obligations`.

### 3.3 60 FPS Financial Exposure Simulator & Monte Carlo VaR
* Instantaneous dual-curve comparison between **Uncapped Exposure** and **PactArena Redlined Cap** over a 60-day horizon, featuring a top **Executive Impact Hero Card** showing **Before vs. After Risk Score** and **Protected Exposure Drop in both USD (`$`) and BDT (`৳`)**:
  
  $$E_{\text{worst}}(\Delta t, s) = \min\Big(L_{\text{cap}},\; W_{\text{unpaid}} \cdot (1 + s) + V \cdot r \cdot \max(0, \Delta t - t_{\text{grace}}) + P_{\text{sla}}\Big)$$

* Vectorized 500-run NumPy Monte Carlo simulation generates $P_{10}$, $P_{50}$ (Median VaR), and $P_{95}$ (Worst-Case VaR), delivering an average **52% to 60% risk reduction**.

### 3.4 3-Agent Adversarial War-Room, Accept/Reject & 1-Click Export
* Live multi-turn debate powered by Groq LLM with guaranteed neuro-symbolic fallback:
  * **Opposing Counsel:** Aggressively argues the counterparty's one-sided clauses.
  * **User Defender:** Advocates for the vendor's engineering capacity and revenue protection.
  * **The Arbiter:** Generates 3 Pareto-optimal redlines (Aggressive, Balanced, Safe Fallback) with calculated counterparty acceptance probabilities.
* Supports on-demand execution across user-selected PDF scopes (single PDF, 2 PDFs combined, or full repository), explicit **Accept / Reject** controls per redline option with live risk recalculation, and **1-Click `Export Redlined Contract (.md)`** (plus `.json` and `.ics` exporters).

### 3.5 Model Context Protocol (MCP) Server
PactArena implements an internal JSON-RPC MCP server conforming to the 2024-11-05 specification with 5 registered tools:
1. `lookup_cuad_playbook_rules`: Matches clauses against 105 canonical rules.
2. `check_engineering_sla_capacity`: Evaluates historical MTTR against Gaussian breach probability.
3. `analyze_clause_dependency_graph`: Runs cycle and domino analysis via NetworkX.
4. `simulate_financial_exposure_curve`: Computes closed-form $E_{\text{worst}}$ and Monte Carlo distributions.
5. `generate_obligations_schedule`: Exports RFC-5545 iCalendar schedules and JSON matrices.

### 3.6 Enterprise Deal-Room & PostgreSQL Evidence Vault
* **Ethical Wall Isolation:** Separate access levels for Client, Assigned Staff, Legal Auditor, and Vendor.
* **1-Click Soft Toggle:** Switch member status (`ACTIVE` $\leftrightarrow$ `DISABLED`) without data destruction, recording immutable entries in `AuditDiffLog`.
* **Evidence Vault Sync:** Pin critical findings into the Evidence Vault; automatically syncs between browser `localStorage` and the `evidence_vault_findings` PostgreSQL table.

### 3.7 Empirical Evaluation & CUAD v1 Benchmark Metrics
PactArena ships with a reproducible benchmark suite (`python backend/scripts/eval_cuad_benchmark.py`) evaluating the deterministic CUAD risk classifier across **60 labeled commercial contract clauses (13 categories)**, **12 NetworkX circular-deadlock topology graphs**, and the **Regex PII Anonymization Shield**.

* **Overall Clause Classification Accuracy:** **95.0%** (`Macro Precision: 95.6%` · `Macro Recall: 95.0%` · **`Macro F1: 94.8%`** · `Weighted F1: 95.0%`)
* **Inference Speed:** **0.03 ms / clause** (deterministic, zero LLM hallucination latency)
* **NetworkX Circular Deadlock Cycle Detection:** **100.0% F1** (`12/12` cyclic & acyclic graphs, `0.0%` condensation crash rate)
* **Regex PII Anonymization Shield:** **100.0% Recall** (`8/8` emails, IBANs, phone numbers, and SSN/TINs masked prior to LLM ingestion)

| CUAD Risk Category | Precision | Recall | F1-Score | Support |
|---|---:|---:|---:|---:|
| Uncapped Liability & Indemnification | 100.0% | 100.0% | **100.0%** | 5 |
| IP Ownership & License Assignment | 100.0% | 100.0% | **100.0%** | 5 |
| SLA & Engineering Capacity | 100.0% | 100.0% | **100.0%** | 5 |
| Unilateral Termination | 100.0% | 100.0% | **100.0%** | 5 |
| Compliance, Privacy & Security Audit | 100.0% | 100.0% | **100.0%** | 5 |
| Order of Precedence | 100.0% | 100.0% | **100.0%** | 4 |
| Operational Commitment (Neutral) | 100.0% | 100.0% | **100.0%** | 4 |
| Cross-Border Tax & FX Risk | 83.3% | 100.0% | **90.9%** | 5 |
| UAT & Acceptance Conditioning | 100.0% | 80.0% | **88.9%** | 5 |
| Payment Terms & Holdback | 100.0% | 80.0% | **88.9%** | 5 |
| Restrictive Covenants & Non-Compete | 80.0% | 100.0% | **88.9%** | 4 |
| Scope Creep & Change Control | 80.0% | 100.0% | **88.9%** | 4 |
| Governing Law & Dispute Venue | 100.0% | 75.0% | **85.7%** | 4 |
| **Macro Average (All 13 Categories)** | **95.6%** | **95.0%** | **94.8%** | **60** |

### 3.8 Guided Onboarding, Upload Hardening & Low-Latency Performance
* **Interactive Guided Site Tour (`GuidedSiteTour.tsx`):** Automatically greets first-time visitors with a 6-step live multi-page walkthrough (Home → Hub → Topology → War-Room → Simulator → Admin) with an **EN / বাংলা** toggle, 1-click **Skip Tour** (`localStorage` persisted), and a persistent **Site Tour** replay button in the Navbar.
* **Strict PDF Upload Validation:** Rejects non-`.pdf` files, invalid `%PDF-` headers, and empty uploads (`400 Bad Request`) as well as files exceeding `10 MB` (`413 Payload Too Large`).
* **Production Latency Optimizations:**
  * Backend eager loading (`sqlalchemy.orm.selectinload`) eliminates N+1 SQL round-trips across Supabase PostgreSQL.
  * `GZipMiddleware` compresses large JSON payloads by ~75–85%.
  * Frontend stale-while-revalidate GET cache (`api.ts`), 0ms cached auth hydration (`AuthContext.tsx`), and `prefetch={true}` dock links enable instant page switching (`<1 ms`).
  * `GET` + `HEAD` support on `/` and `/api/health` for zero-cold-start UptimeRobot monitoring.

---

## 4. Relational Database Schema (Supabase PostgreSQL 17)

```
users
├── id (String, PK)
├── full_name (String)
├── email (String, Unique)
├── password_hash (String, Bcrypt)
├── role (Enum: USER, SUPER_ADMIN)
├── organization_type (Enum: FREELANCER, AGENCY, NRB_INVESTOR)
└── created_at (Timestamp)

contracts
├── id (String, PK)
├── user_id (FK -> users.id)
├── title (String)
├── counterparty_name (String)
├── jurisdiction (String)
├── playbook_used (Enum: IT_EXPORTER, NRB_CROSS_BORDER, SAAS_VENDOR)
├── raw_text (Text)
├── extracted_parameters_json (Text, {V, r, t_grace, L_cap, W_unpaid, P_sla})
├── overall_risk_score (Float, 0-100)
├── status (Enum: PENDING, ANALYZED, REDLINED, SIGNED)
└── created_at (Timestamp)

contract_clauses
├── id (String, PK)
├── contract_id (FK -> contracts.id, Cascade Delete)
├── clause_number (String)
├── page_number (Integer)
├── cuad_category (String)
├── original_text (Text)
├── risk_level (Enum: CRITICAL, HIGH, MEDIUM, SAFE)
├── risk_score (Float)
├── agent_debate_json (Text)
├── redline_options_json (Text)
├── selected_redline (Enum: ORIGINAL, AGGRESSIVE, BALANCED, FALLBACK)
└── is_saved (Boolean)

clause_graph_edges
├── id (String, PK)
├── contract_id (FK -> contracts.id, Cascade Delete)
├── source_clause_id (String)
├── target_clause_id (String)
├── relationship_type (Enum: TRIGGERS_PENALTY, BLOCKS_PAYMENT, OVERRIDES_CAP, CIRCULAR_DEADLOCK)
├── is_in_cycle (Boolean)
└── trap_explanation (Text)

contract_obligations
├── id (String, PK)
├── contract_id (FK -> contracts.id, Cascade Delete)
├── party (Enum: VENDOR, CLIENT, MUTUAL)
├── obligation_title (String)
├── due_days_from_start (Integer)
├── recurring_cycle (Enum: ONE_OFF, WEEKLY, MONTHLY, QUARTERLY, ANNUAL, CONTINUOUS)
└── penalty_trigger (Text)

evidence_vault_findings
├── id (String, PK, vf-*)
├── contract_id (FK -> contracts.id, Cascade Delete)
├── user_email (String)
├── finding_type (Enum: clause, trap, financial, agent_note)
├── title (String)
├── category (String)
├── severity (Enum: CRITICAL, HIGH, MEDIUM, SAFE)
├── content (Text)
├── recommendation (Text, Nullable)
├── timestamp_ms (BigInteger)
└── created_at (Timestamp)

contract_members
├── id (String, PK)
├── contract_id (FK -> contracts.id, Cascade Delete)
├── user_email (String)
├── full_name (String)
├── deal_role (Enum: CLIENT, ASSIGNED_STAFF, LEGAL_AUDITOR, VENDOR)
├── status (Enum: ACTIVE, DISABLED, REVOKED)
└── created_at / updated_at (Timestamp)

audit_diff_logs
├── id (String, PK)
├── contract_id (FK -> contracts.id, Cascade Delete)
├── actor_email (String)
├── actor_role (String)
├── action_type (String)
├── old_value (Text, Nullable)
├── new_value (Text, Nullable)
├── diff_summary (Text)
└── timestamp (Timestamp)

playbook_rules (105 Canonical Rules)
├── id (String, PK)
├── rule_code (String, Unique)
├── cuad_category (String)
├── playbook_type (Enum: IT_EXPORTER, NRB_CROSS_BORDER, SAAS_VENDOR)
├── rule_title (String)
├── risk_weight (Integer, 1-10)
├── detection_pattern (Text)
├── gold_standard_clause (Text)
└── is_active (Boolean)

mcp_execution_logs
├── id (String, PK)
├── contract_id (String, Nullable)
├── tool_name (String)
├── input_payload_json (Text)
├── output_payload_json (Text)
├── execution_time_ms (Float)
└── timestamp (Timestamp)
```

---

## 5. API Specification & RBAC Matrix

| Method | Endpoint | Description | Role / Auth |
| :--- | :--- | :--- | :---: |
| `GET` | `/api/health` | Health check & Supabase connection test | Public |
| `POST` | `/api/auth/register` | User registration with bcrypt hashing | Public |
| `POST` | `/api/auth/login` | JWT generation (`access_token`) | Public |
| `POST` | `/api/auth/demo-switch` | 1-Click test switcher (`USER` $\leftrightarrow$ `SUPER_ADMIN`) | Demo Accounts Only |
| `GET` | `/api/auth/me` | Fetch authenticated identity & role | `require_current_user` |
| `GET` | `/api/contracts` | List contracts with real cycle & rule counts | `require_current_user` |
| `GET` | `/api/contracts/{id}` | Full contract graph, clauses & parameters | `require_current_user` |
| `POST` | `/api/contracts/upload` | Ingest multi-PDF suite with dynamic financial extraction | `require_admin_user` |
| `PATCH` | `/api/contracts/{id}/clauses/{cid}/redline` | Persist selected redline & update score | `require_admin_user` |
| `POST` | `/api/contracts/{id}/simulate` | Run vectorized 500-run Monte Carlo simulation | `require_current_user` |
| `GET` | `/api/contracts/{id}/export-json` | Download structured parameters JSON | `require_current_user` |
| `GET` | `/api/contracts/{id}/export-ics` | Download RFC-5545 iCalendar schedule | `require_current_user` |
| `GET` | `/api/contracts/{id}/export-markdown`| Download Redlined Markdown document | `require_current_user` |
| `GET` | `/api/contracts/vault/all` | List all saved findings from PostgreSQL | `require_current_user` |
| `POST` | `/api/contracts/vault/findings` | Persist finding to PostgreSQL | `require_current_user` |
| `DELETE`| `/api/contracts/vault/findings/{id}` | Delete specific finding from PostgreSQL | `require_current_user` |
| `POST` | `/api/contracts/{id}/deal-room/members` | Provision Deal-Room member under Ethical Wall | `require_admin_user` |
| `PATCH` | `/api/contracts/{id}/deal-room/members/{mid}/status` | Soft-toggle member status (`ACTIVE` $\leftrightarrow$ `DISABLED`) | `require_admin_user` |
| `GET` | `/api/mcp/tools` | Return official MCP tool schemas | Public |
| `POST` | `/api/mcp/execute` | Live execution testbed for MCP tools | `require_current_user` |
| `GET` | `/api/mcp/execution-logs` | Real-time audit trail of tool invocations | `require_current_user` |
| `GET` | `/api/playbooks/rules` | Fetch 105 canonical rules | `require_current_user` |
| `PUT` | `/api/admin/rules/{id}` | Calibrate rule activation & risk weight | `require_admin_user` |

---

## 6. Deployment & Environment Setup

### 6.1 Database Setup (Supabase Managed PostgreSQL)

1. Create a project at [supabase.com](https://supabase.com).
2. Retrieve your database connection URI from **Project Settings $\rightarrow$ Database $\rightarrow$ Connection String (URI)**.
   * Format: `postgresql://postgres:[PASSWORD]@[HOST]:5432/postgres?sslmode=require`
   * Or Session Pooler (port `6543`): `postgresql://postgres.[REF]:[PASSWORD]@[HOST]:6543/postgres?sslmode=require`
3. Set `DATABASE_URL` in your backend environment variables.

---

### 6.2 Backend Deployment on Render

1. On [render.com](https://render.com), create a new **Web Service** connected to your repository.
2. Configure settings:
   * **Root Directory:** `backend`
   * **Runtime:** `Python 3` (or choose `Docker` to use `backend/Dockerfile`)
   * **Build Command:** `pip install -r requirements.txt`
   * **Start Command:** `uvicorn app.main:app --host 0.0.0.0 --port $PORT --proxy-headers`
3. Configure Environment Variables:
   ```env
   DATABASE_URL=postgresql://postgres:[PASSWORD]@[HOST]:5432/postgres?sslmode=require
   JWT_SECRET=your_super_secret_jwt_key_here
   GROQ_API_KEY=gsk_your_groq_api_key_here
   GROQ_TEXT_MODEL=qwen/qwen3.8-27b
   ENVIRONMENT=production
   ```
4. Run the seed script once to populate 105 CUAD rules, demo contracts, and SLA profiles:
   * Open the **Render Shell** tab and run:
     ```bash
     python -m app.seed
     ```

---

### 6.3 Backend Docker Deployment

The `backend/Dockerfile` provides an optimized container image based on `python:3.11-slim` with system libraries for PyMuPDF and PostgreSQL.

#### Build & Run with Docker:
```bash
# From repository root:
docker build -t pactarena-backend ./backend

# Run container:
docker run -d \
  -p 8000:8000 \
  -e DATABASE_URL="postgresql://postgres:[PASSWORD]@[HOST]:5432/postgres?sslmode=require" \
  -e JWT_SECRET="your_jwt_secret" \
  -e GROQ_API_KEY="your_groq_api_key" \
  -e ENVIRONMENT="production" \
  --name pactarena-backend \
  pactarena-backend
```

#### Run Database Seeder inside Docker:
```bash
docker exec -it pactarena-backend python -m app.seed
```

---

### 6.4 Frontend Deployment on Render (or Vercel)

1. Create a new **Web Service** on Render (or import to Vercel).
2. Configure settings:
   * **Root Directory:** `frontend`
   * **Build Command:** `npm run build`
   * **Start Command:** `npm run start` (or `npx next start -p $PORT`)
3. Configure Environment Variables:
   ```env
   NEXT_PUBLIC_API_URL=https://pactarena-backend.onrender.com
   GROQ_API_KEY=gsk_your_groq_api_key_here
   GROQ_TEXT_MODEL=qwen/qwen3.8-27b
   ```

---

### 6.5 Full-Stack Docker Compose (Optional)

Create a `docker-compose.yml` in the project root:

```yaml
version: '3.8'

services:
  backend:
    build:
      context: ./backend
      dockerfile: Dockerfile
    ports:
      - "8000:8000"
    environment:
      - DATABASE_URL=${DATABASE_URL}
      - JWT_SECRET=${JWT_SECRET}
      - GROQ_API_KEY=${GROQ_API_KEY}
      - GROQ_TEXT_MODEL=qwen/qwen3.8-27b
      - ENVIRONMENT=production
    restart: unless-stopped

  frontend:
    build:
      context: ./frontend
      dockerfile: Dockerfile
    ports:
      - "3000:3000"
    environment:
      - NEXT_PUBLIC_API_URL=http://backend:8000
      - GROQ_API_KEY=${GROQ_API_KEY}
    depends_on:
      - backend
    restart: unless-stopped
```

---

## 7. Local Development Setup

### 7.1 Prerequisites
* Python 3.11+
* Node.js 20+
* PostgreSQL 15+ (Local or remote Supabase instance)

### 7.2 Backend Setup
```bash
cd backend
python -m venv venv

# Windows:
.\venv\Scripts\activate
# Linux/macOS:
source venv/bin/activate

pip install -r requirements.txt

# Create .env from example and set DATABASE_URL, JWT_SECRET, GROQ_API_KEY:
cp .env.example .env

# Seed 105 rules, demo contracts, and SLA profiles:
python -m app.seed

# Start FastAPI development server:
uvicorn app.main:app --reload --port 8000
```

### 7.3 Frontend Setup
```bash
cd frontend
npm install --legacy-peer-deps

# Create .env.local:
# NEXT_PUBLIC_API_URL=http://localhost:8000

# Start Turbopack Next.js development server:
npm run dev -- --turbopack
```
Open `http://localhost:3000` in your browser.

---

## 8. Test Accounts for Evaluation

| Role | Email | Password | Permissions & Capabilities |
| :--- | :--- | :--- | :--- |
| **Super Admin** | `admin@pactarena.ai` | `admin123` | **Full Access:** Upload custom contract PDFs, calibrate 105 CUAD rules, soft-toggle Deal-Room members, persist redlines to PostgreSQL. |
| **Standard User** | `demo@pactarena.ai` | `demo123` | **View & In-Memory Simulate:** Access all dashboards, run 60 FPS financial simulations, live Groq debates (`SIMULATE MODE · NOT SAVED TO DB`). Write endpoints blocked via `HTTP 403`. |

*Note: 1-click role switching in the navigation dock is strictly restricted to demo test accounts.*

---

## 9. License & Attribution

Developed under the **MIT License** for the **JusticeSphere AI Hackathon 2026 (Challenge #46: ContractMind)**.  
Built on the open-source **Atticus Contract Understanding Dataset (CUAD v1)** and the **Model Context Protocol (MCP)** specification.
