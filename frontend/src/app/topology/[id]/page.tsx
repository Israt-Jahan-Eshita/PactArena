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

  // Dynamic filter state (ALL, HIGH, SAFE, DOMINO CHAIN)
  const [activeFilter, setActiveFilter] = useState<'ALL' | 'HIGH' | 'SAFE' | 'DOMINO_CHAIN'>('ALL');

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

  // Truly Dynamic Graph Filtering for ALL, HIGH, SAFE, and DOMINO CHAIN
  const allNodes = topology.nodes || [];
  const allEdges = topology.edges || [];

  let filteredNodes = allNodes;
  let filteredEdges = allEdges;

  if (activeFilter === 'HIGH') {
    filteredNodes = allNodes.filter((n: any) => {
      const rLevel = String(n.data?.risk_level || '').toUpperCase();
      const rScore = Number(n.data?.risk_score || 0);
      return rLevel === 'CRITICAL' || rLevel === 'HIGH' || rScore >= 60 || Boolean(n.data?.is_in_cycle);
    });
    const validIds = new Set(filteredNodes.map((n: any) => String(n.id)));
    filteredEdges = allEdges.filter((e: any) => validIds.has(String(e.source)) && validIds.has(String(e.target)));
  } else if (activeFilter === 'SAFE') {
    filteredNodes = allNodes.filter((n: any) => {
      const rLevel = String(n.data?.risk_level || '').toUpperCase();
      const rScore = Number(n.data?.risk_score || 0);
      const isRedlined = Boolean(n.data?.selected_redline && n.data?.selected_redline !== 'ORIGINAL');
      return rLevel === 'SAFE' || rLevel === 'LOW' || rScore < 40 || isRedlined;
    });
    if (filteredNodes.length === 0 && allNodes.length > 0) {
      filteredNodes = allNodes.filter((n: any) => !Boolean(n.data?.is_in_cycle));
    }
    const validIds = new Set(filteredNodes.map((n: any) => String(n.id)));
    filteredEdges = allEdges.filter((e: any) => validIds.has(String(e.source)) && validIds.has(String(e.target)));
  } else if (activeFilter === 'DOMINO_CHAIN') {
    const rawDominoList = topology.domino_chain && topology.domino_chain.length > 0
      ? topology.domino_chain
      : ['3.1', 'Annex B.4', '14.2'];
    const dominoSet = new Set(rawDominoList.map((x: any) => String(x).toLowerCase()));

    filteredNodes = allNodes.filter((n: any) => {
      const cNum = String(n.data?.clause_number || n.id).toLowerCase();
      return dominoSet.has(cNum) || Boolean(n.data?.is_in_cycle);
    });
    if (filteredNodes.length === 0 && allNodes.length > 0) {
      filteredNodes = allNodes.slice(0, 3);
    }
    const dominoNodeIds = new Set(filteredNodes.map((n: any) => String(n.id)));
    filteredEdges = allEdges.filter((e: any) =>
      (dominoNodeIds.has(String(e.source)) && dominoNodeIds.has(String(e.target))) || e.data?.is_in_cycle || e.animated
    );
  }

  const displayTopology = {
    ...topology,
    nodes: filteredNodes,
    edges: filteredEdges,
  };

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

  const isSelectedMitigated = Boolean(
    selectedClause?.selected_redline && selectedClause.selected_redline !== 'ORIGINAL'
  );
  const selectedRedlineKey = String(selectedClause?.selected_redline || '').toLowerCase();
  const activeRedlineText = isSelectedMitigated
    ? typeof selectedClause?.redline_options?.[selectedRedlineKey] === 'string'
      ? selectedClause.redline_options[selectedRedlineKey]
      : selectedClause?.redline_options?.[selectedRedlineKey]?.text ||
        `Amended under Option ${selectedClause.selected_redline} bilateral Pareto compromise.`
    : null;

  // Dynamically compute trap mechanism explanation for the selected clause & contract topology
  const dynamicTrapMechanism = (() => {
    const cNum = String(selectedClause?.clause_number || '');
    const connectedEdges = allEdges.filter(
      (e: any) => String(e.source) === cNum || String(e.target) === cNum
    );
    const edgeExplanations = connectedEdges
      .map((e: any) => e.data?.trap_explanation)
      .filter(Boolean);

    if (isSelectedMitigated) {
      return `Deadlock trap mitigated via ${selectedClause.selected_redline} redline on Clause ${cNum} (${selectedClause.cuad_category}). Cross-clause penalty escalation across ${
        connectedEdges.length > 0
          ? connectedEdges.map((e: any) => `Clause ${e.source} → Clause ${e.target}`).join(', ')
          : 'connected clauses'
      } has been neutralized.`;
    }
    if (edgeExplanations.length > 0) {
      return edgeExplanations.join(' → ');
    }
    if (topology.detected_cycles && topology.detected_cycles.length > 0) {
      const cycleChain = topology.detected_cycles[0].map((id: string) => `Clause ${id}`).join(' → ');
      return `Circular dependency detected across ${cycleChain}: Clause ${cNum} (${selectedClause?.cuad_category || 'Commercial Provision'}) interacts with linked obligations in ${contract.title}, creating compounding operational and financial exposure.`;
    }
    if (connectedEdges.length > 0) {
      return `Clause ${cNum} (${selectedClause?.cuad_category}) is linked via ${connectedEdges
        .map((e: any) => `Clause ${e.source} → Clause ${e.target} (${e.label || 'CROSS_REFERENCE'})`)
        .join(', ')}.`;
    }
    return `Clause ${cNum} (${selectedClause?.cuad_category || 'General Provision'}) operates as an independent node in ${contract.title} with ${selectedClause?.risk_level || 'MODERATE'} standalone risk (${selectedClause?.risk_score || 50}/100).`;
  })();

  return (
    <div className="relative min-h-screen pt-8 pb-32 px-4 sm:px-6 max-w-[1600px] mx-auto z-20 font-sans">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6 pb-4 border-b border-zinc-200 dark:border-zinc-800">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-semibold px-2 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-200 border border-zinc-300 dark:border-zinc-700 font-mono">
              {topology.has_circular_deadlock ? 'CIRCULAR DEADLOCK DETECTED' : 'DIRECTED CLAUSE TOPOLOGY (DAG)'}
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-zinc-950 dark:text-zinc-100 uppercase tracking-tight">
            {contract.title} · Cross-Clause Traps
          </h1>
          <p className="text-xs text-zinc-600 dark:text-zinc-400 font-medium">
            Detected Cycles: <span className="text-rose-600 font-bold">{topology.detected_cycles?.length || 0}</span> · Longest Domino Chain:{' '}
            <span className="text-zinc-900 dark:text-zinc-200 font-bold">{topology.domino_chain?.length || allNodes.length} hops</span>
          </p>
        </div>

        {/* Global Action Links - Duplicate navigation removed per specification */}
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => openVaultForContract(contractId)}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white dark:bg-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-700 text-zinc-900 dark:text-zinc-200 border border-zinc-300 dark:border-zinc-700 text-xs font-semibold transition-colors shadow-sm"
          >
            <FolderLock className="w-3.5 h-3.5 text-rose-500" />
            <span>Document Vault ({docFindings.length})</span>
          </button>
        </div>
      </div>

      {/* Truly Dynamic Filter Toolbar */}
      <div className="glass-panel rounded-xl p-3 mb-6 border border-zinc-200 dark:border-zinc-700/60 shadow-md flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2">
          <span className="text-zinc-500 uppercase text-[10px] font-mono font-semibold">DYNAMIC FILTER:</span>
          {(['ALL', 'HIGH', 'SAFE', 'DOMINO_CHAIN'] as const).map((mode) => (
            <button
              key={mode}
              onClick={() => setActiveFilter(mode)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all shadow-sm ${
                activeFilter === mode
                  ? 'bg-black text-white dark:bg-white dark:text-black shadow-md'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-black dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800/60'
              }`}
            >
              {mode === 'ALL'
                ? 'ALL CLAUSES'
                : mode === 'HIGH'
                ? 'HIGH / CRITICAL RISK'
                : mode === 'SAFE'
                ? 'SAFE / REDLINED'
                : 'DOMINO CHAIN (DEADLOCK)'}
            </button>
          ))}
        </div>

        <div className="text-[11px] font-mono text-zinc-500 font-semibold">
          Active Nodes: <span className="text-zinc-950 dark:text-zinc-100 font-bold">{displayTopology.nodes.length}</span> / {allNodes.length} · Edges: <span className="text-zinc-950 dark:text-zinc-100 font-bold">{displayTopology.edges.length}</span>
        </div>
      </div>

      {/* Main Viewport Grid: 8 Cols Graph Flow + 4 Cols Inspection Card */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Graph Canvas */}
        <div className="lg:col-span-8 glass-panel rounded-xl p-2 bracket-card border border-zinc-200 dark:border-zinc-700/60 shadow-xl overflow-hidden h-[76vh]">
          <TrapGraphFlow
            key={`trap-graph-${activeFilter}-${displayTopology.nodes.length}`}
            topology={displayTopology}
            onNodeClick={handleNodeClick}
          />
        </div>

        {/* Right Inspection Card */}
        <div className="lg:col-span-4 glass-panel rounded-xl p-5 bracket-card border border-zinc-200 dark:border-zinc-700/60 shadow-xl flex flex-col justify-between h-[76vh] overflow-y-auto">
          <div>
            <div className="pb-3 mb-4 border-b border-zinc-200 dark:border-zinc-800">
              <span className="text-[10px] font-mono tracking-widest text-zinc-500 uppercase font-semibold">
                NODE INSPECTION &amp; DOMINO PATH
              </span>
              <h3 className="text-base font-bold text-zinc-950 dark:text-zinc-100 mt-1 flex items-center justify-between">
                <span>Clause {selectedClause?.clause_number || '1.0'}</span>
                <span
                  className={`text-[10px] font-mono px-2 py-0.5 rounded font-bold ${
                    isSelectedMitigated
                      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800'
                      : selectedClause?.risk_level === 'CRITICAL'
                      ? 'bg-rose-100 text-rose-800 dark:bg-rose-900/80 dark:text-rose-300'
                      : 'bg-zinc-200 text-zinc-800 dark:bg-zinc-800 dark:text-zinc-300'
                  }`}
                >
                  {isSelectedMitigated
                    ? `MITIGATED (${selectedClause?.selected_redline})`
                    : selectedClause?.risk_level || 'CRITICAL'}
                </span>
              </h3>
              <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-0.5 font-medium">
                {selectedClause?.cuad_category || 'Commercial Provision'}
                {selectedClause?.source_doc ? ` · ${selectedClause.source_doc}` : ''}
              </p>
            </div>

            {/* Original or Active Redline Excerpt */}
            <div className="mb-4">
              <span className="text-[10px] font-mono text-zinc-500 uppercase block mb-1.5 font-semibold">
                {isSelectedMitigated ? 'ACTIVE NEGOTIATED REDLINE:' : 'CONTRACT EXCERPT:'}
              </span>
              {isSelectedMitigated && activeRedlineText ? (
                <div className="space-y-2">
                  <p className="text-xs text-emerald-950 dark:text-emerald-200 leading-relaxed bg-emerald-50 dark:bg-emerald-950/40 p-3 rounded-lg border border-emerald-300 dark:border-emerald-800 font-mono text-[11px]">
                    {activeRedlineText}
                  </p>
                  <p className="text-[10px] text-zinc-400 line-through font-mono">
                    {selectedClause?.original_text}
                  </p>
                </div>
              ) : (
                <p className="text-xs text-zinc-800 dark:text-zinc-200 leading-relaxed bg-zinc-100 dark:bg-black/40 p-3 rounded-lg border border-zinc-200 dark:border-zinc-800 font-mono text-[11px]">
                  {selectedClause?.original_text}
                </p>
              )}
            </div>

            {/* Dynamic Trap Mechanism Explanation */}
            <div
              className={`p-3.5 rounded-lg border text-xs space-y-1.5 mb-4 ${
                isSelectedMitigated
                  ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50/80 dark:bg-emerald-950/20'
                  : 'border-rose-300 dark:border-rose-900/60 bg-rose-50/80 dark:bg-rose-950/20'
              }`}
            >
              <div
                className={`flex items-center gap-1.5 font-bold ${
                  isSelectedMitigated
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-rose-700 dark:text-rose-400'
                }`}
              >
                <ShieldAlert className="w-4 h-4" />
                <span>
                  {isSelectedMitigated ? 'DEADLOCK NEUTRALIZED (DAG RESTORED)' : 'TOPOLOGY DEPENDENCY MECHANISM'}
                </span>
              </div>
              <p className="text-[11px] text-zinc-700 dark:text-zinc-300 leading-relaxed font-sans font-medium">
                {dynamicTrapMechanism}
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
