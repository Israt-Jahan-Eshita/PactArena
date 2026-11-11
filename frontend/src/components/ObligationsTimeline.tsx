'use client';

import React, { useState } from 'react';
import { Calendar, Download, FileJson, FileText, Clock, AlertTriangle } from 'lucide-react';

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
    <div className="space-y-5 p-5 overflow-y-auto h-full text-xs font-sans">
      {/* 1-Click Export Bar */}
      <div className="glass-panel p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 space-y-3 shadow-sm">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Download className="w-4 h-4 text-zinc-700 dark:text-zinc-300" />
            <h3 className="font-bold text-zinc-950 dark:text-zinc-100 text-xs">ContractMind Export Deliverables</h3>
          </div>
          <span className="text-[10px] font-mono font-bold text-zinc-900 dark:text-zinc-200 bg-zinc-100 dark:bg-zinc-800 px-2 py-0.5 rounded border border-zinc-300 dark:border-zinc-700">
            Instant RFC-5545 &amp; JSON
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {/* Download JSON */}
          <button
            onClick={() => handleDownload('json')}
            disabled={downloading === 'json'}
            className="p-2.5 rounded-lg bg-white hover:bg-zinc-100 dark:bg-zinc-900 dark:hover:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-zinc-200 font-bold text-xs flex items-center justify-center gap-2 transition-all shadow-sm"
          >
            <FileJson className="w-4 h-4 text-zinc-700 dark:text-zinc-300" />
            <span>Download Structured JSON</span>
          </button>

          {/* Download .ics */}
          <button
            onClick={() => handleDownload('ics')}
            disabled={downloading === 'ics'}
            className="p-2.5 rounded-lg bg-white hover:bg-zinc-100 dark:bg-zinc-900 dark:hover:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-zinc-200 font-bold text-xs flex items-center justify-center gap-2 transition-all shadow-sm"
          >
            <Calendar className="w-4 h-4 text-zinc-700 dark:text-zinc-300" />
            <span>Download .ics Calendar</span>
          </button>

          {/* Export Markdown */}
          <button
            onClick={() => handleDownload('markdown')}
            disabled={downloading === 'markdown'}
            className="p-2.5 rounded-lg bg-black hover:bg-zinc-800 dark:bg-white dark:hover:bg-zinc-200 text-white dark:text-black font-bold text-xs flex items-center justify-center gap-2 transition-all shadow-md"
          >
            <FileText className="w-4 h-4" />
            <span>Export Redlines (.MD)</span>
          </button>
        </div>
      </div>

      {/* Chronological Obligations Timeline */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <span className="font-bold text-zinc-950 dark:text-zinc-100 text-xs flex items-center gap-1.5">
            <Clock className="w-4 h-4 text-zinc-700 dark:text-zinc-300" />
            <span>Chronological Deliverable &amp; Payment Milestones</span>
          </span>
          <span className="text-[11px] font-mono text-zinc-500 font-semibold">{obligations.length} Tracked</span>
        </div>

        <div className="relative border-l-2 border-zinc-300 dark:border-zinc-700 ml-3.5 space-y-4 py-2">
          {obligations.map((ob, idx) => {
            const isVendor = ob.party === 'VENDOR';
            return (
              <div key={idx} className="relative pl-6">
                {/* Timeline Dot */}
                <div
                  className={`absolute -left-[9px] top-1.5 w-4 h-4 rounded-full border-2 flex items-center justify-center bg-white dark:bg-zinc-950 ${
                    isVendor ? 'border-black dark:border-white' : 'border-zinc-500 dark:border-zinc-400'
                  }`}
                >
                  <div
                    className={`w-1.5 h-1.5 rounded-full ${isVendor ? 'bg-black dark:bg-white' : 'bg-zinc-500 dark:bg-zinc-400'}`}
                  />
                </div>

                {/* Obligation Card */}
                <div className="glass-panel p-3.5 rounded-xl border border-zinc-200 dark:border-zinc-800 space-y-1.5 shadow-sm">
                  <div className="flex items-center justify-between font-mono text-[11px]">
                    <span
                      className={`font-bold px-2 py-0.5 rounded text-[10px] uppercase shadow-sm ${
                        isVendor
                          ? 'bg-black text-white dark:bg-white dark:text-black'
                          : 'bg-white text-zinc-900 border border-zinc-400 dark:bg-zinc-800 dark:text-zinc-200 dark:border-zinc-700'
                      }`}
                    >
                      {ob.party} OBLIGATION
                    </span>
                    <span className="text-zinc-600 dark:text-zinc-400 font-semibold">Day {ob.due_days_from_start} from Effective Date</span>
                  </div>

                  <h4 className="text-xs font-bold text-zinc-950 dark:text-zinc-100">{ob.obligation_title}</h4>

                  {ob.penalty_trigger && (
                    <div className="text-[11px] text-rose-600 dark:text-rose-400 font-mono font-semibold flex items-center gap-1.5 pt-1">
                      <AlertTriangle className="w-3.5 h-3.5 text-rose-500 shrink-0" />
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
