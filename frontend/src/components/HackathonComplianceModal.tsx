'use client';

import React, { useState } from 'react';
import { X, Sparkles, Database, Wrench, FileText, Calculator, ShieldCheck, CheckCircle2, Copy } from 'lucide-react';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function HackathonComplianceModal({ isOpen, onClose }: ModalProps) {
  const [activeTab, setActiveTab] = useState<'basics' | 'provenance' | 'tooling' | 'prompts_roi'>('basics');
  const [copied, setCopied] = useState(false);

  // ROI Calculator State
  const [contractsPerMonth, setContractsPerMonth] = useState(8);
  const [lawyerHourlyRate, setLawyerHourlyRate] = useState(250);
  const [auditHoursPerContract, setAuditHoursPerContract] = useState(4.5);

  if (!isOpen) return null;

  // Monthly Legal Cost without PactArena = Contracts * Hours * Rate
  const traditionalCost = contractsPerMonth * auditHoursPerContract * lawyerHourlyRate;
  // PactArena SaaS Tier = $49/mo
  const pactArenaCost = 49;
  const monthlySavings = Math.max(0, traditionalCost - pactArenaCost);
  const annualSavings = monthlySavings * 12;

  const handleCopyPrompt = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-md font-sans">
      <div className="w-full max-w-4xl bg-white dark:bg-[#141418] border border-zinc-300 dark:border-zinc-700/60 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh] transition-colors">
        {/* Modal Header */}
        <div className="px-6 py-4 bg-zinc-50 dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-zinc-900 text-white dark:bg-zinc-100 dark:text-black flex items-center justify-center font-bold shadow-sm">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-zinc-950 dark:text-zinc-100 flex items-center gap-2">
                International Builders Congress 2026 -- Official Submission Dossier
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-zinc-200 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-300 font-bold border border-zinc-300 dark:border-zinc-700">
                  8/8 Sections Verified
                </span>
              </h2>
              <p className="text-xs text-zinc-600 dark:text-zinc-400 font-medium">Challenge #46: JusticeSphere - ContractMind</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-zinc-500 hover:text-black dark:text-zinc-400 dark:hover:text-white hover:bg-zinc-200 dark:hover:bg-zinc-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-zinc-200 dark:border-zinc-800 bg-zinc-100/60 dark:bg-zinc-950/60 px-6 pt-2 gap-2 text-xs font-semibold overflow-x-auto">
          <button
            onClick={() => setActiveTab('basics')}
            className={`pb-2.5 px-3 border-b-2 flex items-center gap-1.5 transition-colors whitespace-nowrap ${
              activeTab === 'basics'
                ? 'border-black dark:border-white text-zinc-950 dark:text-white font-bold'
                : 'border-transparent text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200'
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            <span>Tab 1: Basics, Problem &amp; Architecture (Sec #1–#4)</span>
          </button>
          <button
            onClick={() => setActiveTab('provenance')}
            className={`pb-2.5 px-3 border-b-2 flex items-center gap-1.5 transition-colors whitespace-nowrap ${
              activeTab === 'provenance'
                ? 'border-black dark:border-white text-zinc-950 dark:text-white font-bold'
                : 'border-transparent text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200'
            }`}
          >
            <Database className="w-4 h-4" />
            <span>Tab 2: Data &amp; AI Provenance (Sec #5)</span>
          </button>
          <button
            onClick={() => setActiveTab('tooling')}
            className={`pb-2.5 px-3 border-b-2 flex items-center gap-1.5 transition-colors whitespace-nowrap ${
              activeTab === 'tooling'
                ? 'border-black dark:border-white text-zinc-950 dark:text-white font-bold'
                : 'border-transparent text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200'
            }`}
          >
            <Wrench className="w-4 h-4" />
            <span>Tab 3: Tooling, IDE &amp; MCP Disclosure (Sec #6–#7)</span>
          </button>
          <button
            onClick={() => setActiveTab('prompts_roi')}
            className={`pb-2.5 px-3 border-b-2 flex items-center gap-1.5 transition-colors whitespace-nowrap ${
              activeTab === 'prompts_roi'
                ? 'border-black dark:border-white text-zinc-950 dark:text-white font-bold'
                : 'border-transparent text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200'
            }`}
          >
            <Calculator className="w-4 h-4" />
            <span>Tab 4: Prompt Library &amp; ROI Calculator (Sec #8)</span>
          </button>
        </div>

        {/* Tab Content */}
        <div className="p-6 overflow-y-auto space-y-4 text-xs text-zinc-700 dark:text-zinc-300 flex-1 leading-relaxed">
          {activeTab === 'basics' && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-900/60 border border-zinc-200 dark:border-zinc-800">
                <h3 className="font-bold text-zinc-950 dark:text-zinc-100 text-sm mb-1">Section #1 &amp; #2: Basics &amp; The Core Commercial Problem</h3>
                <p className="text-zinc-700 dark:text-zinc-300 mb-2">
                  Standard LLM contract assistants analyze single clauses in isolation and miss multi-page domino traps. Software exporters, SMEs, and Non-Resident Bangladeshi (NRB) cross-border investors routinely get bankrupt by cross-clause deadlock traps (e.g., Clause 3.1 conditioning payment on UAT, Annex B permitting endless revisions, and Clause 14.2 assessing 5% weekly delay liquidated damages).
                </p>
                <div className="grid grid-cols-2 gap-3 text-[11px] font-mono mt-3">
                  <div className="p-2.5 rounded bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-sm">
                    <span className="text-rose-600 dark:text-rose-400 font-bold block mb-1">[FAIL] The Status Quo</span>
                    Latin jargon, $250/hr lawyer turnaround of 5-7 business days, operational SLA blindness.
                  </div>
                  <div className="p-2.5 rounded bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-sm">
                    <span className="text-zinc-950 dark:text-zinc-100 font-bold block mb-1">[PASS] PactArena Solution</span>
                    Neuro-Symbolic Graph cycle detection, &lt;1ms financial simulation, and 3-agent Pareto negotiation.
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-900/60 border border-zinc-200 dark:border-zinc-800">
                <h3 className="font-bold text-zinc-950 dark:text-zinc-100 text-sm mb-1">Section #3 &amp; #4: Solution Architecture &amp; Demo Deliverables</h3>
                <ul className="list-disc list-inside space-y-1.5 text-zinc-700 dark:text-zinc-300">
                  <li><strong>Fast Local Ingestion:</strong> PyMuPDF extracts text &amp; nested milestone tables with automated PII masking.</li>
                  <li><strong>105-Rule CUAD v1 Registry:</strong> Mapped to 41 Atticus legal categories across 3 commercial playbooks.</li>
                  <li><strong>NetworkX Safe DAG Condensation:</strong> Exposes multi-page cycles without throwing NetworkXUnfeasible exceptions.</li>
                  <li><strong>Zero-Latency Financial Engine:</strong> Deterministic E_worst formula (60 FPS) + 500-Run Monte Carlo VaR analysis.</li>
                  <li><strong>3-Agent Adversarial War-Room:</strong> Opposing Counsel vs User Defender vs Arbiter outputting 3 Pareto options.</li>
                  <li><strong>ContractMind Deliverables:</strong> Downloadable Structured JSON, RFC-5545 .ics Calendar, and Redlined Markdown.</li>
                </ul>
              </div>
            </div>
          )}

          {activeTab === 'provenance' && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-900/60 border border-zinc-200 dark:border-zinc-800">
                <h3 className="font-bold text-zinc-950 dark:text-zinc-100 text-sm mb-1">Section #5: Data &amp; AI Provenance</h3>
                <p className="text-zinc-700 dark:text-zinc-300 mb-2">
                  PactArena grounds all reasoning in formal dataset categories and deterministic math to completely eliminate LLM hallucination in financial exposure calculations.
                </p>
                <div className="space-y-2 mt-3 text-zinc-700 dark:text-zinc-300">
                  <div className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-zinc-900 dark:text-zinc-100 shrink-0 mt-0.5" />
                    <div>
                      <strong>Atticus Project CUAD v1 Dataset:</strong> 41 canonical contract categories distilled into 105 actionable rules stored in local PostgreSQL.
                    </div>
                  </div>
                  <div className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-zinc-900 dark:text-zinc-100 shrink-0 mt-0.5" />
                    <div>
                      <strong>Ethical PII Anonymization Shield:</strong> Automated regex pipelines mask emails, phone numbers, and bank account numbers before any external inference.
                    </div>
                  </div>
                  <div className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-zinc-900 dark:text-zinc-100 shrink-0 mt-0.5" />
                    <div>
                      <strong>Human-in-the-Loop Override:</strong> Users retain complete control to override extracted parameters ($V, r, t_grace, L_cap$) directly from the UI.
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'tooling' && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-900/60 border border-zinc-200 dark:border-zinc-800">
                <h3 className="font-bold text-zinc-950 dark:text-zinc-100 text-sm mb-1">Section #6: Tooling &amp; IDE Disclosure</h3>
                <p className="text-zinc-700 dark:text-zinc-300 mb-2">
                  Full stack developed natively on Windows with modern open-source foundations:
                </p>
                <div className="grid grid-cols-2 gap-2 text-zinc-700 dark:text-zinc-400 text-[11px] font-mono">
                  <div className="p-2 rounded bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-sm">Backend: Python 3.11, FastAPI, SQLAlchemy</div>
                  <div className="p-2 rounded bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-sm">Database: Local PostgreSQL 18 (pactarena_db)</div>
                  <div className="p-2 rounded bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-sm">Symbolic Graph: NetworkX 3.6.1</div>
                  <div className="p-2 rounded bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-sm">Math Simulator: NumPy 2.4.6, SciPy 1.17.1</div>
                  <div className="p-2 rounded bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-sm">Frontend: Next.js 15, TypeScript, Tailwind</div>
                  <div className="p-2 rounded bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-sm">Visualization: @xyflow/react, Recharts, Three.js</div>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-900/60 border border-zinc-200 dark:border-zinc-800">
                <h3 className="font-bold text-zinc-950 dark:text-zinc-100 text-sm mb-1">Section #7: Model Context Protocol (MCP) Usage Disclosure</h3>
                <p className="text-zinc-700 dark:text-zinc-300 mb-2">
                  PactArena implements a formal JSON-RPC MCP Server exposing 5 symbolic verification tools with millisecond execution audit logging:
                </p>
                <ol className="list-decimal list-inside space-y-1 text-zinc-700 dark:text-zinc-300">
                  <li><code>lookup_cuad_playbook_rules</code> — Matches clauses against 105 canonical PostgreSQL rules.</li>
                  <li><code>check_engineering_sla_capacity</code> — Verifies promised MTTR against team historical P90 resolution times.</li>
                  <li><code>analyze_clause_dependency_graph</code> — Executes NetworkX condensation cycle detector.</li>
                  <li><code>simulate_financial_exposure_curve</code> — Computes 500-run Monte Carlo Value-at-Risk.</li>
                  <li><code>generate_obligations_schedule</code> — Converts deadlines into structured JSON &amp; RFC-5545 .ics calendar.</li>
                </ol>
              </div>
            </div>
          )}

          {activeTab === 'prompts_roi' && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-900/60 border border-zinc-200 dark:border-zinc-800">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="font-bold text-zinc-950 dark:text-zinc-100 text-sm">Section #8: Master 3-Agent War-Room Prompt</h3>
                  <button
                    onClick={() => handleCopyPrompt(`You are the PactArena 3-Agent Contract Negotiation War-Room. Analyze this clause and generate a structured debate followed by 3 Pareto-optimal redlines (Aggressive, Balanced Win-Win, Safe Fallback) with Acceptance Probability.`)}
                    className="flex items-center gap-1 px-2.5 py-1 text-[11px] rounded bg-black hover:bg-zinc-800 dark:bg-white dark:hover:bg-zinc-200 text-white dark:text-black font-semibold transition-colors shadow-sm"
                  >
                    <Copy className="w-3 h-3" />
                    <span>{copied ? 'Copied!' : 'Copy Prompt'}</span>
                  </button>
                </div>
                <pre className="p-2.5 rounded bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-[10px] text-zinc-900 dark:text-zinc-200 font-mono overflow-x-auto whitespace-pre-wrap">
{`You are the PactArena 3-Agent Negotiation War-Room.
Personas:
1. Agent 1 (Opposing Counsel): Explain counterparty commercial justification.
2. Agent 2 (User Defender): Cite violated CUAD rule, Graph Cycle ID, and MCP SLA breach probability.
3. Agent 3 (Arbiter): Synthesize 3 Pareto-optimal redlines with Client Acceptance Probability.`}
                </pre>
              </div>

              {/* Interactive B2B SaaS & NRB ROI Calculator */}
              <div className="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-900/60 border border-zinc-200 dark:border-zinc-800">
                <div className="flex items-center gap-2 mb-3">
                  <Calculator className="w-4 h-4 text-zinc-900 dark:text-zinc-100" />
                  <h3 className="font-bold text-zinc-950 dark:text-zinc-100 text-sm">Interactive B2B SaaS &amp; NRB Exporter ROI Calculator</h3>
                </div>
                <div className="grid grid-cols-3 gap-3 mb-4">
                  <div>
                    <label className="text-[11px] text-zinc-600 dark:text-zinc-400 block mb-1 font-semibold">Contracts Audited / Mo</label>
                    <input
                      type="number"
                      value={contractsPerMonth}
                      onChange={(e) => setContractsPerMonth(Math.max(1, parseInt(e.target.value) || 1))}
                      className="w-full bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded px-2.5 py-1 text-zinc-950 dark:text-zinc-100 font-mono font-bold"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-zinc-600 dark:text-zinc-400 block mb-1 font-semibold">Lawyer Hourly Rate ($)</label>
                    <input
                      type="number"
                      value={lawyerHourlyRate}
                      onChange={(e) => setLawyerHourlyRate(Math.max(50, parseInt(e.target.value) || 50))}
                      className="w-full bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded px-2.5 py-1 text-zinc-950 dark:text-zinc-100 font-mono font-bold"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-zinc-600 dark:text-zinc-400 block mb-1 font-semibold">Hours / Contract Audit</label>
                    <input
                      type="number"
                      step="0.5"
                      value={auditHoursPerContract}
                      onChange={(e) => setAuditHoursPerContract(Math.max(0.5, parseFloat(e.target.value) || 0.5))}
                      className="w-full bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded px-2.5 py-1 text-zinc-950 dark:text-zinc-100 font-mono font-bold"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3 p-3 rounded-lg bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-center font-mono shadow-sm">
                  <div>
                    <span className="text-[10px] text-zinc-500 block uppercase font-semibold">Traditional Cost</span>
                    <span className="text-rose-600 dark:text-rose-400 text-sm font-bold">${traditionalCost.toLocaleString()}/mo</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-zinc-500 block uppercase font-semibold">PactArena SaaS</span>
                    <span className="text-zinc-950 dark:text-zinc-100 text-sm font-bold">$49/mo</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-zinc-950 dark:text-zinc-100 block uppercase font-bold">Estimated Savings</span>
                    <span className="text-emerald-600 dark:text-emerald-400 text-base font-black">${annualSavings.toLocaleString()}/yr</span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-3 bg-zinc-50 dark:bg-zinc-900 border-t border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
          <span className="text-[11px] text-zinc-500 font-mono">PactArena — Certified Pre-Signature Decision Support</span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-black hover:bg-zinc-800 dark:bg-white dark:hover:bg-zinc-200 text-white dark:text-black font-bold text-xs transition-colors shadow-sm"
          >
            Close Dossier
          </button>
        </div>
      </div>
    </div>
  );
}
