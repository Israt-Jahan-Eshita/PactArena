'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Shield, Sparkles, AlertTriangle, ArrowRight, Activity, GitFork, Cpu, Lock, FileCheck } from 'lucide-react';
import { api } from '@/lib/api';
import UploadDropzone from '@/components/UploadDropzone';

export default function HomePage() {
  const router = useRouter();
  const [contracts, setContracts] = useState<any[]>([]);
  const [loadingContracts, setLoadingContracts] = useState(true);

  useEffect(() => {
    loadContracts();
  }, []);

  const loadContracts = async () => {
    try {
      const res = await api.get('/api/contracts');
      setContracts(res.data || []);
    } catch (err) {
      console.warn('Could not fetch contracts list:', err);
    } finally {
      setLoadingContracts(false);
    }
  };

  const handleLaunchDemo = (contractId: string) => {
    router.push(`/contracts/${contractId}`);
  };

  return (
    <div className="space-y-8 pb-12">
      {/* Hero Header */}
      <div className="text-center space-y-3 pt-4">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-xs font-mono font-semibold">
          <Sparkles className="w-3.5 h-3.5 text-cyan-400 animate-spin" />
          <span>JusticeSphere AI ➔ ContractMind (Challenge #46)</span>
        </div>
        <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-white tracking-tight">
          Pre-Signature <span className="bg-gradient-to-r from-indigo-400 via-cyan-400 to-emerald-400 bg-clip-text text-transparent">Risk Topology & Negotiation</span> War-Room
        </h1>
        <p className="max-w-3xl mx-auto text-sm sm:text-base text-slate-400 leading-relaxed">
          Exposes multi-page circular deadlock traps, simulates worst-case cash-flow loss (E_worst) in &lt;1 ms, and generates balanced Pareto redlines via a 3-Agent Adversarial War-Room.
        </p>
        
        {/* Core Capabilities Pills */}
        <div className="flex flex-wrap items-center justify-center gap-2 pt-2 text-[11px] font-mono text-slate-300">
          <span className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-800 flex items-center gap-1.5">
            <GitFork className="w-3.5 h-3.5 text-indigo-400" />
            <span>NetworkX Cycle Detector</span>
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-800 flex items-center gap-1.5">
            <Activity className="w-3.5 h-3.5 text-emerald-400" />
            <span>500-Run Monte Carlo VaR</span>
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-800 flex items-center gap-1.5">
            <Cpu className="w-3.5 h-3.5 text-cyan-400" />
            <span>3-Agent Groq War-Room</span>
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-800 flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5 text-amber-400" />
            <span>Ethical PII Shield</span>
          </span>
        </div>
      </div>

      {/* 3 Pre-Loaded Trap Contracts for 1-Click Judge Demo */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Shield className="w-5 h-5 text-indigo-400" />
              <span>1-Click Trap Contracts (Instant Judge Demonstration)</span>
            </h2>
            <p className="text-xs text-slate-400">
              Pre-analyzed commercial contracts embedded with real-world deadlock traps and operational vulnerabilities.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Demo 1: US Enterprise SaaS MSA */}
          <div className="p-5 rounded-2xl bg-gradient-to-b from-slate-900/90 to-slate-950 border border-slate-800 hover:border-indigo-500/50 transition-all flex flex-col justify-between group shadow-xl">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 font-semibold uppercase">
                  Playbook: SAAS_VENDOR
                </span>
                <span className="text-[11px] font-mono font-bold text-rose-400 bg-rose-950/60 px-2 py-0.5 rounded border border-rose-500/30">
                  Risk: 88.5 / 100
                </span>
              </div>
              <h3 className="text-sm font-bold text-white group-hover:text-indigo-400 transition-colors">
                US Enterprise SaaS MSA
              </h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Contains a lethal 3-page Circular Deadlock Trap across Clause 3.1 (Payment conditioned on UAT), Annex B.4 (Unlimited revisions), and Clause 14.2 (5% weekly penalty).
              </p>
              <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800/80 text-[11px] font-mono text-rose-300">
                ⚠️ Deadlock Loop: <span className="text-white">3.1 ➔ Annex B.4 ➔ 14.2 ➔ 3.1</span>
              </div>
            </div>

            <button
              onClick={() => handleLaunchDemo('demo-us-saas-msa')}
              className="mt-4 w-full py-2 rounded-xl bg-indigo-600/20 hover:bg-indigo-600 text-indigo-300 hover:text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-all border border-indigo-500/30"
            >
              <span>Audit This Contract (1-Click)</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Demo 2: UK-BD NRB Cross-Border JV */}
          <div className="p-5 rounded-2xl bg-gradient-to-b from-slate-900/90 to-slate-950 border border-slate-800 hover:border-indigo-500/50 transition-all flex flex-col justify-between group shadow-xl">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 font-semibold uppercase">
                  Playbook: NRB_CROSS_BORDER
                </span>
                <span className="text-[11px] font-mono font-bold text-amber-400 bg-amber-950/60 px-2 py-0.5 rounded border border-amber-500/30">
                  Risk: 79.0 / 100
                </span>
              </div>
              <h3 className="text-sm font-bold text-white group-hover:text-indigo-400 transition-colors">
                UK-BD NRB Cross-Border JV & Investment
              </h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                High Court of England jurisdiction conflicting with Bangladesh Bank foreign exchange (FERA) dividend repatriation, plus unhedged currency devaluation shifts.
              </p>
              <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800/80 text-[11px] font-mono text-amber-300">
                ⚠️ Exposure: <span className="text-white">Unhedged BDT Spot Pegging</span>
              </div>
            </div>

            <button
              onClick={() => handleLaunchDemo('demo-nrb-cross-border-jv')}
              className="mt-4 w-full py-2 rounded-xl bg-indigo-600/20 hover:bg-indigo-600 text-indigo-300 hover:text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-all border border-indigo-500/30"
            >
              <span>Audit This Contract (1-Click)</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Demo 3: IT Agency SLA */}
          <div className="p-5 rounded-2xl bg-gradient-to-b from-slate-900/90 to-slate-950 border border-slate-800 hover:border-indigo-500/50 transition-all flex flex-col justify-between group shadow-xl">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 font-semibold uppercase">
                  Playbook: IT_EXPORTER
                </span>
                <span className="text-[11px] font-mono font-bold text-rose-400 bg-rose-950/60 px-2 py-0.5 rounded border border-rose-500/30">
                  Risk: 84.0 / 100
                </span>
              </div>
              <h3 className="text-sm font-bold text-white group-hover:text-indigo-400 transition-colors">
                IT Agency SLA (Impossible Bug Recovery)
              </h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Guarantees 4-hour Severity 1 bug resolution 24/7/365 with EUR 2,500/hr cash fines. MCP SLA Telemetry proves the engineering team's historical P90 resolution time is 9.5 hours!
              </p>
              <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800/80 text-[11px] font-mono text-cyan-300">
                ⚡ MCP Breach Alert: <span className="text-white">85.7% Inevitable Breach</span>
              </div>
            </div>

            <button
              onClick={() => handleLaunchDemo('demo-it-agency-sla')}
              className="mt-4 w-full py-2 rounded-xl bg-indigo-600/20 hover:bg-indigo-600 text-indigo-300 hover:text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-all border border-indigo-500/30"
            >
              <span>Audit This Contract (1-Click)</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Custom PDF Upload Dropzone */}
      <UploadDropzone />
    </div>
  );
}
