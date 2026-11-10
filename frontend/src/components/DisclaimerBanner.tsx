'use client';

import React from 'react';
import { ShieldAlert, Lock } from 'lucide-react';

export default function DisclaimerBanner() {
  return (
    <aside aria-label="Ethical AI & Legal Disclaimer" className="w-full bg-gradient-to-r from-amber-950/80 via-slate-900/90 to-emerald-950/80 border-b border-amber-500/30 text-amber-200 text-xs px-4 py-2 flex items-center justify-between shadow-lg backdrop-blur-md sticky top-0 z-50">
      <div className="flex items-center gap-2 max-w-7xl mx-auto w-full">
        <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0 animate-pulse" />
        <span className="font-semibold text-amber-300">⚖️ Ethical AI & Legal Boundary:</span>
        <span className="text-slate-300 hidden sm:inline">
          PactArena AI is strictly an Operational & Financial Risk Simulation Tool (Decision-Support System), not a licensed law firm.
        </span>
        <div className="ml-auto flex items-center gap-2 text-emerald-400 font-mono text-[11px] bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-500/30 shrink-0">
          <Lock className="w-3 h-3" />
          <span>PII Shield Active (Auto-Masked)</span>
        </div>
      </div>
    </aside>
  );
}

