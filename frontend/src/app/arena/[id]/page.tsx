'use client';

import React, { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { 
  FolderLock, 
  ArrowRight, 
  Search, 
  Check, 
  ShieldAlert, 
  Sparkles,
  Layers
} from 'lucide-react';
import { api } from '@/lib/api';
import LiveAgentVoiceChat from '@/components/LiveAgentVoiceChat';
import { useVault } from '@/context/VaultContext';

export default function ArenaPage() {
  const params = useParams();
  const contractId = (params?.id as string) || 'demo-us-saas-msa';

  const [contract, setContract] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [selectedClauseId, setSelectedClauseId] = useState<string | null>(null);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [severityFilter, setSeverityFilter] = useState('ALL');

  // Vault auto-save state
  const { isAutoSaveEnabled, toggleAutoSave, findings, openVaultForContract, setActiveVaultContractId } = useVault();

  // Redline state
  const [applyingRedline, setApplyingRedline] = useState<string | null>(null);

  useEffect(() => {
    setActiveVaultContractId(contractId);
    const fetchContract = async () => {
      try {
        setLoading(true);
        const res = await api.get(`/api/contracts/${contractId}`);
        setContract(res.data);
        if (res.data.clauses && res.data.clauses.length > 0) {
          setSelectedClauseId(res.data.clauses[0].id);
        }
      } catch (err) {
        console.error('Failed to load contract:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchContract();
  }, [contractId]);

  if (loading || !contract) {
    return (
      <div className="min-h-screen flex items-center justify-center font-sans text-xs text-zinc-500 dark:text-zinc-400">
        Loading 3-Agent Adversarial War-Room...
      </div>
    );
  }

  const clauses = contract.clauses || [];
  const selectedClause = clauses.find((c: any) => c.id === selectedClauseId) || clauses[0];

  const filteredClauses = clauses.filter((c: any) => {
    const matchesSearch =
      searchQuery === '' ||
      c.clause_number.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.cuad_category.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.original_text.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesSeverity = severityFilter === 'ALL' || c.risk_level === severityFilter;

    return matchesSearch && matchesSeverity;
  });

  const handleApplyRedline = async (optionKey: 'AGGRESSIVE' | 'BALANCED' | 'FALLBACK') => {
    if (!selectedClause) return;
    try {
      setApplyingRedline(optionKey);
      const res = await api.patch(`/api/contracts/${contractId}/clauses/${selectedClause.id}/redline`, {
        selected_redline: optionKey,
        option: optionKey,
      });

      // Update local contract state
      const updatedClauses = clauses.map((c: any) => {
        if (c.id === selectedClause.id) {
          return {
            ...c,
            selected_redline: optionKey,
          };
        }
        return c;
      });

      setContract({
        ...contract,
        overall_risk_score: res.data.updated_overall_risk_score ?? contract.overall_risk_score,
        clauses: updatedClauses,
      });
    } catch (err) {
      console.error('Failed to apply redline:', err);
    } finally {
      setApplyingRedline(null);
    }
  };

  const docFindings = findings.filter((f) => f.contractId === contractId);

  // Safe extraction helper to prevent "[object Object]" React Child crash
  const getOptionText = (opt: any, fallback: string) => {
    if (!opt) return fallback;
    if (typeof opt === 'string') return opt;
    if (typeof opt === 'object' && typeof opt.text === 'string') return opt.text;
    return fallback;
  };

  const getOptionProb = (opt: any, fallback: number) => {
    if (!opt) return fallback;
    if (typeof opt === 'number') return opt;
    if (typeof opt === 'object' && typeof opt.acceptance_prob === 'number') return opt.acceptance_prob;
    return fallback;
  };

  // Redline option details
  const redlineOptions = {
    aggressive: {
      title: 'Option A: Aggressive Pro-Vendor',
      acceptance_prob: getOptionProb(selectedClause?.redline_options?.aggressive, 38),
      text: getOptionText(
        selectedClause?.redline_options?.aggressive,
        'Vendor liability is strictly capped at fees paid in preceding 3 months. Client subjective UAT sign-off is eliminated; deemed accepted after 3 days. Delay damages capped at zero.'
      ),
    },
    balanced: {
      title: 'Option B: Balanced Win-Win',
      acceptance_prob: getOptionProb(selectedClause?.redline_options?.balanced, 92),
      text: getOptionText(
        selectedClause?.redline_options?.balanced,
        'Liability is capped at 1.0x total contract value with a bilateral 30-day cure period and 10-day deemed acceptance. Liquidated damages capped at 5% total.'
      ),
    },
    fallback: {
      title: 'Option C: Safe Fallback',
      acceptance_prob: getOptionProb(selectedClause?.redline_options?.fallback, 96),
      text: getOptionText(
        selectedClause?.redline_options?.fallback,
        'Liability capped at 1.5x contract value with 15-day notice period for breach claims and mediation prerequisite before litigation.'
      ),
    },
  };

  return (
    <div className="relative min-h-screen pt-8 pb-32 px-4 sm:px-6 max-w-[1600px] mx-auto z-20 font-sans">
      {/* Top Header Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6 pb-4 border-b border-zinc-200 dark:border-zinc-800">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-zinc-100 text-zinc-900 dark:bg-zinc-800 dark:text-zinc-200 border border-zinc-300 dark:border-zinc-700 font-semibold">
              {contract.jurisdiction}
            </span>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-zinc-100 text-zinc-900 dark:bg-zinc-800 dark:text-zinc-200 border border-zinc-300 dark:border-zinc-700 font-semibold">
              {contract.playbook_used}
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-zinc-950 dark:text-zinc-100 uppercase tracking-tight">
            {contract.title}
          </h1>
          <p className="text-xs text-zinc-600 dark:text-zinc-400 font-medium">
            Counterparty: <span className="font-semibold text-zinc-950 dark:text-zinc-200">{contract.counterparty_name}</span> · Overall Risk Score:{' '}
            <span className="font-bold text-rose-600 dark:text-rose-400">{Math.round(contract.overall_risk_score)} / 100</span>
          </p>
        </div>

        {/* Global Controls */}
        <div className="flex items-center gap-2.5">
          <button
            onClick={toggleAutoSave}
            className={`text-xs font-semibold px-3 py-1.5 rounded-lg border transition-colors shadow-sm ${
              isAutoSaveEnabled
                ? 'bg-emerald-50 text-emerald-800 border-emerald-300 dark:bg-emerald-950/80 dark:border-emerald-800 dark:text-emerald-300'
                : 'bg-white text-zinc-800 border-zinc-300 dark:bg-zinc-800 dark:border-zinc-700 dark:text-zinc-300'
            }`}
          >
            AUTO-SAVE RED FLAGS: {isAutoSaveEnabled ? 'ON' : 'OFF'}
          </button>
          <button
            onClick={() => openVaultForContract(contractId)}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white hover:bg-zinc-100 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-900 dark:text-zinc-200 border border-zinc-300 dark:border-zinc-700 text-xs font-semibold transition-colors shadow-sm"
          >
            <FolderLock className="w-3.5 h-3.5 text-rose-500" />
            <span>Document Vault ({docFindings.length})</span>
          </button>
          <Link
            href={`/topology/${contractId}`}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-black hover:bg-zinc-800 dark:bg-white dark:hover:bg-zinc-200 text-white dark:text-black text-xs font-bold transition-all shadow-md"
          >
            <span>View Topology</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* 3-Column Spacious Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* COLUMN 1: Annotated Clauses (4 Cols) */}
        <div className="lg:col-span-4 glass-panel rounded-xl p-4 bracket-card border border-zinc-200 dark:border-zinc-700/60 shadow-lg flex flex-col max-h-[82vh]">
          {/* Clause Filter Toolbar */}
          <div className="mb-3 space-y-2 pb-3 border-b border-zinc-200 dark:border-zinc-800">
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-zinc-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter clauses by text or category..."
                className="w-full pl-8 pr-3 py-1.5 bg-zinc-50 dark:bg-black/40 border border-zinc-200 dark:border-zinc-800 rounded text-xs text-zinc-900 dark:text-zinc-200 placeholder:text-zinc-400 focus:outline-none focus:border-zinc-500"
              />
            </div>

            <div className="flex items-center gap-1 text-xs">
              <span className="text-zinc-500 uppercase text-[10px] mr-1 font-mono font-semibold">SEVERITY:</span>
              {['ALL', 'CRITICAL', 'HIGH', 'SAFE'].map((sev) => (
                <button
                  key={sev}
                  onClick={() => setSeverityFilter(sev)}
                  className={`px-2.5 py-0.5 rounded text-xs font-bold transition-all ${
                    severityFilter === sev
                      ? 'bg-black text-white dark:bg-white dark:text-black shadow-sm'
                      : 'text-zinc-600 dark:text-zinc-400 hover:text-black dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800'
                  }`}
                >
                  {sev}
                </button>
              ))}
            </div>
          </div>

          {/* Clause List - ACTIVE ADMIN MODE STYLING */}
          <div className="overflow-y-auto space-y-2.5 pr-1 flex-1">
            {filteredClauses.map((cl: any) => {
              const isSelected = cl.id === selectedClause?.id;
              const isCrit = cl.risk_level === 'CRITICAL';
              const isHigh = cl.risk_level === 'HIGH';

              return (
                <div
                  key={cl.id}
                  onClick={() => setSelectedClauseId(cl.id)}
                  className={`p-3 rounded-lg cursor-pointer transition-all text-left ${
                    isSelected
                      ? 'border-2 border-black dark:border-white bg-zinc-100 dark:bg-zinc-900 shadow-md ring-1 ring-black/10'
                      : 'border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/40 hover:border-zinc-400 dark:hover:border-zinc-600 hover:bg-zinc-50 dark:hover:bg-zinc-800/50'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-xs text-zinc-950 dark:text-zinc-100">
                        Clause {cl.clause_number}
                      </span>
                      <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 font-medium">
                        p.{cl.page_number || 1}
                      </span>
                    </div>

                    <span
                      className={`text-[9px] font-mono px-1.5 py-0.5 rounded font-bold ${
                        isCrit
                          ? 'bg-rose-100 text-rose-800 dark:bg-rose-900/80 dark:text-rose-300 border border-rose-300 dark:border-rose-700'
                          : isHigh
                          ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/80 dark:text-amber-300 border border-amber-300 dark:border-amber-700'
                          : 'bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-400 border border-zinc-200 dark:border-zinc-700'
                      }`}
                    >
                      {cl.risk_level}
                    </span>
                  </div>

                  <p className="text-[11px] text-zinc-700 dark:text-zinc-300 line-clamp-2 leading-relaxed font-normal">
                    {cl.original_text}
                  </p>

                  <div className="flex items-center justify-between mt-2 pt-1.5 border-t border-zinc-200 dark:border-zinc-800/60 text-[10px]">
                    <span className="text-zinc-500 font-medium truncate max-w-[180px]">{cl.cuad_category}</span>
                    {cl.selected_redline && cl.selected_redline !== 'ORIGINAL' && (
                      <span className="text-zinc-950 dark:text-zinc-100 font-bold font-mono">[REDLINED]</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* COLUMN 2: Live Agent Voice & Transcript (5 Cols) */}
        <div className="lg:col-span-5 h-[82vh]">
          <LiveAgentVoiceChat
            contractId={contractId}
            clauseNumber={selectedClause?.clause_number}
            clauseCategory={selectedClause?.cuad_category}
            agentDebateJson={selectedClause?.agent_debate_json}
          />
        </div>

        {/* COLUMN 3: Pareto Redline Cards - ACTIVE ADMIN MODE STYLING */}
        <div className="lg:col-span-3 glass-panel rounded-xl p-4 bracket-card border border-zinc-200 dark:border-zinc-700/60 shadow-lg flex flex-col justify-between max-h-[82vh] overflow-y-auto">
          <div>
            <div className="pb-3 mb-3 border-b border-zinc-200 dark:border-zinc-800">
              <span className="text-[10px] font-mono tracking-wider text-zinc-500 uppercase block font-semibold">
                PARETO REDLINE PROPOSALS
              </span>
              <h3 className="text-sm font-bold text-zinc-950 dark:text-zinc-100 mt-0.5">
                Counterparty Alignment
              </h3>
              <p className="text-[11px] text-zinc-600 dark:text-zinc-400 mt-0.5 font-medium">
                Select an optimal bilateral compromise to mitigate deadlock traps.
              </p>
            </div>

            {/* 3 Redline Option Cards */}
            <div className="space-y-3">
              {/* Option A: Aggressive */}
              <div className="p-3.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/40 hover:border-zinc-400 dark:hover:border-zinc-600 transition-colors shadow-sm">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs font-bold text-zinc-950 dark:text-zinc-100">Option A: Aggressive</span>
                  <span className="text-[10px] font-mono text-zinc-500 dark:text-zinc-400 font-medium">
                    {redlineOptions.aggressive.acceptance_prob}% Acceptance
                  </span>
                </div>
                <p className="text-[11px] text-zinc-700 dark:text-zinc-300 leading-relaxed mb-3 font-sans font-normal">
                  {redlineOptions.aggressive.text}
                </p>
                <button
                  onClick={() => handleApplyRedline('AGGRESSIVE')}
                  disabled={applyingRedline !== null}
                  className="w-full py-1.5 px-3 rounded bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-900 dark:text-zinc-200 text-xs font-semibold border border-zinc-300 dark:border-zinc-700 transition-colors"
                >
                  {applyingRedline === 'AGGRESSIVE' ? 'Applying...' : 'Apply Aggressive'}
                </button>
              </div>

              {/* Option B: Balanced Win-Win [Recommended - ACTIVE ADMIN MODE STYLE] */}
              <div className="p-3.5 rounded-lg border-2 border-black dark:border-white bg-zinc-50 dark:bg-zinc-900 shadow-md">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs font-black text-zinc-950 dark:text-white">
                    Option B: Balanced Win-Win
                  </span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-black text-white dark:bg-white dark:text-black font-bold">
                    {redlineOptions.balanced.acceptance_prob}% ACCEPT
                  </span>
                </div>
                <p className="text-[11px] text-zinc-900 dark:text-zinc-100 leading-relaxed mb-3 font-sans font-medium">
                  {redlineOptions.balanced.text}
                </p>
                <button
                  onClick={() => handleApplyRedline('BALANCED')}
                  disabled={applyingRedline !== null}
                  className="w-full py-2 px-3 rounded bg-black hover:bg-zinc-800 dark:bg-white dark:hover:bg-zinc-200 text-white dark:text-black font-bold text-xs transition-all shadow-md"
                >
                  {applyingRedline === 'BALANCED' ? 'Recalculating Risk...' : 'Apply Balanced (Recommended)'}
                </button>
              </div>

              {/* Option C: Safe Fallback */}
              <div className="p-3.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/40 hover:border-zinc-400 dark:hover:border-zinc-600 transition-colors shadow-sm">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs font-bold text-zinc-950 dark:text-zinc-100">Option C: Safe Fallback</span>
                  <span className="text-[10px] font-mono text-zinc-500 dark:text-zinc-400 font-medium">
                    {redlineOptions.fallback.acceptance_prob}% Acceptance
                  </span>
                </div>
                <p className="text-[11px] text-zinc-700 dark:text-zinc-300 leading-relaxed mb-3 font-sans font-normal">
                  {redlineOptions.fallback.text}
                </p>
                <button
                  onClick={() => handleApplyRedline('FALLBACK')}
                  disabled={applyingRedline !== null}
                  className="w-full py-1.5 px-3 rounded bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-900 dark:text-zinc-200 text-xs font-semibold border border-zinc-300 dark:border-zinc-700 transition-colors"
                >
                  {applyingRedline === 'FALLBACK' ? 'Applying...' : 'Apply Fallback'}
                </button>
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-zinc-200 dark:border-zinc-800 text-[10px] text-zinc-500 text-center font-mono font-medium">
            APPLYING REDLINE RECALCULATES RISK SCORE
          </div>
        </div>
      </div>
    </div>
  );
}
