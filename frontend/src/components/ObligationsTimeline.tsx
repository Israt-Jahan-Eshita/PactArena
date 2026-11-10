'use client';

import React, { useState } from 'react';
import { Calendar, Download, FileJson, FileText, CheckCircle2, Clock, AlertTriangle } from 'lucide-react';

interface Obligation {
  id?: string;
  party: string;
  obligation_title: string;
  due_days_from_start: number;
  recurring_cycle?: string;
  penalty_trigger?: string;
}

interface ObligationsTimelineProps {
  contractId: string;
  obligations: Obligation[];
}

export default function ObligationsTimeline({
  contractId,
  obligations,
}: ObligationsTimelineProps) {
  const [downloading, setDownloading] = useState<string | null>(null);

  const handleDownload = async (type: 'json' | 'ics' | 'markdown') => {
    setDownloading(type);
    try {
      const endpoint =
        type === 'json'
          ? `/api/contracts/${contractId}/export-json`
          : type === 'ics'
          ? `/api/contracts/${contractId}/export-ics`
          : `/api/contracts/${contractId}/export-markdown`;

      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'}${endpoint}`);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download =
        type === 'json'
          ? `pactarena_obligations_${contractId}.json`
          : type === 'ics'
          ? `pactarena_milestones_${contractId}.ics`
          : `pactarena_redlines_${contractId}.md`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (err) {
      console.error('Download error:', err);
    } finally {
      setDownloading(null);
    }
  };

  return (
    <div className="space-y-5 p-5 overflow-y-auto h-full text-xs">
      {/* 1-Click Export Bar */}
      <div className="p-4 rounded-xl bg-gradient-to-r from-indigo-950/60 via-slate-950 to-emerald-950/60 border border-indigo-500/30 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Download className="w-4 h-4 text-cyan-400" />
            <h3 className="font-bold text-white text-xs">ContractMind Export Deliverables</h3>
          </div>
          <span className="text-[10px] font-mono text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-500/30">
            Instant RFC-5545 & JSON
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {/* Download JSON */}
          <button
            onClick={() => handleDownload('json')}
            disabled={downloading === 'json'}
            className="p-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 font-bold text-xs flex items-center justify-center gap-2 transition-all"
          >
            <FileJson className="w-4 h-4 text-cyan-400" />
            <span>Download Structured JSON</span>
          </button>

          {/* Download .ics */}
          <button
            onClick={() => handleDownload('ics')}
            disabled={downloading === 'ics'}
            className="p-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 font-bold text-xs flex items-center justify-center gap-2 transition-all"
          >
            <Calendar className="w-4 h-4 text-emerald-400" />
            <span>Download .ics Calendar</span>
          </button>

          {/* Export Markdown */}
          <button
            onClick={() => handleDownload('markdown')}
            disabled={downloading === 'markdown'}
            className="p-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 font-bold text-xs flex items-center justify-center gap-2 transition-all"
          >
            <FileText className="w-4 h-4 text-indigo-400" />
            <span>Export Redlines (Markdown)</span>
          </button>
        </div>
      </div>

      {/* Chronological Obligations Timeline */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <span className="font-bold text-white text-xs flex items-center gap-1.5">
            <Clock className="w-4 h-4 text-indigo-400" />
            <span>Chronological Deliverable & Payment Milestones</span>
          </span>
          <span className="text-[11px] font-mono text-slate-400">{obligations.length} Tracked</span>
        </div>

        <div className="relative border-l-2 border-slate-800 ml-3.5 space-y-4 py-2">
          {obligations.map((ob, idx) => {
            const isVendor = ob.party === 'VENDOR';
            return (
              <div key={idx} className="relative pl-6">
                {/* Timeline Dot */}
                <div
                  className={`absolute -left-[9px] top-1.5 w-4 h-4 rounded-full border-2 flex items-center justify-center bg-slate-950 ${
                    isVendor ? 'border-cyan-400' : 'border-emerald-400'
                  }`}
                >
                  <div
                    className={`w-1.5 h-1.5 rounded-full ${isVendor ? 'bg-cyan-400' : 'bg-emerald-400'}`}
                  />
                </div>

                {/* Obligation Card */}
                <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5">
                  <div className="flex items-center justify-between font-mono text-[11px]">
                    <span
                      className={`font-bold px-2 py-0.5 rounded border text-[10px] uppercase ${
                        isVendor
                          ? 'bg-cyan-950/60 text-cyan-400 border-cyan-500/30'
                          : 'bg-emerald-950/60 text-emerald-400 border-emerald-500/30'
                      }`}
                    >
                      {ob.party} OBLIGATION
                    </span>
                    <span className="text-slate-400">Day {ob.due_days_from_start} from Effective Date</span>
                  </div>

                  <h4 className="text-xs font-bold text-white">{ob.obligation_title}</h4>

                  {ob.penalty_trigger && (
                    <div className="text-[11px] text-amber-300/90 flex items-center gap-1.5 pt-1">
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                      <span>Penalty Trigger: {ob.penalty_trigger}</span>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

