'use client';

import React, { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { 
  TrendingDown, 
  FolderLock, 
  ArrowRight
} from 'lucide-react';
import { api } from '@/lib/api';
import FinancialSimulator from '@/components/FinancialSimulator';
import { useVault } from '@/context/VaultContext';

export default function SimulatorPage() {
  const params = useParams();
  const contractId = (params?.id as string) || 'demo-us-saas-msa';

  const [contract, setContract] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const { saveFinding, setActiveVaultContractId, openVaultForContract, findings } = useVault();

  useEffect(() => {
    setActiveVaultContractId(contractId);
    const fetchContract = async () => {
      try {
        setLoading(true);
        const res = await api.get(`/api/contracts/${contractId}`);
        setContract(res.data);
      } catch (err) {
        console.error('Failed to load simulator data:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchContract();
  }, [contractId]);

  if (loading || !contract) {
    return (
      <div className="min-h-screen flex items-center justify-center font-sans text-xs text-zinc-500 dark:text-zinc-400">
        Loading 60 FPS Financial Simulator...
      </div>
    );
  }

  const extractedParams = contract.extracted_parameters || {
    V: 150000,
    r: 0.05 / 7.0,
    t_grace: 0,
    L_cap: 0,
    W_unpaid: 45000,
    P_sla: 10000,
  };

  const handleSaveSnapshotToVault = () => {
    saveFinding({
      contractId,
      type: 'financial',
      title: `Financial Stress-Test: $${extractedParams.V?.toLocaleString()} Exposure`,
      category: 'Uncapped Consequential Damages',
      severity: 'CRITICAL',
      content: `Estimated deterministic worst-case exposure with 14-day delay and 15% scope creep exceeds $${(extractedParams.V * 1.5).toLocaleString()} without cap.`,
      recommendation: 'Cap total late delivery damages to 1.0x contract value ($150,000) and establish 10-day deemed UAT acceptance.',
    });
    alert('Financial exposure finding saved to Document Pop-Up Evidence File!');
  };

  const docFindings = findings.filter((f) => f.contractId === contractId);

  return (
    <div className="relative min-h-screen pt-8 pb-32 px-4 sm:px-6 max-w-[1600px] mx-auto z-20 font-sans">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6 pb-4 border-b border-zinc-200 dark:border-zinc-800">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[10px] font-mono tracking-widest text-zinc-500 uppercase font-semibold">
              FINANCIAL STRESS &amp; MONTE CARLO
            </span>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 border border-zinc-300 dark:border-zinc-700 font-bold">
              SUB-MILLISECOND MATH
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-zinc-950 dark:text-zinc-100 uppercase tracking-tight">
            {contract.title} · Cash-Flow Liabilities
          </h1>
          <p className="text-xs text-zinc-600 dark:text-zinc-400 font-medium">
            Contract Value: <span className="text-zinc-950 dark:text-zinc-100 font-bold">${extractedParams.V.toLocaleString()}</span> · Daily Penalty Rate:{' '}
            <span className="text-rose-600 dark:text-rose-400 font-bold">{(extractedParams.r * 100).toFixed(2)}%</span>
          </p>
        </div>

        {/* Global Action Links */}
        <div className="flex items-center gap-2.5">
          <button
            onClick={handleSaveSnapshotToVault}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/80 dark:hover:bg-rose-900 border border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-bold transition-colors shadow-sm"
          >
            <TrendingDown className="w-3.5 h-3.5" />
            <span>Save Stress-Test to Vault</span>
          </button>
          <button
            onClick={() => openVaultForContract(contractId)}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white hover:bg-zinc-100 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-900 dark:text-zinc-200 border border-zinc-300 dark:border-zinc-700 text-xs font-semibold transition-colors shadow-sm"
          >
            <FolderLock className="w-3.5 h-3.5 text-rose-500" />
            <span>Document Vault ({docFindings.length})</span>
          </button>
          <Link
            href={`/arena/${contractId}`}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-zinc-100 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-900 dark:text-zinc-200 text-xs font-semibold border border-zinc-300 dark:border-zinc-700 transition-colors shadow-sm"
          >
            <span>War-Room</span>
          </Link>
          <Link
            href={`/topology/${contractId}`}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-black hover:bg-zinc-800 dark:bg-white dark:hover:bg-zinc-200 text-white dark:text-black text-xs font-bold transition-all shadow-md"
          >
            <span>View Topology</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* Main Simulator Component Host */}
      <div className="glass-panel rounded-xl p-4 bracket-card border border-zinc-200 dark:border-zinc-700/60 shadow-xl min-h-[75vh]">
        <FinancialSimulator contractId={contractId} baseParams={extractedParams} />
      </div>
    </div>
  );
}
