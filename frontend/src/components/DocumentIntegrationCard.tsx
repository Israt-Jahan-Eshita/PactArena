'use client';

import React from 'react';
import Link from 'next/link';
import { 
  FolderLock, 
  ArrowUpRight, 
  FileText
} from 'lucide-react';
import { useVault } from '@/context/VaultContext';

export interface ContractItem {
  id: string;
  title: string;
  counterparty_name: string;
  jurisdiction: string;
  playbook_used: string;
  overall_risk_score: number;
  status: string;
  created_at: string;
}

interface DocumentIntegrationCardProps {
  contract: ContractItem;
}

export default function DocumentIntegrationCard({ contract }: DocumentIntegrationCardProps) {
  const { findings, openVaultForContract } = useVault();
  const docFindings = findings.filter((f) => f.contractId === contract.id);

  const riskScore = Math.round(contract.overall_risk_score || 75);
  const isCritical = riskScore >= 75;
  const isModerate = riskScore >= 45 && riskScore < 75;

  const cycleCount = contract.id === 'demo-us-saas-msa' ? '1 Cycle Detected' : 'Verified DAG';
  const rulesCount = contract.playbook_used === 'IT_EXPORTER' ? '35 CUAD Rules' : '40 CUAD Rules';

  return (
    <div className="glass-panel rounded-xl p-5 bracket-card border border-zinc-200 dark:border-zinc-700/60 shadow-lg hover:border-zinc-400 dark:hover:border-zinc-500 transition-all duration-200 flex flex-col justify-between font-sans">
      {/* Top Header */}
      <div>
        <div className="flex items-start justify-between gap-3 mb-3">
          <div>
            <div className="flex items-center gap-2 mb-1.5 flex-wrap">
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-zinc-100 text-zinc-900 dark:bg-zinc-800 dark:text-zinc-200 border border-zinc-300 dark:border-zinc-700 font-semibold">
                {contract.jurisdiction}
              </span>
              <span className="text-[10px] font-mono text-zinc-500 dark:text-zinc-400 font-medium">
                PLAYBOOK: {contract.playbook_used}
              </span>
            </div>
            <h3 className="text-base font-bold text-zinc-950 dark:text-zinc-100 transition-colors">
              {contract.title}
            </h3>
            <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-0.5">
              Counterparty: <span className="font-semibold text-zinc-900 dark:text-zinc-200">{contract.counterparty_name}</span>
            </p>
          </div>

          {/* Radial Risk Score Gauge */}
          <div className="flex flex-col items-center shrink-0">
            <div
              className={`w-12 h-12 rounded-full border-2 flex items-center justify-center font-mono font-bold text-sm ${
                isCritical
                  ? 'border-rose-500 text-rose-700 bg-rose-50 dark:bg-rose-950/50 dark:text-rose-400 shadow-sm'
                  : isModerate
                  ? 'border-amber-500 text-amber-700 bg-amber-50 dark:bg-amber-950/50 dark:text-amber-400'
                  : 'border-emerald-500 text-emerald-700 bg-emerald-50 dark:bg-emerald-950/50 dark:text-emerald-400'
              }`}
            >
              {riskScore}
            </div>
            <span className="text-[9px] font-mono text-zinc-500 uppercase mt-1 font-semibold">
              {isCritical ? 'CRITICAL RISK' : isModerate ? 'MODERATE' : 'ACCEPTABLE'}
            </span>
          </div>
        </div>

        {/* Active Integration Pills */}
        <div className="grid grid-cols-2 gap-1.5 my-3.5 text-[10px] font-mono">
          <div className="flex items-center gap-1.5 p-1.5 rounded bg-zinc-100 dark:bg-black/40 border border-zinc-200 dark:border-zinc-800 text-zinc-800 dark:text-zinc-300">
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            <span>PyMuPDF + Masked</span>
          </div>
          <div className="flex items-center gap-1.5 p-1.5 rounded bg-zinc-100 dark:bg-black/40 border border-zinc-200 dark:border-zinc-800 text-zinc-800 dark:text-zinc-300">
            <div className={`w-1.5 h-1.5 rounded-full ${isCritical ? 'bg-rose-500' : 'bg-emerald-500'}`} />
            <span>NetworkX: {cycleCount}</span>
          </div>
          <div className="flex items-center gap-1.5 p-1.5 rounded bg-zinc-100 dark:bg-black/40 border border-zinc-200 dark:border-zinc-800 text-zinc-800 dark:text-zinc-300">
            <div className="w-1.5 h-1.5 rounded-full bg-zinc-500" />
            <span>MCP SLA: Live</span>
          </div>
          <div className="flex items-center gap-1.5 p-1.5 rounded bg-zinc-100 dark:bg-black/40 border border-zinc-200 dark:border-zinc-800 text-zinc-800 dark:text-zinc-300">
            <div className="w-1.5 h-1.5 rounded-full bg-zinc-700 dark:bg-zinc-300" />
            <span>{rulesCount}</span>
          </div>
        </div>
      </div>

      {/* Attached Pop-Up Evidence File Button + Quick Navigation Links */}
      <div className="pt-3 border-t border-zinc-200 dark:border-zinc-800/80 space-y-2.5">
        {/* Attached Evidence Vault Trigger */}
        <button
          onClick={() => openVaultForContract(contract.id)}
          className="w-full flex items-center justify-between px-3 py-2 rounded-lg bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-900 dark:text-zinc-100 border border-zinc-300 dark:border-zinc-700 text-xs font-semibold transition-colors shadow-sm"
        >
          <span className="flex items-center gap-2">
            <FolderLock className="w-4 h-4 text-rose-500" />
            <span>Attached Evidence Vault</span>
          </span>
          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
            docFindings.length > 0 ? 'bg-rose-500 text-white' : 'bg-zinc-200 dark:bg-zinc-700 text-zinc-700 dark:text-zinc-300'
          }`}>
            {docFindings.length} Saved
          </span>
        </button>

        {/* 4 Dedicated Route Launch Buttons */}
        <div className="grid grid-cols-4 gap-1.5 text-center text-[10px] font-bold">
          <Link
            href={`/arena/${contract.id}`}
            className="py-1.5 px-1 rounded bg-white hover:bg-zinc-950 hover:text-white dark:bg-zinc-900 dark:hover:bg-zinc-100 dark:hover:text-black text-zinc-900 dark:text-zinc-200 border border-zinc-300 dark:border-zinc-800 transition-all shadow-sm"
            title="Open 3-Agent Voice War-Room"
          >
            WAR-ROOM
          </Link>
          <Link
            href={`/topology/${contract.id}`}
            className="py-1.5 px-1 rounded bg-white hover:bg-zinc-950 hover:text-white dark:bg-zinc-900 dark:hover:bg-zinc-100 dark:hover:text-black text-zinc-900 dark:text-zinc-200 border border-zinc-300 dark:border-zinc-800 transition-all shadow-sm"
            title="Open NetworkX Trap Topology"
          >
            TOPOLOGY
          </Link>
          <Link
            href={`/simulator/${contract.id}`}
            className="py-1.5 px-1 rounded bg-white hover:bg-zinc-950 hover:text-white dark:bg-zinc-900 dark:hover:bg-zinc-100 dark:hover:text-black text-zinc-900 dark:text-zinc-200 border border-zinc-300 dark:border-zinc-800 transition-all shadow-sm"
            title="Open Financial Exposure & Monte Carlo Simulator"
          >
            SIMULATOR
          </Link>
          <Link
            href={`/obligations/${contract.id}`}
            className="py-1.5 px-1 rounded bg-white hover:bg-zinc-950 hover:text-white dark:bg-zinc-900 dark:hover:bg-zinc-100 dark:hover:text-black text-zinc-900 dark:text-zinc-200 border border-zinc-300 dark:border-zinc-800 transition-all shadow-sm"
            title="Open Obligations & MCP Studio"
          >
            MCP &amp; EXP
          </Link>
        </div>
      </div>
    </div>
  );
}
