'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { 
  FolderLock, 
  ArrowRight, 
  Search, 
  Check, 
  ShieldAlert, 
  Sparkles,
  Layers,
  RotateCcw,
  ShieldCheck,
  CheckCircle2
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
  const { isAutoSaveEnabled, toggleAutoSave, findings, saveFinding, openVaultForContract, setActiveVaultContractId } = useVault();

  // Redline state
  const [applyingRedline, setApplyingRedline] = useState<string | null>(null);

  // Dynamic debate & persistence state
  const [savedDebatesMap, setSavedDebatesMap] = useState<Record<string, boolean>>({});
  const [isSavingDebate, setIsSavingDebate] = useState(false);
  const [autoGeneratingMap, setAutoGeneratingMap] = useState<Record<string, boolean>>({});
  const [currentLanguage, setCurrentLanguage] = useState<string>('en');
  const generatingClauseRef = useRef<string | null>(null);
  const autoSavedVaultRef = useRef<Record<string, boolean>>({});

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

  // Helper to extract option text safely
  const getRedlineTextForClause = (clause: any, optionKey: string = 'BALANCED'): string => {
    if (!clause) return '';
    const key = (optionKey || 'BALANCED').toLowerCase();
    const opts = clause.redline_options || {};
    const optObj = opts[key] || opts.balanced || {};
    if (typeof optObj === 'string') return optObj;
    if (typeof optObj === 'object' && typeof optObj.text === 'string') return optObj.text;

    if (key === 'aggressive') {
      return `Clause ${clause.clause_number} is amended to cap Vendor's liability strictly to fees paid in preceding three (3) months, completely striking all indirect damages and subjective sign-offs.`;
    }
    if (key === 'fallback') {
      return `Clause ${clause.clause_number} liability is capped at 1.5x total contract value with mandatory 15-day notice period.`;
    }
    return `Liability under Clause ${clause.clause_number} shall be mutually capped at 1.0x total fees paid in preceding 12 months, with a mandatory 10-business-day bilateral cure period.`;
  };

  // Helper to calculate effective risk score and badge for any clause
  const getEffectiveClauseRisk = (clause: any) => {
    const baseScore = Number(clause.risk_score || 60);
    const redline = String(clause.selected_redline || 'ORIGINAL').toUpperCase();

    if (redline === 'BALANCED') {
      return {
        score: Math.round(baseScore * 0.35),
        level: 'SAFE',
        badgeText: 'MITIGATED (BALANCED)',
        badgeColor: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800',
        isMitigated: true,
      };
    }
    if (redline === 'AGGRESSIVE') {
      return {
        score: Math.round(baseScore * 0.20),
        level: 'SAFE',
        badgeText: 'MITIGATED (AGGRESSIVE)',
        badgeColor: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800',
        isMitigated: true,
      };
    }
    if (redline === 'FALLBACK') {
      const score = Math.round(baseScore * 0.50);
      return {
        score,
        level: score < 50 ? 'SAFE' : 'HIGH',
        badgeText: 'MODIFIED (FALLBACK)',
        badgeColor: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border-amber-300 dark:border-amber-800',
        isMitigated: true,
      };
    }

    // ORIGINAL Unmitigated State
    const isCrit = clause.risk_level === 'CRITICAL' || baseScore >= 75;
    const isHigh = clause.risk_level === 'HIGH' || (baseScore >= 50 && baseScore < 75);
    return {
      score: baseScore,
      level: isCrit ? 'CRITICAL' : isHigh ? 'HIGH' : 'SAFE',
      badgeText: isCrit ? 'CRITICAL' : isHigh ? 'HIGH' : 'SAFE',
      badgeColor: isCrit
        ? 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300 border-rose-300 dark:border-rose-800'
        : isHigh
        ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border-amber-300 dark:border-amber-800'
        : 'bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-400 border-zinc-200 dark:border-zinc-700',
      isMitigated: false,
    };
  };

  // Auto-Save Red Flags to Evidence Vault on contract load
  useEffect(() => {
    if (!contract || !contract.clauses || !isAutoSaveEnabled || autoSavedVaultRef.current[contractId]) return;
    autoSavedVaultRef.current[contractId] = true;

    const highRiskClauses = contract.clauses.filter(
      (c: any) => c.risk_level === 'CRITICAL' || c.risk_level === 'HIGH'
    );

    highRiskClauses.forEach((cl: any) => {
      const recommendation = getRedlineTextForClause(cl, 'BALANCED');
      saveFinding({
        contractId: contract.id,
        type: 'clause',
        title: `Clause ${cl.clause_number}: ${cl.cuad_category}`,
        category: cl.cuad_category,
        severity: cl.risk_level,
        content: cl.original_text,
        recommendation: recommendation,
      });
    });
  }, [contract?.id, isAutoSaveEnabled, contract?.clauses]);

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
        return;
      }
      generatingClauseRef.current = clauseId;
      fetchLiveDebateForClause(target, currentLanguage);
    }
  };

  // Dynamic Redline Application with instant What-If recalculation and toggling
  const handleApplyRedline = async (optionKey: 'AGGRESSIVE' | 'BALANCED' | 'FALLBACK' | 'ORIGINAL') => {
    if (!selectedClause || !contract) return;
    try {
      setApplyingRedline(optionKey);

      // If user clicks the currently applied option, toggle it back to ORIGINAL
      const targetRedline = (selectedClause.selected_redline === optionKey && optionKey !== 'ORIGINAL')
        ? 'ORIGINAL'
        : optionKey;

      const updatedClauses = (contract.clauses || []).map((c: any) => {
        if (c.id === selectedClause.id) {
          return {
            ...c,
            selected_redline: targetRedline,
          };
        }
        return c;
      });

      // Recalculate contract overall risk score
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

      if (isAdmin) {
        const res = await api.patch(`/api/contracts/${contractId}/clauses/${selectedClause.id}/redline`, {
          selected_redline: targetRedline,
          option: targetRedline,
        });

        setContract({
          ...contract,
          overall_risk_score: res.data?.updated_overall_risk_score ?? simulatedOverall,
          clauses: updatedClauses,
        });
      } else {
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

  if (loading || !contract) {
    return (
      <div className="min-h-screen flex items-center justify-center font-sans text-xs text-zinc-500 dark:text-zinc-400">
        Loading 3-Agent Adversarial War-Room...
      </div>
    );
  }

  // Filter clauses while respecting both original severity and mitigated status
  const filteredClauses = clauses.filter((c: any) => {
    const matchesSearch =
      searchQuery === '' ||
      c.clause_number.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.cuad_category.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.original_text.toLowerCase().includes(searchQuery.toLowerCase());

    const eff = getEffectiveClauseRisk(c);
    const matchesSeverity =
      severityFilter === 'ALL' ||
      eff.level === severityFilter ||
      (severityFilter === 'CRITICAL' && c.risk_level === 'CRITICAL') ||
      (severityFilter === 'HIGH' && c.risk_level === 'HIGH');

    return matchesSearch && matchesSeverity;
  });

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

  const currentOverallScore = Math.round(contract.overall_risk_score || 60);
  const isOverallSafe = currentOverallScore < 45;
  const isOverallModerate = currentOverallScore >= 45 && currentOverallScore < 75;
  const isOverallCritical = currentOverallScore >= 75;

  const selectedClauseEff = selectedClause ? getEffectiveClauseRisk(selectedClause) : null;
  const hasActiveRedline = selectedClause?.selected_redline && selectedClause.selected_redline !== 'ORIGINAL';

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
                SIMULATE MODE · WHAT-IF PREVIEW
              </span>
            )}
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-zinc-950 dark:text-zinc-100 uppercase tracking-tight">
            {contract.title}
          </h1>
          <div className="flex items-center gap-3 text-xs mt-1">
            <span className="text-zinc-600 dark:text-zinc-400 font-medium">
              Counterparty: <span className="font-semibold text-zinc-950 dark:text-zinc-200">{contract.counterparty_name}</span>
            </span>
            <span className="text-zinc-400">·</span>
            <div className="flex items-center gap-1.5">
              <span className="text-zinc-500 font-mono text-[11px] uppercase">Overall Risk Score:</span>
              <span className={`font-mono font-black text-sm px-2 py-0.5 rounded border ${
                isOverallSafe 
                  ? 'bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-950 dark:text-emerald-300 dark:border-emerald-800'
                  : isOverallModerate
                  ? 'bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-950 dark:text-amber-300 dark:border-amber-800'
                  : 'bg-rose-100 text-rose-800 border-rose-300 dark:bg-rose-950 dark:text-rose-300 dark:border-rose-800'
              }`}>
                {currentOverallScore} / 100
              </span>
              {isOverallSafe && (
                <span className="text-[10px] font-mono text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-0.5">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  PARETO OPTIMIZED
                </span>
              )}
            </div>
          </div>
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
            title="Automatically deposit high-risk findings into PostgreSQL Evidence Vault"
          >
            AUTO-SAVE RED FLAGS: {isAutoSaveEnabled ? 'ON' : 'OFF'}
          </button>
          <button
            onClick={() => openVaultForContract(contractId)}
            className="flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-zinc-950 hover:bg-black text-white dark:bg-zinc-100 dark:hover:bg-white dark:text-black text-xs font-bold transition-all shadow-sm"
          >
            <FolderLock className="w-4 h-4 text-rose-400 dark:text-rose-600" />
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

          {/* Clause List */}
          <div className="overflow-y-auto space-y-2.5 pr-1 flex-1">
            {filteredClauses.map((cl: any) => {
              const isSelected = cl.id === selectedClause?.id;
              const effRisk = getEffectiveClauseRisk(cl);
              const activeRedlineText = effRisk.isMitigated ? getRedlineTextForClause(cl, cl.selected_redline) : '';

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

                    <span className={`text-[9px] font-mono px-2 py-0.5 rounded font-bold border ${effRisk.badgeColor}`}>
                      {effRisk.badgeText} ({effRisk.score}/100)
                    </span>
                  </div>

                  {/* Active Redline vs Toxic Original Display */}
                  {effRisk.isMitigated ? (
                    <div className="space-y-1.5 mt-1">
                      <div className="text-[11px] text-emerald-950 dark:text-emerald-200 font-sans leading-relaxed bg-emerald-50 dark:bg-emerald-950/40 p-2 rounded-lg border border-emerald-300 dark:border-emerald-800 shadow-sm">
                        <span className="font-mono text-[9px] uppercase font-bold text-emerald-800 dark:text-emerald-300 flex items-center gap-1 mb-0.5">
                          <CheckCircle2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                          <span>Active Negotiated Redline ({cl.selected_redline}):</span>
                        </span>
                        <p className="line-clamp-2">{activeRedlineText}</p>
                      </div>
                      <details className="text-[10px] text-zinc-500 cursor-pointer pt-0.5">
                        <summary className="hover:text-zinc-800 dark:hover:text-zinc-200 font-mono">
                          View Superseded Toxic Clause
                        </summary>
                        <p className="line-through text-zinc-400 dark:text-zinc-500 mt-1 pl-2 border-l border-zinc-300 dark:border-zinc-700 font-sans text-[10px]">
                          {cl.original_text}
                        </p>
                      </details>
                    </div>
                  ) : (
                    <p className="text-[11px] text-zinc-700 dark:text-zinc-300 line-clamp-2 leading-relaxed font-normal">
                      {cl.original_text}
                    </p>
                  )}

                  <div className="flex items-center justify-between mt-2 pt-1.5 border-t border-zinc-200 dark:border-zinc-800/60 text-[10px]">
                    <span className="text-zinc-500 font-medium truncate max-w-[180px]">{cl.cuad_category}</span>
                    {effRisk.isMitigated && (
                      <span className="text-emerald-700 dark:text-emerald-400 font-bold font-mono text-[9px]">
                        [PARETO PROTECTED]
                      </span>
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

        {/* COLUMN 3: Pareto Redline Cards */}
        <div className="lg:col-span-3 glass-panel rounded-xl p-4 bracket-card border border-zinc-200 dark:border-zinc-700/60 shadow-lg flex flex-col justify-between max-h-[82vh] overflow-y-auto">
          <div>
            <div className="pb-3 mb-3 border-b border-zinc-200 dark:border-zinc-800">
              <span className="text-[10px] font-mono tracking-wider text-zinc-500 uppercase block font-semibold">
                PARETO REDLINE PROPOSALS
              </span>
              <div className="flex items-center justify-between mt-0.5">
                <h3 className="text-sm font-bold text-zinc-950 dark:text-zinc-100">
                  Counterparty Alignment
                </h3>
                {hasActiveRedline && (
                  <button
                    onClick={() => handleApplyRedline('ORIGINAL')}
                    disabled={applyingRedline !== null}
                    className="flex items-center gap-1 text-[10px] font-mono font-bold text-rose-600 dark:text-rose-400 hover:underline"
                    title="Revert this clause to its unmitigated toxic state"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Reset Toxic</span>
                  </button>
                )}
              </div>
              <p className="text-[11px] text-zinc-600 dark:text-zinc-400 mt-0.5 font-medium">
                Select an optimal bilateral compromise to mitigate deadlock traps.
              </p>
            </div>

            {/* 3 Redline Option Cards */}
            <div className="space-y-3">
              {/* Option A: Aggressive */}
              <div className={`p-3.5 rounded-lg border transition-all shadow-sm ${
                selectedClause?.selected_redline === 'AGGRESSIVE'
                  ? 'border-2 border-black dark:border-white bg-zinc-100 dark:bg-zinc-900 ring-2 ring-black/10'
                  : 'border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/40 hover:border-zinc-400 dark:hover:border-zinc-600'
              }`}>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-xs font-bold text-zinc-950 dark:text-zinc-100 shrink-0">
                    Option A: Aggressive
                  </span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {selectedClause?.selected_redline === 'AGGRESSIVE' && (
                      <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-emerald-600 text-white font-bold">
                        ✓ APPLIED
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
                  className={`w-full py-1.5 px-3 rounded text-xs font-semibold border transition-all ${
                    selectedClause?.selected_redline === 'AGGRESSIVE'
                      ? 'bg-black text-white border-black dark:bg-white dark:text-black dark:border-white font-bold shadow'
                      : 'bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-900 dark:text-zinc-200 border-zinc-300 dark:border-zinc-700'
                  }`}
                >
                  {applyingRedline === 'AGGRESSIVE' 
                    ? 'Recalculating Risk...' 
                    : selectedClause?.selected_redline === 'AGGRESSIVE' 
                    ? '✓ Applied · Click to Revert' 
                    : (isAdmin ? 'Apply Aggressive' : 'Simulate Aggressive')}
                </button>
              </div>

              {/* Option B: Balanced Win-Win [Recommended] */}
              <div className={`p-3.5 rounded-lg border-2 shadow-md transition-all ${
                selectedClause?.selected_redline === 'BALANCED'
                  ? 'border-emerald-600 dark:border-emerald-400 bg-emerald-50/50 dark:bg-emerald-950/30 ring-2 ring-emerald-500/20'
                  : 'border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900'
              }`}>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-xs font-black text-zinc-950 dark:text-white shrink-0">
                    Option B: Balanced Win-Win
                  </span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {selectedClause?.selected_redline === 'BALANCED' && (
                      <span className="text-[9px] font-mono px-2 py-0.5 rounded bg-emerald-600 text-white font-bold tracking-wider animate-pulse">
                        ✓ APPLIED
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
                      ? 'bg-emerald-600 hover:bg-emerald-700 text-white border border-emerald-600'
                      : 'bg-zinc-950 hover:bg-black dark:bg-zinc-100 dark:hover:bg-white text-white dark:text-black'
                  }`}
                >
                  {applyingRedline === 'BALANCED' 
                    ? 'Recalculating Risk...' 
                    : selectedClause?.selected_redline === 'BALANCED' 
                    ? '✓ Active Protection (Click to Revert)' 
                    : (isAdmin ? 'Apply Balanced (Recommended)' : 'Simulate Balanced (Recommended)')}
                </button>
              </div>

              {/* Option C: Safe Fallback */}
              <div className={`p-3.5 rounded-lg border transition-all shadow-sm ${
                selectedClause?.selected_redline === 'FALLBACK'
                  ? 'border-2 border-black dark:border-white bg-zinc-100 dark:bg-zinc-900 ring-2 ring-black/10'
                  : 'border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/40 hover:border-zinc-400 dark:hover:border-zinc-600'
              }`}>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-xs font-bold text-zinc-950 dark:text-zinc-100 shrink-0">
                    Option C: Safe Fallback
                  </span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {selectedClause?.selected_redline === 'FALLBACK' && (
                      <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-emerald-600 text-white font-bold">
                        ✓ APPLIED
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
                  className={`w-full py-1.5 px-3 rounded text-xs font-semibold border transition-all ${
                    selectedClause?.selected_redline === 'FALLBACK'
                      ? 'bg-black text-white border-black dark:bg-white dark:text-black dark:border-white font-bold shadow'
                      : 'bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-900 dark:text-zinc-200 border-zinc-300 dark:border-zinc-700'
                  }`}
                >
                  {applyingRedline === 'FALLBACK' 
                    ? 'Recalculating Risk...' 
                    : selectedClause?.selected_redline === 'FALLBACK' 
                    ? '✓ Applied · Click to Revert' 
                    : (isAdmin ? 'Apply Fallback' : 'Simulate Fallback')}
                </button>
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-zinc-200 dark:border-zinc-800 text-[10px] text-zinc-500 text-center font-mono font-medium">
            {isAdmin
              ? 'APPLYING REDLINE PERSISTS TO POSTGRESQL & RECALCULATES RISK SCORE'
              : 'SIMULATION MODE · CHANGES ARE PREVIEWED IN MEMORY'}
          </div>
        </div>
      </div>
    </div>
  );
}
