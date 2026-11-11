'use client';

import React, { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { 
  FolderLock, 
  ArrowRight, 
  ShieldAlert
} from 'lucide-react';
import { api } from '@/lib/api';
import TrapGraphFlow from '@/components/TrapGraphFlow';
import { useVault } from '@/context/VaultContext';

export default function TopologyPage() {
  const params = useParams();
  const contractId = (params?.id as string) || 'demo-us-saas-msa';

  const [contract, setContract] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [selectedClause, setSelectedClause] = useState<any>(null);

  // Filters
  const [viewMode, setViewMode] = useState<'ALL' | 'CYCLES' | 'DOMINO'>('ALL');
  const [severityFilter, setSeverityFilter] = useState('ALL');

  const { saveFinding, setActiveVaultContractId, openVaultForContract, findings } = useVault();

  useEffect(() => {
    setActiveVaultContractId(contractId);
    const fetchContract = async () => {
      try {
        setLoading(true);
        const res = await api.get(`/api/contracts/${contractId}`);
        setContract(res.data);
        if (res.data.clauses && res.data.clauses.length > 0) {
          const cycleClause = res.data.clauses.find((c: any) => c.risk_level === 'CRITICAL');
          setSelectedClause(cycleClause || res.data.clauses[0]);
        }
      } catch (err) {
        console.error('Failed to fetch topology:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchContract();
  }, [contractId]);

  if (loading || !contract) {
    return (
      <div className="min-h-screen flex items-center justify-center font-sans text-xs text-zinc-500 dark:text-zinc-400">
        Loading NetworkX Directed Topology Graph...
      </div>
    );
  }

  const topology = contract.graph_topology || contract.topology || {
    nodes: [],
    edges: [],
    detected_cycles: [],
    has_circular_deadlock: true,
    domino_chain: [],
  };

  // Filter nodes & edges according to viewMode & severityFilter
  let displayTopology = { ...topology };

  if (viewMode === 'CYCLES') {
    const cycleList = topology.detected_cycles?.flat() || ['3.1', '14.2', 'Annex B.4'];
    const cycleSet = new Set(cycleList.map(String));
    const matchedNodes = (topology.nodes || []).filter((n: any) =>
      cycleSet.has(String(n.id)) ||
      cycleSet.has(String(n.data?.clause_number)) ||
      Boolean(n.data?.is_in_cycle)
    );
    const finalCycleNodes = matchedNodes.length > 0 ? matchedNodes : (topology.nodes || []);
    const cycleNodeIds = new Set(finalCycleNodes.map((n: any) => String(n.id)));

    displayTopology = {
      ...topology,
      nodes: finalCycleNodes,
      edges: (topology.edges || []).filter((e: any) =>
        e.data?.is_in_cycle ||
        e.animated ||
        (cycleNodeIds.has(String(e.source)) && cycleNodeIds.has(String(e.target)))
      ),
    };
  } else if (viewMode === 'DOMINO') {
    const rawDominoList = topology.domino_chain && topology.domino_chain.length > 0
      ? topology.domino_chain
      : ['3.1', '6.1', '14.2'];
    const dominoSet = new Set(rawDominoList.map(String));

    const matchedNodes = (topology.nodes || []).filter((n: any) =>
      dominoSet.has(String(n.id)) ||
      dominoSet.has(String(n.data?.clause_number))
    );
    const finalDominoNodes = matchedNodes.length > 0 ? matchedNodes : (topology.nodes || []).slice(0, 3);
    const dominoNodeIds = new Set(finalDominoNodes.map((n: any) => String(n.id)));

    displayTopology = {
      ...topology,
      nodes: finalDominoNodes,
      edges: (topology.edges || []).filter((e: any) =>
        dominoNodeIds.has(String(e.source)) && dominoNodeIds.has(String(e.target))
      ),
    };
  }

  if (severityFilter !== 'ALL') {
    displayTopology = {
      ...displayTopology,
      nodes: (displayTopology.nodes || []).filter((n: any) => n.data?.risk_level === severityFilter),
    };
  }

  const handleNodeClick = (clauseNumber: string) => {
    const matched = contract.clauses?.find(
      (c: any) => String(c.clause_number).toLowerCase() === String(clauseNumber).toLowerCase()
    );
    if (matched) {
      setSelectedClause(matched);
    }
  };

  const handleSaveTrapToVault = () => {
    if (!selectedClause) return;
    saveFinding({
      contractId,
      type: 'trap',
      title: `Topology Deadlock: Clause ${selectedClause.clause_number}`,
      category: selectedClause.cuad_category,
      severity: 'CRITICAL',
      content: selectedClause.original_text,
      recommendation: 'Break circular deadlock via nx.condensation DAG redline.',
    });
    alert('Deadlock trap saved to Document Pop-Up Evidence File!');
  };

  const docFindings = findings.filter((f) => f.contractId === contractId);

  return (
    <div className="relative min-h-screen pt-8 pb-32 px-4 sm:px-6 max-w-[1600px] mx-auto z-20 font-sans">
      {/* Top Header - Zero index numbers */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6 pb-4 border-b border-zinc-200 dark:border-zinc-800">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-semibold px-2 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-200 border border-zinc-300 dark:border-zinc-700 font-mono">
              CIRCULAR DEADLOCK DETECTED
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-zinc-950 dark:text-zinc-100 uppercase tracking-tight">
            {contract.title} · Cross-Clause Traps
          </h1>
          <p className="text-xs text-zinc-600 dark:text-zinc-400 font-medium">
            Detected Cycles: <span className="text-rose-600 font-bold">{topology.detected_cycles?.length || 1}</span> · Longest Domino Chain:{' '}
            <span className="text-zinc-900 dark:text-zinc-200 font-bold">{topology.domino_chain?.length || 3} hops</span>
          </p>
        </div>

        {/* Global Action Links */}
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => openVaultForContract(contractId)}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white dark:bg-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-700 text-zinc-900 dark:text-zinc-200 border border-zinc-300 dark:border-zinc-700 text-xs font-semibold transition-colors shadow-sm"
          >
            <FolderLock className="w-3.5 h-3.5 text-rose-500" />
            <span>Document Vault ({docFindings.length})</span>
          </button>
          <Link
            href={`/arena/${contractId}`}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-700 text-zinc-900 dark:text-zinc-200 text-xs font-semibold border border-zinc-300 dark:border-zinc-700 transition-colors shadow-sm"
          >
            <span>War-Room</span>
          </Link>
          <Link
            href={`/simulator/${contractId}`}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-black hover:bg-zinc-800 dark:bg-white dark:hover:bg-zinc-200 text-white dark:text-black text-xs font-bold transition-all shadow-md"
          >
            <span>Financial Simulator</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="glass-panel rounded-xl p-3 mb-6 border border-zinc-200 dark:border-zinc-700/60 shadow-md flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2">
          <span className="text-zinc-500 uppercase text-[10px] font-mono">ISOLATION:</span>
          {(['ALL', 'CYCLES', 'DOMINO'] as const).map((mode) => (
            <button
              key={mode}
              onClick={() => setViewMode(mode)}
              className={`px-3 py-1 rounded-md text-xs font-bold transition-all ${
                viewMode === mode
                  ? 'bg-black text-white dark:bg-white dark:text-black shadow-sm'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-black dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800/60'
              }`}
            >
              {mode === 'ALL' ? 'ALL NODES' : mode === 'CYCLES' ? 'CIRCULAR CYCLES' : 'DOMINO CHAIN'}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <span className="text-zinc-500 uppercase text-[10px] font-mono">SEVERITY:</span>
          {['ALL', 'CRITICAL', 'HIGH', 'SAFE'].map((sev) => (
            <button
              key={sev}
              onClick={() => setSeverityFilter(sev)}
              className={`px-2.5 py-1 rounded-md text-xs font-bold transition-all ${
                severityFilter === sev
                  ? 'bg-black text-white dark:bg-white dark:text-black shadow-sm'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-black dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800/60'
              }`}
            >
              {sev}
            </button>
          ))}
        </div>
      </div>

      {/* Main Viewport Grid: 8 Cols Graph Flow + 4 Cols Inspection Card */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Graph Canvas */}
        <div className="lg:col-span-8 glass-panel rounded-xl p-2 bracket-card border border-zinc-200 dark:border-zinc-700/60 shadow-xl overflow-hidden h-[76vh]">
          <TrapGraphFlow
            topology={displayTopology}
            onNodeClick={handleNodeClick}
          />
        </div>

        {/* Right Inspection Card */}
        <div className="lg:col-span-4 glass-panel rounded-xl p-5 bracket-card border border-zinc-200 dark:border-zinc-700/60 shadow-xl flex flex-col justify-between h-[76vh]">
          <div>
            <div className="pb-3 mb-4 border-b border-zinc-200 dark:border-zinc-800">
              <span className="text-[10px] font-mono tracking-widest text-zinc-500 uppercase font-semibold">
                NODE INSPECTION &amp; DOMINO PATH
              </span>
              <h3 className="text-base font-bold text-zinc-950 dark:text-zinc-100 mt-1 flex items-center justify-between">
                <span>Clause {selectedClause?.clause_number || '3.1'}</span>
                <span
                  className={`text-[10px] font-mono px-2 py-0.5 rounded font-bold ${
                    selectedClause?.risk_level === 'CRITICAL'
                      ? 'bg-rose-100 text-rose-800 dark:bg-rose-900/80 dark:text-rose-300'
                      : 'bg-zinc-200 text-zinc-800 dark:bg-zinc-800 dark:text-zinc-300'
                  }`}
                >
                  {selectedClause?.risk_level || 'CRITICAL'}
                </span>
              </h3>
              <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-0.5 font-medium">
                {selectedClause?.cuad_category || 'Limitation of Liability'}
              </p>
            </div>

            {/* Original Text Excerpt */}
            <div className="mb-4">
              <span className="text-[10px] font-mono text-zinc-500 uppercase block mb-1.5 font-semibold">
                CONTRACT EXCERPT:
              </span>
              <p className="text-xs text-zinc-800 dark:text-zinc-200 leading-relaxed bg-zinc-100 dark:bg-black/40 p-3 rounded-lg border border-zinc-200 dark:border-zinc-800 font-mono text-[11px]">
                {selectedClause?.original_text ||
                  'Payment is subject to Client UAT sign-off. If client delays revisions, 5% weekly delay penalty accrues without limitation.'}
              </p>
            </div>

            {/* Trap Mechanism Explanation */}
            <div className="p-3.5 rounded-lg border border-rose-300 dark:border-rose-900/60 bg-rose-50/80 dark:bg-rose-950/20 text-xs space-y-1.5 mb-4">
              <div className="flex items-center gap-1.5 text-rose-700 dark:text-rose-400 font-bold">
                <ShieldAlert className="w-4 h-4" />
                <span>CIRCULAR DEADLOCK MECHANISM</span>
              </div>
              <p className="text-[11px] text-zinc-700 dark:text-zinc-300 leading-relaxed font-sans font-medium">
                Clause 3.1 ties milestone payment to subjective UAT approval &rarr; Annex B.4 allows infinite revision requests &rarr; Clause 14.2 charges liquidated delay damages. Vendor cannot trigger payment or exit penalty loop.
              </p>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="pt-4 border-t border-zinc-200 dark:border-zinc-800 space-y-2">
            <button
              onClick={handleSaveTrapToVault}
              className="w-full py-2.5 px-3 rounded-lg bg-rose-600 hover:bg-rose-500 text-white border border-rose-700 text-xs font-bold transition-colors flex items-center justify-center gap-2 shadow-md"
            >
              <FolderLock className="w-3.5 h-3.5" />
              <span>Save Deadlock Trap to Doc Vault</span>
            </button>

            <Link
              href={`/arena/${contractId}`}
              className="w-full py-2.5 px-3 rounded-lg bg-black hover:bg-zinc-800 dark:bg-white dark:hover:bg-zinc-200 text-white dark:text-black text-xs font-bold transition-colors flex items-center justify-center gap-2 shadow-md"
            >
              <span>Convene 3-Agent Redline Debate</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
