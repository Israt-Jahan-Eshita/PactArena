'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  X, 
  Download, 
  Trash2, 
  Plus, 
  ShieldAlert, 
  FileText, 
  GitCommit, 
  TrendingDown, 
  FileCode,
  Filter
} from 'lucide-react';
import { useVault, VaultFinding } from '@/context/VaultContext';

interface DocumentPopupVaultProps {
  contractTitle?: string;
}

export default function DocumentPopupVault({ contractTitle = 'Contract' }: DocumentPopupVaultProps) {
  const {
    isVaultOpen,
    setIsVaultOpen,
    activeVaultContractId,
    getFindingsForContract,
    removeFinding,
    clearFindingsForContract,
    saveFinding,
    exportVaultMarkdown,
    exportVaultJson,
    isAutoSaveEnabled,
    toggleAutoSave,
  } = useVault();

  const [activeTab, setActiveTab] = useState<'ALL' | 'clause' | 'trap' | 'financial' | 'agent_note'>('ALL');
  const [newNote, setNewNote] = useState('');
  const [showAddNote, setShowAddNote] = useState(false);

  if (!isVaultOpen) return null;

  const findings = getFindingsForContract(activeVaultContractId);
  const filteredFindings = activeTab === 'ALL' 
    ? findings 
    : findings.filter((f) => f.type === activeTab);

  const handleAddNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNote.trim() || !activeVaultContractId) return;

    saveFinding({
      contractId: activeVaultContractId,
      type: 'agent_note',
      title: 'Analyst Evidence Note',
      category: 'MANUAL_ANNOTATION',
      severity: 'HIGH',
      content: newNote.trim(),
      recommendation: 'Verify during negotiation round',
    });
    setNewNote('');
    setShowAddNote(false);
  };

  const getTypeIcon = (type: VaultFinding['type']) => {
    switch (type) {
      case 'clause':
        return <FileText className="w-3.5 h-3.5 text-zinc-500 dark:text-zinc-400" />;
      case 'trap':
        return <GitCommit className="w-3.5 h-3.5 text-rose-500" />;
      case 'financial':
        return <TrendingDown className="w-3.5 h-3.5 text-amber-500" />;
      case 'agent_note':
        return <ShieldAlert className="w-3.5 h-3.5 text-zinc-900 dark:text-zinc-100" />;
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm font-sans">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          transition={{ duration: 0.2 }}
          className="relative w-full max-w-3xl glass-panel rounded-xl flex flex-col max-h-[85vh] overflow-hidden bracket-card border border-zinc-300 dark:border-zinc-700/60 shadow-2xl transition-colors"
          style={{ background: 'var(--bg-elevated)' }}
        >
          {/* Header */}
          <div className="flex items-center justify-between px-5 py-3.5 border-b border-zinc-200 dark:border-zinc-800">
            <div className="flex items-center gap-3">
              <div className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse" />
              <div>
                <span className="text-[10px] font-mono tracking-widest text-zinc-500 uppercase font-semibold">
                  POP-UP EVIDENCE VAULT · [{activeVaultContractId || 'ALL'}]
                </span>
                <h3 className="text-sm font-bold text-zinc-950 dark:text-zinc-100 flex items-center gap-2">
                  Document Risk Dossier
                  <span className="text-xs px-2 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-300 font-mono border border-zinc-200 dark:border-zinc-700">
                    {findings.length} findings
                  </span>
                </h3>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={toggleAutoSave}
                className={`text-[10px] font-mono font-bold px-2.5 py-1 rounded transition-colors shadow-sm ${
                  isAutoSaveEnabled
                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-300 dark:bg-emerald-950/80 dark:border-emerald-800 dark:text-emerald-300'
                    : 'bg-white text-zinc-700 border border-zinc-300 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700'
                }`}
                title="Automatically save red-flagged critical findings"
              >
                AUTO-SAVE RED FLAGS: {isAutoSaveEnabled ? 'ON' : 'OFF'}
              </button>
              <button
                onClick={() => setIsVaultOpen(false)}
                className="p-1.5 rounded-lg text-zinc-500 hover:text-black dark:text-zinc-400 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Subheader: Filter Pills & Action Buttons */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-2.5 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-black/20 text-xs">
            <div className="flex items-center gap-1.5 overflow-x-auto">
              <span className="text-[10px] font-mono text-zinc-500 font-semibold flex items-center gap-1 mr-1">
                <Filter className="w-3 h-3" /> FILTER:
              </span>
              {(['ALL', 'clause', 'trap', 'financial', 'agent_note'] as const).map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`px-2 py-1 rounded text-[11px] font-mono uppercase transition-all font-bold ${
                    activeTab === tab
                      ? 'bg-black text-white dark:bg-white dark:text-black shadow-sm'
                      : 'text-zinc-600 dark:text-zinc-400 hover:text-black dark:hover:text-white hover:bg-zinc-200 dark:hover:bg-zinc-800'
                  }`}
                >
                  {tab === 'clause' ? 'CLAUSES' : tab === 'trap' ? 'TRAP GRAPH' : tab === 'financial' ? 'FINANCIAL' : tab === 'agent_note' ? 'NOTES' : 'ALL'}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowAddNote(!showAddNote)}
                className="flex items-center gap-1 text-[11px] font-mono font-bold px-2.5 py-1 rounded bg-white hover:bg-zinc-100 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-900 dark:text-zinc-200 border border-zinc-300 dark:border-zinc-700 transition-colors shadow-sm"
              >
                <Plus className="w-3 h-3" /> Add Note
              </button>
              <button
                onClick={() => exportVaultMarkdown(activeVaultContractId, contractTitle)}
                disabled={findings.length === 0}
                className="flex items-center gap-1 text-[11px] font-mono font-bold px-2.5 py-1 rounded bg-white hover:bg-zinc-100 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-900 dark:text-zinc-200 border border-zinc-300 dark:border-zinc-700 disabled:opacity-40 transition-colors shadow-sm"
                title="Export Dossier as Markdown"
              >
                <Download className="w-3 h-3" /> .MD
              </button>
              <button
                onClick={() => exportVaultJson(activeVaultContractId, contractTitle)}
                disabled={findings.length === 0}
                className="flex items-center gap-1 text-[11px] font-mono font-bold px-2.5 py-1 rounded bg-white hover:bg-zinc-100 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-900 dark:text-zinc-200 border border-zinc-300 dark:border-zinc-700 disabled:opacity-40 transition-colors shadow-sm"
                title="Export Dossier as JSON"
              >
                <FileCode className="w-3 h-3" /> .JSON
              </button>
              {findings.length > 0 && (
                <button
                  onClick={() => {
                    if (confirm('Clear all saved findings for this document?')) {
                      clearFindingsForContract(activeVaultContractId);
                    }
                  }}
                  className="p-1 rounded text-zinc-400 hover:text-rose-600 transition-colors"
                  title="Clear Findings"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* New Note Form */}
          {showAddNote && (
            <form onSubmit={handleAddNote} className="p-4 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-100/50 dark:bg-zinc-900/50">
              <label className="block text-[11px] font-mono text-zinc-600 dark:text-zinc-400 mb-1.5 uppercase font-semibold">
                Add Critical Analyst Finding / Observation:
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newNote}
                  onChange={(e) => setNewNote(e.target.value)}
                  placeholder="e.g. Counterparty omitted standard 30-day cure period in Clause 14..."
                  className="flex-1 px-3 py-1.5 text-xs bg-white dark:bg-black/40 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-950 dark:text-zinc-100 focus:outline-none focus:border-black dark:focus:border-white shadow-sm"
                />
                <button
                  type="submit"
                  className="px-3.5 py-1.5 text-xs font-mono bg-black hover:bg-zinc-800 dark:bg-white dark:hover:bg-zinc-200 text-white dark:text-black font-bold rounded-lg shadow-sm"
                >
                  Save Finding
                </button>
              </div>
            </form>
          )}

          {/* Findings List */}
          <div className="flex-1 overflow-y-auto p-5 space-y-3">
            {filteredFindings.length === 0 ? (
              <div className="py-12 text-center text-zinc-500 font-mono text-xs">
                No saved findings in this vault yet.
                <p className="mt-1 text-[11px] text-zinc-400">
                  Critical red-flagged clauses, deadlock traps, and financial shocks will be captured here.
                </p>
              </div>
            ) : (
              filteredFindings.map((item) => (
                <div
                  key={item.id}
                  className="p-3.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 transition-colors shadow-sm"
                >
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2">
                      {getTypeIcon(item.type)}
                      <span className="text-xs font-bold text-zinc-950 dark:text-zinc-100">{item.title}</span>
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-700">
                        {item.category}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span
                        className={`text-[9px] font-mono px-1.5 py-0.5 rounded font-bold ${
                          item.severity === 'CRITICAL'
                            ? 'bg-rose-50 text-rose-700 border border-rose-300 dark:bg-rose-950 dark:text-rose-300 dark:border-rose-800'
                            : item.severity === 'HIGH'
                            ? 'bg-amber-50 text-amber-700 border border-amber-300 dark:bg-amber-950 dark:text-amber-300 dark:border-amber-800'
                            : 'bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300 border border-zinc-300 dark:border-zinc-700'
                        }`}
                      >
                        {item.severity}
                      </span>
                      <button
                        onClick={() => removeFinding(item.id)}
                        className="text-zinc-400 hover:text-rose-600 p-0.5 transition-colors"
                        title="Delete finding"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>

                  <p className="text-xs text-zinc-800 dark:text-zinc-200 leading-relaxed font-sans mb-2 font-mono text-[11px] bg-zinc-50 dark:bg-black/30 p-2.5 rounded border border-zinc-200 dark:border-zinc-800">
                    {item.content}
                  </p>

                  {item.recommendation && (
                    <div className="text-[11px] text-zinc-950 dark:text-zinc-100 font-mono flex items-start gap-1.5 mt-1 border-t border-zinc-200 dark:border-zinc-800 pt-1.5 font-medium">
                      <span className="text-zinc-500 font-bold">&gt;</span>
                      <span>{item.recommendation}</span>
                    </div>
                  )}

                  <div className="mt-2 text-[9px] font-mono text-zinc-500 text-right">
                    Recorded: {new Date(item.timestamp).toLocaleTimeString()}
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Footer */}
          <div className="flex items-center justify-between px-5 py-3 border-t border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-black/30 text-[10px] font-mono text-zinc-500">
            <span>PACTARENA EVIDENCE VAULT · 100% LOCAL COMPLIANT</span>
            <span>PRESS ESC OR [X] TO CLOSE</span>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
