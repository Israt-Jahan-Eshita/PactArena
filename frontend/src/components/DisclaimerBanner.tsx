'use client';

import React from 'react';
import { Lock, Scale } from 'lucide-react';

export default function DisclaimerBanner() {
  return (
    <aside 
      data-disclaimer-banner="true"
      aria-label="Ethical Legal Disclaimer" 
      className="w-full border-b border-zinc-200 dark:border-zinc-800 text-xs px-4 py-1.5 flex items-center justify-between shadow-sm backdrop-blur-md sticky top-0 z-30 text-[11px] font-mono transition-colors"
      style={{ background: 'var(--bg-elevated)' }}
    >
      <div className="flex items-center gap-2 max-w-[1600px] mx-auto w-full">
        <Scale className="w-3.5 h-3.5 text-zinc-500 dark:text-zinc-400 shrink-0" />
        <span className="font-bold text-zinc-900 dark:text-zinc-100 uppercase">[LEGAL BOUNDARY]:</span>
        <span className="text-zinc-600 dark:text-zinc-400 hidden sm:inline">
          PactArena is strictly an Operational &amp; Financial Risk Simulation Tool (Decision-Support System), not a licensed law firm.
        </span>
        <div className="ml-auto flex items-center gap-1.5 font-mono text-[10px] px-2 py-0.5 rounded border shrink-0 bg-emerald-50 text-emerald-800 border-emerald-300 dark:bg-emerald-950/80 dark:text-emerald-300 dark:border-emerald-800 transition-colors">
          <Lock className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
          <span>PII Shield Active (Auto-Masked)</span>
        </div>
      </div>
    </aside>
  );
}
