'use client';

import React from 'react';
import { AlertCircle, ShieldAlert, CheckCircle2, ChevronRight, FileText, ArrowRight } from 'lucide-react';

interface Clause {
  id: string;
  clause_number: string;
  page_number: number;
  cuad_category: string;
  original_text: string;
  risk_level: string;
  risk_score: number;
  agent_debate?: any;
  redline_options?: any;
  selected_redline: string;
}

interface ClauseViewerProps {
  clauses: Clause[];
  selectedClauseId: string | null;
  onSelectClause: (clause: Clause) => void;
  overallRiskScore: number;
}

export default function ClauseViewer({
  clauses,
  selectedClauseId,
  onSelectClause,
  overallRiskScore,
}: ClauseViewerProps) {
  const getRiskBadge = (level: string) => {
    switch (level?.toUpperCase()) {
      case 'CRITICAL':
        return 'bg-rose-950/60 text-rose-400 border-rose-500/40';
      case 'HIGH':
        return 'bg-amber-950/60 text-amber-400 border-amber-500/40';
      case 'MEDIUM':
        return 'bg-yellow-950/60 text-yellow-300 border-yellow-500/30';
      default:
        return 'bg-emerald-950/60 text-emerald-400 border-emerald-500/40';
    }
  };

  return (
    <div className="flex flex-col h-full bg-slate-900/60 border border-slate-800 rounded-2xl overflow-hidden backdrop-blur-sm">
      {/* Header with Dynamic Overall Risk Score Radial Gauge */}
      <div className="p-4 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
        <div>
          <h2 className="text-sm font-bold text-white flex items-center gap-2">
            <FileText className="w-4 h-4 text-indigo-400" />
            <span>Annotated Contract Clauses</span>
          </h2>
          <p className="text-[11px] text-slate-400">{clauses.length} Clauses Extracted & Mapped</p>
        </div>

        {/* Dynamic Risk Score Badge */}
        <div className="flex items-center gap-2 font-mono">
          <div className="text-right">
            <span className="text-[10px] text-slate-400 block uppercase">Overall Risk</span>
            <span
              className={`text-sm font-extrabold ${
                overallRiskScore > 75
                  ? 'text-rose-400'
                  : overallRiskScore > 50
                  ? 'text-amber-400'
                  : 'text-emerald-400'
              }`}
            >
              {overallRiskScore} / 100
            </span>
          </div>
          <div className="w-9 h-9 rounded-full bg-slate-900 border border-slate-700 flex items-center justify-center font-bold text-xs">
            {Math.round(overallRiskScore)}%
          </div>
        </div>
      </div>

      {/* Clauses List */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {clauses.map((cl) => {
          const isSelected = selectedClauseId === cl.id;
          const activeRedlineKey = (cl.selected_redline || 'balanced').toLowerCase();
          const hasRedline = cl.redline_options && cl.redline_options[activeRedlineKey];
          const redlineText = hasRedline ? cl.redline_options[activeRedlineKey]?.text : null;

          return (
            <div
              key={cl.id}
              onClick={() => onSelectClause(cl)}
              className={`p-4 rounded-xl border cursor-pointer transition-all ${
                isSelected
                  ? 'bg-indigo-950/40 border-indigo-500 shadow-md shadow-indigo-500/10'
                  : 'bg-slate-950/40 border-slate-800 hover:border-slate-700 hover:bg-slate-950/70'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2 font-mono text-[11px]">
                  <span className="font-bold text-white px-2 py-0.5 rounded bg-slate-900 border border-slate-800">
                    Clause {cl.clause_number}
                  </span>
                  <span className="text-slate-500">Page {cl.page_number}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span
                    className={`text-[10px] font-mono px-2 py-0.5 rounded font-bold border uppercase ${getRiskBadge(
                      cl.risk_level
                    )}`}
                  >
                    {cl.risk_level} ({Math.round(cl.risk_score)})
                  </span>
                  {cl.selected_redline !== 'ORIGINAL' && (
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                      Redlined ({cl.selected_redline})
                    </span>
                  )}
                </div>
              </div>

              <div className="text-[11px] font-semibold text-cyan-400 mb-1">
                CUAD Category: {cl.cuad_category}
              </div>

              {/* Original Clause Text */}
              <p
                className={`text-xs leading-relaxed transition-all ${
                  cl.selected_redline !== 'ORIGINAL'
                    ? 'line-through text-slate-500 opacity-60'
                    : 'text-slate-300'
                }`}
              >
                {cl.original_text}
              </p>

              {/* Inline Redline Morph preview if applied */}
              {cl.selected_redline !== 'ORIGINAL' && redlineText && (
                <div className="mt-2.5 p-2.5 rounded-lg bg-emerald-950/40 border border-emerald-500/30 text-emerald-200 text-xs">
                  <div className="flex items-center gap-1.5 font-bold text-[11px] text-emerald-300 mb-1">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Applied {cl.selected_redline} Redline:</span>
                  </div>
                  <p className="leading-relaxed">{redlineText}</p>
                </div>
              )}

              <div className="mt-3 flex items-center justify-between text-[11px] text-slate-400 pt-2 border-t border-slate-900">
                <span className="text-slate-500">Click to inspect 3-Agent debate</span>
                <ChevronRight className="w-3.5 h-3.5 text-indigo-400" />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

