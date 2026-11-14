'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { 
  Filter, 
  Search, 
  Plus, 
  RefreshCw, 
  ShieldAlert, 
  Layers, 
  FileCheck,
  CheckCircle2,
  FolderLock,
  Zap
} from 'lucide-react';
import { api } from '@/lib/api';
import DocumentIntegrationCard, { ContractItem } from '@/components/DocumentIntegrationCard';
import UploadDropzone from '@/components/UploadDropzone';
import { useVault } from '@/context/VaultContext';
import { useAuth } from '@/context/AuthContext';

export default function HubPage() {
  const router = useRouter();
  const { user } = useAuth();
  const isAdmin = user?.role === 'SUPER_ADMIN';
  const [contracts, setContracts] = useState<ContractItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPlaybook, setSelectedPlaybook] = useState('ALL');
  const [selectedSeverity, setSelectedSeverity] = useState('ALL');
  const [selectedJurisdiction, setSelectedJurisdiction] = useState('ALL');
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [selectedContractIds, setSelectedContractIds] = useState<string[]>([]);

  const { findings } = useVault();

  const fetchContracts = async () => {
    try {
      setLoading(true);
      const res = await api.get('/api/contracts');
      setContracts(res.data);
    } catch (err) {
      console.error('Failed to fetch contracts:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchContracts();
  }, []);

  const handleToggleSelectContract = (contractId: string) => {
    setSelectedContractIds((prev) =>
      prev.includes(contractId) ? prev.filter((id) => id !== contractId) : [...prev, contractId]
    );
  };

  const handleDeleteContract = async (contractId: string) => {
    const target = contracts.find((c) => c.id === contractId);
    if (!window.confirm(`Delete contract repository "${target?.title || contractId}" and all its documents?`)) {
      return;
    }
    try {
      await api.delete(`/api/contracts/${contractId}`);
      setContracts((prev) => prev.filter((c) => c.id !== contractId));
      setSelectedContractIds((prev) => prev.filter((id) => id !== contractId));
    } catch (err) {
      console.error('Failed to delete contract:', err);
      setContracts((prev) => prev.filter((c) => c.id !== contractId));
    }
  };

  const handleDeleteDocument = async (contractId: string, filename: string) => {
    try {
      const res = await api.delete(
        `/api/contracts/${contractId}/documents?filename=${encodeURIComponent(filename)}`
      );
      setContracts((prev) =>
        prev.map((c) => {
          if (c.id !== contractId) return c;
          const updatedFiles =
            res.data?.attached_files ??
            (c.attached_files || []).filter((f) => f !== filename);
          return {
            ...c,
            attached_files: updatedFiles,
            overall_risk_score: res.data?.updated_overall_risk_score ?? c.overall_risk_score,
          };
        })
      );
    } catch (err) {
      console.error('Failed to delete document:', err);
      setContracts((prev) =>
        prev.map((c) =>
          c.id === contractId
            ? { ...c, attached_files: (c.attached_files || []).filter((f) => f !== filename) }
            : c
        )
      );
    }
  };

  const handleLaunchCombinedWarRoom = () => {
    if (selectedContractIds.length === 0) return;
    if (selectedContractIds.length === 1) {
      router.push(`/arena/${selectedContractIds[0]}`);
    } else {
      router.push(`/arena/${selectedContractIds[0]}?combine=${selectedContractIds.join(',')}`);
    }
  };

  // DYNAMIC CATEGORY EXTRACTION (Updates automatically with any new uploaded document)
  const dynamicPlaybooks = useMemo(() => {
    const set = new Set<string>();
    contracts.forEach((c) => {
      if (c.playbook_used) set.add(c.playbook_used);
    });
    return ['ALL', ...Array.from(set)];
  }, [contracts]);

  const dynamicJurisdictions = useMemo(() => {
    const set = new Set<string>();
    contracts.forEach((c) => {
      if (c.jurisdiction) set.add(c.jurisdiction);
    });
    return ['ALL', ...Array.from(set)];
  }, [contracts]);

  // Format readable labels for filter pills
  const formatFilterLabel = (val: string) => {
    if (val === 'ALL') return 'ALL';
    return val
      .replace(/_/g, ' ')
      .replace(/\b\w/g, (char) => char.toUpperCase());
  };

  const filteredContracts = contracts.filter((c) => {
    // Search query
    const matchesSearch =
      c.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.counterparty_name.toLowerCase().includes(searchQuery.toLowerCase());

    // Playbook (Dynamic exact match)
    const matchesPlaybook =
      selectedPlaybook === 'ALL' || c.playbook_used === selectedPlaybook;

    // Severity (Dynamic range check)
    const score = c.overall_risk_score || 0;
    const matchesSeverity =
      selectedSeverity === 'ALL' ||
      (selectedSeverity === 'CRITICAL' && score >= 75) ||
      (selectedSeverity === 'MODERATE' && score >= 45 && score < 75) ||
      (selectedSeverity === 'SAFE' && score < 45);

    // Jurisdiction (Dynamic exact match)
    const matchesJurisdiction =
      selectedJurisdiction === 'ALL' || c.jurisdiction === selectedJurisdiction;

    return matchesSearch && matchesPlaybook && matchesSeverity && matchesJurisdiction;
  });

  return (
    <div className="relative min-h-screen pt-8 pb-32 px-4 sm:px-8 max-w-7xl mx-auto z-20 font-sans">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6 pb-4 border-b border-zinc-200 dark:border-zinc-800">
        <div>
          <span className="text-xs font-mono tracking-wider text-zinc-500 uppercase font-semibold">
            DOCUMENT INTEGRATION HUB
          </span>
          <h1 className="text-2xl sm:text-3xl font-black uppercase text-zinc-950 dark:text-zinc-100 tracking-tight mt-1">
            Contract Repositories &amp; Evidence Files
          </h1>
          <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-1 font-medium">
            Browse verified test contracts, inspect live integration nodes, and open attached pop-up risk vaults.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={fetchContracts}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white hover:bg-zinc-100 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-900 dark:text-zinc-200 border border-zinc-300 dark:border-zinc-700 text-xs font-semibold transition-colors shadow-sm"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
          {isAdmin ? (
            <button
              onClick={() => setShowUploadModal(!showUploadModal)}
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-black hover:bg-zinc-800 dark:bg-white dark:hover:bg-zinc-200 text-white dark:text-black font-bold text-xs tracking-wide transition-all shadow-md"
            >
              <Plus className="w-4 h-4" />
              <span>{showUploadModal ? 'Hide Dropzone' : 'Ingest Custom PDF'}</span>
            </button>
          ) : (
            <span
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-zinc-100 dark:bg-zinc-800/80 text-zinc-500 dark:text-zinc-400 border border-zinc-200 dark:border-zinc-700 text-xs font-mono font-semibold"
              title="Only Super Admin can ingest new contracts or assign Deal-Room access"
            >
              <FolderLock className="w-3.5 h-3.5" />
              <span>View &amp; Simulate Mode (Admin Upload)</span>
            </span>
          )}
        </div>
      </div>

      {/* Custom PDF Dropzone Collapse */}
      {showUploadModal && (
        <div className="mb-8 p-6 glass-panel rounded-2xl bracket-card border border-zinc-300 dark:border-zinc-700/80 shadow-2xl">
          <div className="flex items-center justify-between mb-4 pb-2 border-b border-zinc-200 dark:border-zinc-800">
            <span className="text-xs font-bold text-zinc-900 dark:text-zinc-200 uppercase tracking-wide">
              Autonomous Ingestion Pipeline: Local Parser + PII Masking + Topology Check
            </span>
            <button
              onClick={() => setShowUploadModal(false)}
              className="text-xs font-bold text-zinc-500 hover:text-black dark:text-zinc-400 dark:hover:text-white"
            >
              [CLOSE]
            </button>
          </div>
          <UploadDropzone />
        </div>
      )}

      {/* Spacious Real-Time Filter & Search Bar with DYNAMIC Categories */}
      <div className="glass-panel rounded-xl p-4 mb-8 border border-zinc-200 dark:border-zinc-700/60 shadow-md space-y-3.5">
        <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
          {/* Keyword Search */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by contract name, counterparty, or keyword..."
              className="w-full pl-9 pr-4 py-2 bg-white dark:bg-black/40 border border-zinc-300 dark:border-zinc-700 rounded-lg text-xs text-zinc-950 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:border-black dark:focus:border-white font-sans shadow-sm"
            />
          </div>

          {/* Quick Clear */}
          {(searchQuery || selectedPlaybook !== 'ALL' || selectedSeverity !== 'ALL' || selectedJurisdiction !== 'ALL') && (
            <button
              onClick={() => {
                setSearchQuery('');
                setSelectedPlaybook('ALL');
                setSelectedSeverity('ALL');
                setSelectedJurisdiction('ALL');
              }}
              className="px-3 py-2 text-xs font-bold text-zinc-600 hover:text-black dark:text-zinc-400 dark:hover:text-white bg-zinc-100 dark:bg-zinc-800 rounded-lg shrink-0 transition-colors border border-zinc-200 dark:border-zinc-700 shadow-sm"
            >
              Clear Filters
            </button>
          )}
        </div>

        {/* Dynamic Filter Pills - ACTIVE ADMIN MODE STYLING */}
        <div className="flex flex-col gap-2.5 pt-2 border-t border-zinc-200 dark:border-zinc-800/80 text-xs">
          {/* Dynamic Playbook Filter */}
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-zinc-500 uppercase text-[10px] font-mono mr-1 font-semibold">PLAYBOOK:</span>
            {dynamicPlaybooks.map((pb) => (
              <button
                key={pb}
                onClick={() => setSelectedPlaybook(pb)}
                className={`px-2.5 py-1 rounded-md text-xs font-bold transition-all ${
                  selectedPlaybook === pb
                    ? 'bg-black text-white dark:bg-white dark:text-black shadow-sm'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-black dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800/60'
                }`}
              >
                {formatFilterLabel(pb)}
              </button>
            ))}
          </div>

          {/* Dynamic Jurisdiction Filter */}
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-zinc-500 uppercase text-[10px] font-mono mr-1 font-semibold">JURISDICTION:</span>
            {dynamicJurisdictions.map((jur) => (
              <button
                key={jur}
                onClick={() => setSelectedJurisdiction(jur)}
                className={`px-2.5 py-1 rounded-md text-xs font-bold transition-all ${
                  selectedJurisdiction === jur
                    ? 'bg-black text-white dark:bg-white dark:text-black shadow-sm'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-black dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800/60'
                }`}
              >
                {jur}
              </button>
            ))}
          </div>

          {/* Severity Filter */}
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-zinc-500 uppercase text-[10px] font-mono mr-1 font-semibold">RISK SEVERITY:</span>
            {['ALL', 'CRITICAL', 'MODERATE', 'SAFE'].map((sev) => (
              <button
                key={sev}
                onClick={() => setSelectedSeverity(sev)}
                className={`px-2.5 py-1 rounded-md text-xs font-bold transition-all ${
                  selectedSeverity === sev
                    ? 'bg-black text-white dark:bg-white dark:text-black shadow-sm'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-black dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800/60'
                }`}
              >
                {sev}
              </button>
            ))}
          </div>

          {/* Multi-Document War-Room Selection Controls */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2 border-t border-zinc-200 dark:border-zinc-800/80">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-zinc-500 uppercase text-[10px] font-mono font-semibold">
                WAR-ROOM PDF SELECTION ({selectedContractIds.length} SELECTED):
              </span>
              <button
                onClick={() => {
                  if (filteredContracts.length > 0) setSelectedContractIds([filteredContracts[0].id]);
                }}
                className="px-2 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 text-[10px] font-mono font-semibold text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              >
                Select 1st
              </button>
              {filteredContracts.length >= 2 && (
                <button
                  onClick={() => setSelectedContractIds(filteredContracts.slice(0, 2).map((c) => c.id))}
                  className="px-2 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 text-[10px] font-mono font-semibold text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                >
                  Select 2 Combined
                </button>
              )}
              <button
                onClick={() => setSelectedContractIds(filteredContracts.map((c) => c.id))}
                className="px-2 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 text-[10px] font-mono font-semibold text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              >
                Select All ({filteredContracts.length})
              </button>
              {selectedContractIds.length > 0 && (
                <button
                  onClick={() => setSelectedContractIds([])}
                  className="px-2 py-0.5 rounded text-[10px] font-mono font-semibold text-rose-600 dark:text-rose-400 hover:underline"
                >
                  Clear Selection
                </button>
              )}
            </div>

            {selectedContractIds.length > 0 && (
              <button
                onClick={handleLaunchCombinedWarRoom}
                className="flex items-center justify-center gap-2 px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black uppercase tracking-wider shadow-md transition-all"
              >
                <Zap className="w-3.5 h-3.5" />
                <span>
                  {selectedContractIds.length === 1
                    ? 'Open War-Room for Selected (1 Repository)'
                    : `Convene Combined War-Room (${selectedContractIds.length} Repositories Combined)`}
                </span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Contract Integration Cards Grid */}
      {loading ? (
        <div className="py-24 text-center text-xs font-medium text-zinc-500 dark:text-zinc-400">
          Loading verified contract integration nodes...
        </div>
      ) : filteredContracts.length === 0 ? (
        <div className="py-24 text-center glass-panel rounded-xl p-8 border border-zinc-200 dark:border-zinc-800 shadow-sm">
          <p className="text-sm font-semibold text-zinc-600 dark:text-zinc-400">No contracts match your active filter criteria.</p>
          <button
            onClick={() => {
              setSearchQuery('');
              setSelectedPlaybook('ALL');
              setSelectedSeverity('ALL');
              setSelectedJurisdiction('ALL');
            }}
            className="mt-3 px-4 py-2 rounded-lg bg-black hover:bg-zinc-800 dark:bg-white dark:hover:bg-zinc-200 text-white dark:text-black text-xs font-bold shadow-sm"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredContracts.map((contract) => (
            <DocumentIntegrationCard
              key={contract.id}
              contract={contract}
              isSelected={selectedContractIds.includes(contract.id)}
              onToggleSelect={handleToggleSelectContract}
              onDeleteContract={handleDeleteContract}
              onDeleteDocument={handleDeleteDocument}
            />
          ))}
        </div>
      )}
    </div>
  );
}
