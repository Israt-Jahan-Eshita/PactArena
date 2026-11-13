'use client';

import React, { useState, useEffect, useRef } from 'react';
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
import { useAuth } from '@/context/AuthContext';

export default function ArenaPage() {
  const params = useParams();
  const contractId = (params?.id as string) || 'demo-us-saas-msa';
  const { user } = useAuth();
  const isAdmin = user?.role === 'SUPER_ADMIN';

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

  // Dynamic debate & persistence state
  const [savedDebatesMap, setSavedDebatesMap] = useState<Record<string, boolean>>({});
  const [isSavingDebate, setIsSavingDebate] = useState(false);
  const [autoGeneratingMap, setAutoGeneratingMap] = useState<Record<string, boolean>>({});
  const [currentLanguage, setCurrentLanguage] = useState<string>('en');
  const generatingClauseRef = useRef<string | null>(null);

  const clauses = contract?.clauses || [];
  const selectedClause = clauses.find((c: any) => c.id === selectedClauseId) || clauses[0];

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

  const handleDebateGenerated = (clauseId: string, newDebate: any, newOptions: any) => {
    if (!clauseId || !contract) return;
    const currentClauses = contract.clauses || [];
    const updatedClauses = currentClauses.map((c: any) => {
      if (c.id === clauseId) {
        return {
          ...c,
          agent_debate: newDebate,
          agent_debate_json: typeof newDebate === 'string' ? newDebate : JSON.stringify(newDebate),
          redline_options: newOptions,
          redline_options_json: typeof newOptions === 'string' ? newOptions : JSON.stringify(newOptions),
        };
      }
      return c;
    });

    setContract({
      ...contract,
      clauses: updatedClauses,
    });

    setSavedDebatesMap((prev) => ({
      ...prev,
      [clauseId]: false,
    }));
  };

  const handleSaveDebate = async (clauseId: string) => {
    if (!isAdmin) return;
    const targetClause = clauses.find((c: any) => c.id === clauseId);
    if (!targetClause) return;

    try {
      setIsSavingDebate(true);
      await api.patch(`/api/contracts/${contractId}/clauses/${clauseId}/debate`, {
        agent_debate: targetClause.agent_debate,
        redline_options: targetClause.redline_options,
      });

      setSavedDebatesMap((prev) => ({
        ...prev,
        [clauseId]: true,
      }));
    } catch (err) {
      console.error('Failed to commit debate to database:', err);
    } finally {
      setIsSavingDebate(false);
    }
  };

  const fetchLiveDebateForClause = async (targetClause: any, lang: string = currentLanguage) => {
    if (!targetClause?.id) return;
    setAutoGeneratingMap((prev) => ({ ...prev, [targetClause.id]: true }));

    try {
      let res;
      try {
        res = await api.post('/api/groq/debate', {
          clauseNumber: targetClause.clause_number,
          clauseText: targetClause.original_text,
          category: targetClause.cuad_category,
          riskLevel: targetClause.risk_level,
          riskScore: targetClause.risk_score || 65,
          matchedRule: targetClause.matched_rule?.rule_code,
          graphCycleInfo: targetClause.graph_cycle_info,
          slaTelemetryInfo: targetClause.sla_telemetry_info,
          language: lang,
        });
      } catch {
        res = await fetch('/api/groq/debate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            clauseNumber: targetClause.clause_number,
            clauseText: targetClause.original_text,
            category: targetClause.cuad_category,
            riskLevel: targetClause.risk_level,
            riskScore: targetClause.risk_score || 65,
            matchedRule: targetClause.matched_rule?.rule_code,
            graphCycleInfo: targetClause.graph_cycle_info,
            slaTelemetryInfo: targetClause.sla_telemetry_info,
            language: lang,
          }),
        }).then(r => r.json());
      }

      const debate = res?.data?.debate || res?.debate;
      const options = res?.data?.options || res?.options;
      if (debate) {
        handleDebateGenerated(targetClause.id, debate, options);
        // Only persist live generated AI debate & redlines to PostgreSQL if caller is SUPER_ADMIN
        if (isAdmin) {
          api.patch(`/api/contracts/${contractId}/clauses/${targetClause.id}/debate`, {
            agent_debate: debate,
            redline_options: options,
          }).catch((err) => console.warn('Background auto-save debate error:', err));

          setSavedDebatesMap((prev) => ({
            ...prev,
            [targetClause.id]: true,
          }));
        }
      }
    } catch (err) {
      console.warn('Live Groq generation error:', err);
    } finally {
      setAutoGeneratingMap((prev) => ({ ...prev, [targetClause.id]: false }));
    }
  };

  // Auto-generate dynamic Groq debate on load / clause selection if not saved
  useEffect(() => {
    if (!selectedClause?.id) return;
    const isExplicitlySaved = savedDebatesMap[selectedClause.id] || selectedClause.is_saved;

    if (!isExplicitlySaved && !selectedClause.agent_debate && generatingClauseRef.current !== selectedClause.id) {
      generatingClauseRef.current = selectedClause.id;
      fetchLiveDebateForClause(selectedClause, currentLanguage);
    }
  }, [selectedClause?.id, contractId, savedDebatesMap]);

  const handleClauseClick = (clauseId: string) => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setSelectedClauseId(clauseId);
    const target = clauses.find((c: any) => c.id === clauseId);
    if (target) {
      const isAlreadyCached = savedDebatesMap[clauseId] || target.is_saved || Boolean(target.agent_debate);
      if (isAlreadyCached && target.agent_debate) {
        // Loaded instantly from cache without extra Groq API calls
        return;
      }
      generatingClauseRef.current = clauseId;
      fetchLiveDebateForClause(target, currentLanguage);
    }
  };

  const handleApplyRedline = async (optionKey: 'AGGRESSIVE' | 'BALANCED' | 'FALLBACK') => {
    if (!selectedClause || !contract) return;
    try {
      setApplyingRedline(optionKey);

      const updatedClauses = (contract.clauses || []).map((c: any) => {
        if (c.id === selectedClause.id) {
          return {
            ...c,
            selected_redline: optionKey,
          };
        }
        return c;
      });

      if (isAdmin) {
        // SUPER_ADMIN persists redline & recalculated overall score permanently to PostgreSQL
        const res = await api.patch(`/api/contracts/${contractId}/clauses/${selectedClause.id}/redline`, {
          selected_redline: optionKey,
          option: optionKey,
        });

        setContract({
          ...contract,
          overall_risk_score: res.data.updated_overall_risk_score ?? contract.overall_risk_score,
          clauses: updatedClauses,
        });
      } else {
        // Standard USER runs local What-If Simulation in memory without persisting to DB
        let totalScore = 0;
        updatedClauses.forEach((c: any) => {
          const base = Number(c.risk_score || 50);
          const sel = String(c.selected_redline || 'ORIGINAL').toUpperCase();
          if (sel === 'BALANCED') totalScore += base * 0.35;
          else if (sel === 'AGGRESSIVE') totalScore += base * 0.20;
          else if (sel === 'FALLBACK') totalScore += base * 0.50;
          else totalScore += base;
        });
        const simulatedOverall = Math.round((totalScore / Math.max(1, updatedClauses.length)) * 10) / 10;

        setContract({
          ...contract,
          overall_risk_score: simulatedOverall,
          clauses: updatedClauses,
        });
      }
    } catch (err) {
      console.error('Failed to apply redline:', err);
    } finally {
      setApplyingRedline(null);
    }
  };

  const docFindings = findings.filter((f) => f.contractId === contractId);

  // Safe early return placed strictly after all React Hooks
  if (loading || !contract) {
    return (
      <div className="min-h-screen flex items-center justify-center font-sans text-xs text-zinc-500 dark:text-zinc-400">
        Loading 3-Agent Adversarial War-Room...
      </div>
    );
  }

  const filteredClauses = clauses.filter((c: any) => {
    const matchesSearch =
      searchQuery === '' ||
      c.clause_number.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.cuad_category.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.original_text.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesSeverity = severityFilter === 'ALL' || c.risk_level === severityFilter;

    return matchesSearch && matchesSeverity;
  });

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
            {!isAdmin && (
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-50 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300 border border-amber-300 dark:border-amber-800 font-bold">
                SIMULATE MODE · NOT SAVED TO DB
              </span>
            )}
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
                  onClick={() => handleClauseClick(cl.id)}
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
            clauseId={selectedClause?.id}
            clauseNumber={selectedClause?.clause_number}
            clauseCategory={selectedClause?.cuad_category}
            clauseText={selectedClause?.original_text}
            riskLevel={selectedClause?.risk_level}
            agentDebate={selectedClause?.agent_debate}
            agentDebateJson={selectedClause?.agent_debate_json}
            isSaved={Boolean(savedDebatesMap[selectedClause?.id])}
            onDebateGenerated={(newDebate, newOptions) =>
              handleDebateGenerated(selectedClause?.id, newDebate, newOptions)
            }
            onSaveDebate={isAdmin ? () => handleSaveDebate(selectedClause?.id) : undefined}
            isSaving={isSavingDebate}
            isAutoGenerating={Boolean(autoGeneratingMap[selectedClause?.id])}
            currentLanguage={currentLanguage}
            onLanguageChange={(lang) => {
              setCurrentLanguage(lang);
              if (selectedClause) {
                fetchLiveDebateForClause(selectedClause, lang);
              }
            }}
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
              <div className={`p-3.5 rounded-lg border transition-colors shadow-sm ${
                selectedClause?.selected_redline === 'AGGRESSIVE'
                  ? 'border-2 border-black dark:border-white bg-zinc-50 dark:bg-zinc-900 ring-1 ring-black/10'
                  : 'border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/40 hover:border-zinc-400 dark:hover:border-zinc-600'
              }`}>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-xs font-bold text-zinc-950 dark:text-zinc-100 shrink-0">
                    Option A: Aggressive
                  </span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {selectedClause?.selected_redline === 'AGGRESSIVE' && (
                      <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-black text-white dark:bg-white dark:text-black font-bold">
                        APPLIED
                      </span>
                    )}
                    <span className="text-[10px] font-mono text-zinc-500 dark:text-zinc-400 font-medium">
                      {redlineOptions.aggressive.acceptance_prob}% Acceptance
                    </span>
                  </div>
                </div>
                <p className="text-[11px] text-zinc-700 dark:text-zinc-300 leading-relaxed mb-3 font-sans font-normal">
                  {redlineOptions.aggressive.text}
                </p>
                <button
                  onClick={() => handleApplyRedline('AGGRESSIVE')}
                  disabled={applyingRedline !== null}
                  className={`w-full py-1.5 px-3 rounded text-xs font-semibold border transition-colors ${
                    selectedClause?.selected_redline === 'AGGRESSIVE'
                      ? 'bg-black text-white border-black dark:bg-white dark:text-black dark:border-white font-bold'
                      : 'bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-900 dark:text-zinc-200 border-zinc-300 dark:border-zinc-700'
                  }`}
                >
                  {applyingRedline === 'AGGRESSIVE' ? 'Applying...' : selectedClause?.selected_redline === 'AGGRESSIVE' ? (isAdmin ? 'Active Protection' : 'Simulated Active') : (isAdmin ? 'Apply Aggressive' : 'Simulate Aggressive')}
                </button>
              </div>

              {/* Option B: Balanced Win-Win [Recommended] */}
              <div className={`p-3.5 rounded-lg border-2 shadow-md ${
                selectedClause?.selected_redline === 'BALANCED'
                  ? 'border-black dark:border-white bg-zinc-100 dark:bg-zinc-900 ring-2 ring-black/10 dark:ring-white/10'
                  : 'border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900'
              }`}>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-xs font-black text-zinc-950 dark:text-white shrink-0">
                    Option B: Balanced Win-Win
                  </span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {selectedClause?.selected_redline === 'BALANCED' && (
                      <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-emerald-600 text-white font-bold tracking-wider">
                        APPLIED
                      </span>
                    )}
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-black text-white dark:bg-white dark:text-black font-bold">
                      {redlineOptions.balanced.acceptance_prob}% ACCEPT
                    </span>
                  </div>
                </div>
                <p className="text-[11px] text-zinc-900 dark:text-zinc-100 leading-relaxed mb-3 font-sans font-medium">
                  {redlineOptions.balanced.text}
                </p>
                <button
                  onClick={() => handleApplyRedline('BALANCED')}
                  disabled={applyingRedline !== null}
                  className={`w-full py-2 px-3 rounded font-bold text-xs transition-all shadow-md ${
                    selectedClause?.selected_redline === 'BALANCED'
                      ? 'bg-black text-white dark:bg-white dark:text-black ring-1 ring-white/20'
                      : 'bg-zinc-900 hover:bg-black dark:bg-zinc-100 dark:hover:bg-white text-white dark:text-black'
                  }`}
                >
                  {applyingRedline === 'BALANCED' ? 'Recalculating Risk...' : selectedClause?.selected_redline === 'BALANCED' ? (isAdmin ? 'Active Protection (Recommended)' : 'Simulated Active (Not Saved)') : (isAdmin ? 'Apply Balanced (Recommended)' : 'Simulate Balanced (Recommended)')}
                </button>
              </div>

              {/* Option C: Safe Fallback */}
              <div className={`p-3.5 rounded-lg border transition-colors shadow-sm ${
                selectedClause?.selected_redline === 'FALLBACK'
                  ? 'border-2 border-black dark:border-white bg-zinc-50 dark:bg-zinc-900 ring-1 ring-black/10'
                  : 'border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/40 hover:border-zinc-400 dark:hover:border-zinc-600'
              }`}>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-xs font-bold text-zinc-950 dark:text-zinc-100 shrink-0">
                    Option C: Safe Fallback
                  </span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {selectedClause?.selected_redline === 'FALLBACK' && (
                      <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-black text-white dark:bg-white dark:text-black font-bold">
                        APPLIED
                      </span>
                    )}
                    <span className="text-[10px] font-mono text-zinc-500 dark:text-zinc-400 font-medium">
                      {redlineOptions.fallback.acceptance_prob}% Acceptance
                    </span>
                  </div>
                </div>
                <p className="text-[11px] text-zinc-700 dark:text-zinc-300 leading-relaxed mb-3 font-sans font-normal">
                  {redlineOptions.fallback.text}
                </p>
                <button
                  onClick={() => handleApplyRedline('FALLBACK')}
                  disabled={applyingRedline !== null}
                  className={`w-full py-1.5 px-3 rounded text-xs font-semibold border transition-colors ${
                    selectedClause?.selected_redline === 'FALLBACK'
                      ? 'bg-black text-white border-black dark:bg-white dark:text-black dark:border-white font-bold'
                      : 'bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-900 dark:text-zinc-200 border-zinc-300 dark:border-zinc-700'
                  }`}
                >
                  {applyingRedline === 'FALLBACK' ? 'Applying...' : selectedClause?.selected_redline === 'FALLBACK' ? (isAdmin ? 'Active Protection' : 'Simulated Active') : (isAdmin ? 'Apply Fallback' : 'Simulate Fallback')}
                </button>
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-zinc-200 dark:border-zinc-800 text-[10px] text-zinc-500 text-center font-mono font-medium">
            {isAdmin
              ? 'APPLYING REDLINE PERSISTS & RECALCULATES RISK SCORE'
              : 'SIMULATION MODE · CHANGES ARE PREVIEWED ONLY (NOT SAVED)'}
          </div>
        </div>
      </div>
    </div>
  );
}
