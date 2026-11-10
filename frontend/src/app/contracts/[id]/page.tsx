'use client';

import React, { useEffect, useState, use } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Shield, ArrowLeft, Users, GitFork, Activity, Calendar, RefreshCw, AlertCircle } from 'lucide-react';
import { api } from '@/lib/api';
import ClauseViewer from '@/components/ClauseViewer';
import AgentWarRoom from '@/components/AgentWarRoom';
import TrapGraphFlow from '@/components/TrapGraphFlow';
import FinancialSimulator from '@/components/FinancialSimulator';
import ObligationsTimeline from '@/components/ObligationsTimeline';

export default function ContractDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const contractId = resolvedParams.id;
  const router = useRouter();

  const [contract, setContract] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [selectedClause, setSelectedClause] = useState<any>(null);
  const [activeRightTab, setActiveRightTab] = useState<'warroom' | 'graph' | 'simulator' | 'timeline'>('warroom');
  const [overallScore, setOverallScore] = useState<number>(85.0);

  useEffect(() => {
    loadContract();
  }, [contractId]);

  const loadContract = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/api/contracts/${contractId}`);
      setContract(res.data);
      setOverallScore(res.data.overall_risk_score || 80.0);
      if (res.data.clauses && res.data.clauses.length > 0) {
        setSelectedClause(res.data.clauses[0]);
      }
    } catch (err) {
      console.error('Failed to load contract details:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleRedlineApplied = (clauseId: string, redlineOption: string, newOverallScore: number) => {
    setOverallScore(newOverallScore);
    // Update local clause state
    if (contract && contract.clauses) {
      const updatedClauses = contract.clauses.map((cl: any) => {
        if (cl.id === clauseId) {
          return { ...cl, selected_redline: redlineOption };
        }
        return cl;
      });
      setContract({ ...contract, clauses: updatedClauses });
      if (selectedClause && selectedClause.id === clauseId) {
        setSelectedClause({ ...selectedClause, selected_redline: redlineOption });
      }
    }
  };

  const handleNodeClick = (clauseNumber: string) => {
    if (contract && contract.clauses) {
      const target = contract.clauses.find(
        (c: any) => String(c.clause_number).toLowerCase() === String(clauseNumber).toLowerCase()
      );
      if (target) {
        setSelectedClause(target);
        setActiveRightTab('warroom');
      }
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3">
        <RefreshCw className="w-8 h-8 text-indigo-400 animate-spin" />
        <span className="text-xs text-slate-400 font-mono">Loading Neuro-Symbolic Contract Model...</span>
      </div>
    );
  }

  if (!contract) {
    return (
      <div className="p-8 text-center text-slate-400 space-y-3">
        <AlertCircle className="w-10 h-10 text-rose-400 mx-auto" />
        <h2 className="text-base font-bold text-white">Contract Not Found</h2>
        <Link href="/" className="inline-block px-4 py-2 bg-indigo-600 rounded-lg text-xs font-bold text-white">
          Return to Dashboard
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-4 pb-8">
      {/* Top Breadcrumb & Metadata Banner */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-4 rounded-2xl bg-slate-900/60 border border-slate-800 backdrop-blur-sm">
        <div className="flex items-center gap-3">
          <button
            onClick={() => router.push('/')}
            className="p-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-400 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base font-bold text-white">{contract.title}</h1>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                {contract.playbook_used}
              </span>
            </div>
            <p className="text-[11px] text-slate-400 font-mono">
              Counterparty: {contract.counterparty_name} | Jurisdiction: {contract.jurisdiction}
            </p>
          </div>
        </div>

        {/* Global Risk Badge */}
        <div className="flex items-center gap-2 font-mono">
          <div className="text-right">
            <span className="text-[10px] text-slate-500 block uppercase">Overall Risk</span>
            <span
              className={`text-base font-extrabold ${
                overallScore > 75
                  ? 'text-rose-400'
                  : overallScore > 50
                  ? 'text-amber-400'
                  : 'text-emerald-400'
              }`}
            >
              {overallScore} / 100
            </span>
          </div>
        </div>
      </div>

      {/* Split-Screen War-Room Container */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 min-h-[680px]">
        {/* Left Pane: Clause Viewer (5 Cols) */}
        <div className="lg:col-span-5 h-[680px]">
          <ClauseViewer
            clauses={contract.clauses || []}
            selectedClauseId={selectedClause?.id || null}
            onSelectClause={(c) => setSelectedClause(c)}
            overallRiskScore={overallScore}
          />
        </div>

        {/* Right Pane: 4 Tabbed Workspaces (7 Cols) */}
        <div className="lg:col-span-7 flex flex-col h-[680px] bg-slate-900/60 border border-slate-800 rounded-2xl overflow-hidden backdrop-blur-sm">
          {/* Tab Navigation Header */}
          <div className="flex border-b border-slate-800 bg-slate-950 px-4 pt-2 gap-2 text-xs font-semibold overflow-x-auto">
            <button
              onClick={() => setActiveRightTab('warroom')}
              className={`pb-2.5 px-3 border-b-2 flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                activeRightTab === 'warroom'
                  ? 'border-indigo-400 text-indigo-300'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <Users className="w-4 h-4 text-indigo-400" />
              <span>3-Agent War-Room</span>
            </button>

            <button
              onClick={() => setActiveRightTab('graph')}
              className={`pb-2.5 px-3 border-b-2 flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                activeRightTab === 'graph'
                  ? 'border-indigo-400 text-indigo-300'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <GitFork className="w-4 h-4 text-cyan-400" />
              <span>NetworkX Trap Graph</span>
            </button>

            <button
              onClick={() => setActiveRightTab('simulator')}
              className={`pb-2.5 px-3 border-b-2 flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                activeRightTab === 'simulator'
                  ? 'border-indigo-400 text-indigo-300'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <Activity className="w-4 h-4 text-emerald-400" />
              <span>Financial Simulator</span>
            </button>

            <button
              onClick={() => setActiveRightTab('timeline')}
              className={`pb-2.5 px-3 border-b-2 flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                activeRightTab === 'timeline'
                  ? 'border-indigo-400 text-indigo-300'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <Calendar className="w-4 h-4 text-amber-400" />
              <span>Obligations & Export</span>
            </button>
          </div>

          {/* Tab Content Display */}
          <div className="flex-1 overflow-hidden">
            {activeRightTab === 'warroom' && (
              <AgentWarRoom
                contractId={contract.id}
                selectedClause={selectedClause}
                onRedlineApplied={handleRedlineApplied}
              />
            )}

            {activeRightTab === 'graph' && (
              <TrapGraphFlow
                topology={contract.graph_topology}
                onNodeClick={handleNodeClick}
              />
            )}

            {activeRightTab === 'simulator' && (
              <FinancialSimulator
                contractId={contract.id}
                baseParams={contract.extracted_parameters || {}}
              />
            )}

            {activeRightTab === 'timeline' && (
              <ObligationsTimeline
                contractId={contract.id}
                obligations={contract.obligations || []}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

