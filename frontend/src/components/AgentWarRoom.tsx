'use client';

import React, { useState } from 'react';
import { Shield, Users, CheckCircle2, AlertTriangle, ArrowRight, Check, Sparkles } from 'lucide-react';
import { api } from '@/lib/api';

interface Clause {
  id: string;
  clause_number: string;
  cuad_category: string;
  original_text: string;
  risk_level: string;
  risk_score: number;
  agent_debate?: {
    opposing_counsel?: string;
    user_defender?: string;
    arbiter_summary?: string;
  };
  redline_options?: {
    aggressive?: { text: string; acceptance_prob: number };
    balanced?: { text: string; acceptance_prob: number };
    fallback?: { text: string; acceptance_prob: number };
  };
  selected_redline: string;
}

interface WarRoomProps {
  contractId: string;
  selectedClause: Clause | null;
  onRedlineApplied: (clauseId: string, redlineOption: string, newOverallScore: number) => void;
}

export default function AgentWarRoom({
  contractId,
  selectedClause,
  onRedlineApplied,
}: WarRoomProps) {
  const [applying, setApplying] = useState<string | null>(null);

  if (!selectedClause) {
    return (
      <div className="flex flex-col items-center justify-center h-full p-8 text-center text-slate-500">
        <Users className="w-10 h-10 mb-2 opacity-50 text-indigo-400" />
        <p className="text-xs font-semibold text-slate-400">Select any clause from the left pane</p>
        <p className="text-[11px] text-slate-600">The 3-Agent Adversarial War-Room will analyze its multi-page risk & redline options.</p>
      </div>
    );
  }

  const debate = selectedClause.agent_debate || {};
  const options = selectedClause.redline_options || {};

  const handleApplyRedline = async (optionType: 'AGGRESSIVE' | 'BALANCED' | 'FALLBACK') => {
    setApplying(optionType);
    try {
      const res = await api.patch(
        `/api/contracts/${contractId}/clauses/${selectedClause.id}/redline`,
        { selected_redline: optionType }
      );
      onRedlineApplied(selectedClause.id, optionType, res.data.updated_overall_risk_score);
    } catch (err) {
      console.error('Failed to apply redline:', err);
    } finally {
      setApplying(null);
    }
  };

  return (
    <div className="space-y-5 p-5 overflow-y-auto h-full text-xs leading-relaxed">
      {/* Clause Context Banner */}
      <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between">
        <div>
          <span className="text-[10px] uppercase font-mono font-bold text-indigo-400 block">
            Target Clause {selectedClause.clause_number}
          </span>
          <h3 className="font-bold text-white text-xs">{selectedClause.cuad_category}</h3>
        </div>
        <div className="text-right font-mono text-[11px]">
          <span className="text-slate-500 block">Active Mode:</span>
          <span className="text-cyan-300 font-bold">{selectedClause.selected_redline}</span>
        </div>
      </div>

      {/* 3-Agent Debate Timeline */}
      <div className="space-y-3">
        <h4 className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
          <Users className="w-4 h-4 text-indigo-400" />
          <span>3-Agent Adversarial Negotiation Debate</span>
        </h4>

        {/* Agent 1: Opposing Counsel */}
        <div className="p-3.5 rounded-xl bg-gradient-to-r from-rose-950/30 to-slate-950 border border-rose-500/30 space-y-1">
          <div className="flex items-center justify-between">
            <span className="font-bold text-rose-400 text-[11px] flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
              <span>Agent 1 — Opposing Counsel (Counterparty Leverage)</span>
            </span>
            <span className="text-[10px] font-mono text-slate-500">Commercial Justification</span>
          </div>
          <p className="text-slate-300 text-xs">
            {debate.opposing_counsel ||
              'Client insists on strict milestone holdbacks and unlimited revision rounds to protect capital.'}
          </p>
        </div>

        {/* Agent 2: User Defender */}
        <div className="p-3.5 rounded-xl bg-gradient-to-r from-cyan-950/30 to-slate-950 border border-cyan-500/30 space-y-1">
          <div className="flex items-center justify-between">
            <span className="font-bold text-cyan-400 text-[11px] flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-cyan-500 animate-pulse" />
              <span>Agent 2 — User Defender (PactArena Risk Citation)</span>
            </span>
            <span className="text-[10px] font-mono text-slate-500">Trap Exposure</span>
          </div>
          <p className="text-slate-300 text-xs">
            {debate.user_defender ||
              'Exposes vendor to lethal circular deadlocks and uncapped delay penalties.'}
          </p>
        </div>

        {/* Agent 3: Arbiter & Deal Optimizer */}
        <div className="p-3.5 rounded-xl bg-gradient-to-r from-emerald-950/30 to-slate-950 border border-emerald-500/30 space-y-1">
          <div className="flex items-center justify-between">
            <span className="font-bold text-emerald-400 text-[11px] flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
              <span>Agent 3 — Arbiter (Pareto Chain-of-Thought Synthesis)</span>
            </span>
            <span className="text-[10px] font-mono text-slate-500">Deal Closer</span>
          </div>
          <p className="text-slate-300 text-xs">
            {debate.arbiter_summary ||
              'Recommend transitioning to bilateral cure periods and 1.0x liability cap to achieve market balance.'}
          </p>
        </div>
      </div>

      {/* 3 Pareto Redline Choices */}
      <div className="space-y-3 pt-2">
        <h4 className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
          <Shield className="w-4 h-4 text-cyan-400" />
          <span>Pareto-Optimal Redline Options</span>
        </h4>

        {/* Option B: Balanced Win-Win [Recommended] */}
        {options.balanced && (
          <div
            className={`p-4 rounded-xl border transition-all ${
              selectedClause.selected_redline === 'BALANCED'
                ? 'bg-emerald-950/40 border-emerald-500 shadow-md shadow-emerald-500/10'
                : 'bg-slate-950/60 border-slate-800 hover:border-slate-700'
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <span className="font-bold text-xs text-emerald-300">Option B: Balanced Win-Win</span>
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 font-mono">
                  Recommended
                </span>
              </div>
              <span className="text-[11px] font-mono font-bold text-emerald-400">
                {options.balanced.acceptance_prob}% Acceptance
              </span>
            </div>

            <p className="text-xs text-slate-200 mb-3 font-mono bg-slate-900/60 p-2.5 rounded-lg border border-slate-800">
              {options.balanced.text}
            </p>

            <button
              onClick={() => handleApplyRedline('BALANCED')}
              disabled={applying === 'BALANCED' || selectedClause.selected_redline === 'BALANCED'}
              className="w-full py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-colors"
            >
              {selectedClause.selected_redline === 'BALANCED' ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Active Redline in Force</span>
                </>
              ) : (
                <span>Apply Balanced Redline</span>
              )}
            </button>
          </div>
        )}

        {/* Option A: Aggressive Protection */}
        {options.aggressive && (
          <div
            className={`p-4 rounded-xl border transition-all ${
              selectedClause.selected_redline === 'AGGRESSIVE'
                ? 'bg-indigo-950/40 border-indigo-500 shadow-md shadow-indigo-500/10'
                : 'bg-slate-950/60 border-slate-800 hover:border-slate-700'
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="font-bold text-xs text-indigo-300">Option A: Aggressive Protection</span>
              <span className="text-[11px] font-mono font-bold text-indigo-400">
                {options.aggressive.acceptance_prob}% Acceptance
              </span>
            </div>

            <p className="text-xs text-slate-300 mb-3 font-mono bg-slate-900/60 p-2.5 rounded-lg border border-slate-800">
              {options.aggressive.text}
            </p>

            <button
              onClick={() => handleApplyRedline('AGGRESSIVE')}
              disabled={applying === 'AGGRESSIVE' || selectedClause.selected_redline === 'AGGRESSIVE'}
              className="w-full py-1.5 rounded-lg bg-indigo-600/30 hover:bg-indigo-600 disabled:opacity-50 text-indigo-200 hover:text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-colors border border-indigo-500/30"
            >
              {selectedClause.selected_redline === 'AGGRESSIVE' ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Active Redline in Force</span>
                </>
              ) : (
                <span>Apply Aggressive Redline</span>
              )}
            </button>
          </div>
        )}

        {/* Option C: Safe Fallback */}
        {options.fallback && (
          <div
            className={`p-4 rounded-xl border transition-all ${
              selectedClause.selected_redline === 'FALLBACK'
                ? 'bg-cyan-950/40 border-cyan-500 shadow-md shadow-cyan-500/10'
                : 'bg-slate-950/60 border-slate-800 hover:border-slate-700'
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="font-bold text-xs text-cyan-300">Option C: Safe Fallback</span>
              <span className="text-[11px] font-mono font-bold text-cyan-400">
                {options.fallback.acceptance_prob}% Acceptance
              </span>
            </div>

            <p className="text-xs text-slate-300 mb-3 font-mono bg-slate-900/60 p-2.5 rounded-lg border border-slate-800">
              {options.fallback.text}
            </p>

            <button
              onClick={() => handleApplyRedline('FALLBACK')}
              disabled={applying === 'FALLBACK' || selectedClause.selected_redline === 'FALLBACK'}
              className="w-full py-1.5 rounded-lg bg-cyan-600/30 hover:bg-cyan-600 disabled:opacity-50 text-cyan-200 hover:text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-colors border border-cyan-500/30"
            >
              {selectedClause.selected_redline === 'FALLBACK' ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Active Redline in Force</span>
                </>
              ) : (
                <span>Apply Safe Fallback Redline</span>
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

