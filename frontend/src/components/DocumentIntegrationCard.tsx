'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { 
  FolderLock, 
  ArrowUpRight, 
  FileText,
  Users,
  ShieldCheck,
  ChevronRight,
  ExternalLink,
  Trash2
} from 'lucide-react';
import { useVault } from '@/context/VaultContext';
import DealRoomAccessModal from '@/components/DealRoomAccessModal';
import PdfDocumentViewerModal from '@/components/PdfDocumentViewerModal';

export interface ContractItem {
  id: string;
  title: string;
  counterparty_name: string;
  jurisdiction: string;
  playbook_used: string;
  overall_risk_score: number;
  status: string;
  created_at: string;
  clauses_count?: number;
  edges_count?: number;
  cycles_count?: number;
  obligations_count?: number;
  active_rules_count?: number;
  total_active_rules?: number;
  attached_files?: string[];
  deal_members?: { id: string; name: string; email: string; role: string; status: string }[];
  deal_members_count?: number;
}

interface DocumentIntegrationCardProps {
  contract: ContractItem;
  isSelected?: boolean;
  onToggleSelect?: (contractId: string) => void;
  onDeleteContract?: (contractId: string) => void;
  onDeleteDocument?: (contractId: string, filename: string) => void;
}

export default function DocumentIntegrationCard({
  contract,
  isSelected = false,
  onToggleSelect,
  onDeleteContract,
  onDeleteDocument,
}: DocumentIntegrationCardProps) {
  const router = useRouter();
  const { findings } = useVault();
  const [dealRoomOpen, setDealRoomOpen] = useState(false);
  const [pdfModalOpen, setPdfModalOpen] = useState(false);
  const [selectedPdfName, setSelectedPdfName] = useState<string>('');

  const riskScore = Math.round(contract.overall_risk_score || 75);
  const isCritical = riskScore >= 75;
  const isModerate = riskScore >= 45 && riskScore < 75;

  const detectedCycles = typeof contract.cycles_count === 'number' ? contract.cycles_count : 0;
  const cycleBadgeLabel =
    detectedCycles > 0
      ? `${detectedCycles} Cycle${detectedCycles > 1 ? 's' : ''} Detected`
      : 'Verified DAG';
  const clausesCount = typeof contract.clauses_count === 'number' ? contract.clauses_count : 0;
  const activeRulesCount =
    typeof contract.active_rules_count === 'number' ? contract.active_rules_count : 35;

  const attachedFiles = Array.from(new Set(contract.attached_files || [
    `${contract.title.replace(/\s+/g, '_')}.pdf`
  ]));
  const members = contract.deal_members || [];

  const handleOpenPdf = (filename: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedPdfName(filename);
    setPdfModalOpen(true);
  };

  const handleCardClick = (e: React.MouseEvent) => {
    // Only navigate if the click was not on an interactive button/link/input
    const target = e.target as HTMLElement;
    if (target.closest('button') || target.closest('a') || target.closest('input') || target.closest('label')) {
      return;
    }
    router.push(`/contracts/${contract.id}`);
  };

  return (
    <div 
      onClick={handleCardClick}
      className={`glass-panel rounded-2xl p-5 bracket-card border shadow-lg transition-all duration-200 flex flex-col justify-between font-sans cursor-pointer group ${
        isSelected
          ? 'border-2 border-emerald-500 dark:border-emerald-400 ring-2 ring-emerald-500/20 bg-emerald-50/10 dark:bg-emerald-950/10'
          : 'border-zinc-200 dark:border-zinc-700/60 hover:border-zinc-400 dark:hover:border-zinc-500'
      }`}
    >
      {/* Top Header */}
      <div>
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex-1">
            <div className="flex items-center gap-1.5 mb-1.5 flex-wrap">
              {onToggleSelect && (
                <label
                  onClick={(e) => e.stopPropagation()}
                  className="inline-flex items-center gap-1 text-[10px] font-mono px-1.5 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800 cursor-pointer font-bold"
                  title="Select this repository for single or combined War-Room debate"
                >
                  <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={() => onToggleSelect(contract.id)}
                    className="w-3 h-3 rounded border-emerald-400 text-emerald-600 focus:ring-0 cursor-pointer"
                  />
                  <span>{isSelected ? 'SELECTED' : 'SELECT'}</span>
                </label>
              )}
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-zinc-100 text-zinc-900 dark:bg-zinc-800 dark:text-zinc-200 border border-zinc-300 dark:border-zinc-700 font-semibold">
                {contract.jurisdiction}
              </span>
              <span className="text-[10px] font-mono text-zinc-500 dark:text-zinc-400 font-medium">
                {contract.playbook_used} ({activeRulesCount} Rules)
              </span>
              <span
                className={`text-[10px] font-mono px-1.5 py-0.5 rounded border font-semibold ${
                  detectedCycles > 0
                    ? 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-400 dark:border-rose-800'
                    : 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-400 dark:border-emerald-800'
                }`}
              >
                {cycleBadgeLabel}
              </span>
              {clausesCount > 0 && (
                <span className="text-[10px] font-mono text-zinc-500 dark:text-zinc-400">
                  · {clausesCount} Clauses
                </span>
              )}
            </div>
            <Link 
              href={`/contracts/${contract.id}`}
              className="text-base font-bold text-zinc-950 dark:text-zinc-100 group-hover:text-rose-600 transition-colors block leading-snug"
              title="Open Contract Dashboard"
            >
              {contract.title}
            </Link>
            <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-0.5">
              Counterparty: <span className="font-semibold text-zinc-900 dark:text-zinc-200">{contract.counterparty_name}</span>
            </p>
          </div>

          {/* Radial Risk Score Gauge + Delete Contract Action */}
          <div className="flex flex-col items-end gap-1.5 shrink-0">
            {onDeleteContract && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onDeleteContract(contract.id);
                }}
                className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/50 dark:hover:bg-rose-900/70 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-800/80 transition-colors"
                title={`Delete contract repository "${contract.title}"`}
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
            <div className="flex flex-col items-center">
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
        </div>

        {/* Uploaded Documents List with 1-Click PDF Open & Per-PDF Delete */}
        <div className="my-2.5 p-2.5 rounded-xl bg-zinc-50 dark:bg-zinc-900/60 border border-zinc-200 dark:border-zinc-800 space-y-1.5">
          <div className="flex items-center justify-between text-[10px] font-mono uppercase font-bold text-zinc-500">
            <span className="flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5 text-rose-500" />
              <span>Documents ({attachedFiles.length}):</span>
            </span>
            <span className="text-[10px] font-sans text-zinc-400 lowercase italic">click to open · trash to delete</span>
          </div>
          <div className="space-y-1">
            {attachedFiles.slice(0, 3).map((f, i) => (
              <div
                key={i}
                className="w-full text-[11px] font-mono text-zinc-800 dark:text-zinc-200 flex items-center justify-between gap-1.5 p-1 rounded hover:bg-zinc-200/60 dark:hover:bg-zinc-800 transition-colors group/doc"
              >
                <button
                  type="button"
                  onClick={(e) => handleOpenPdf(f, e)}
                  className="flex items-center gap-1.5 truncate flex-1 text-left"
                  title={`Click to open and read ${f}`}
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-rose-500 shrink-0" />
                  <span className="truncate group-hover/doc:underline">{f}</span>
                  <ExternalLink className="w-3 h-3 text-zinc-400 shrink-0 opacity-0 group-hover/doc:opacity-100 transition-opacity" />
                </button>
                {onDeleteDocument && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteDocument(contract.id, f);
                    }}
                    className="p-1 rounded hover:bg-rose-100 dark:hover:bg-rose-950 text-zinc-400 hover:text-rose-600 dark:hover:text-rose-400 transition-colors shrink-0"
                    title={`Delete PDF document "${f}"`}
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                )}
              </div>
            ))}
            {attachedFiles.length > 3 && (
              <div className="text-[10px] font-mono text-zinc-500 pl-3">
                +{attachedFiles.length - 3} additional documents
              </div>
            )}
          </div>
        </div>

        {/* Assigned People / Deal-Room Stakeholders */}
        <div className="mb-3 p-2.5 rounded-xl bg-zinc-50 dark:bg-zinc-900/60 border border-zinc-200 dark:border-zinc-800 space-y-1.5">
          <div className="flex items-center justify-between text-[10px] font-mono uppercase font-bold text-zinc-500">
            <span className="flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-zinc-900 dark:text-zinc-100" />
              <span>Assigned Members ({members.length}):</span>
            </span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setDealRoomOpen(true);
              }}
              className="text-[10px] font-bold text-zinc-900 dark:text-zinc-100 hover:underline"
            >
              [Assign / Edit]
            </button>
          </div>
          <div className="flex items-center gap-1.5 flex-wrap">
            {members.slice(0, 3).map((m, i) => (
              <span
                key={i}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-[10px] font-sans text-zinc-800 dark:text-zinc-200 font-medium truncate max-w-[140px]"
                title={`${m.name} (${m.role}) - ${m.status}`}
              >
                <span className={`w-1.5 h-1.5 rounded-full ${m.status === 'ACTIVE' ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                <span className="truncate">{m.name.split(' ')[0]}</span>
                <span className="text-[9px] font-mono text-zinc-400 uppercase">({m.role.slice(0, 3)})</span>
              </span>
            ))}
            {members.length > 3 && (
              <span className="text-[10px] font-mono text-zinc-400">
                +{members.length - 3} more
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Action Buttons: 4 Dedicated Route Launch Buttons */}
      <div className="pt-3 border-t border-zinc-200 dark:border-zinc-800/80">
        <div className="grid grid-cols-4 gap-1.5 text-center text-[10px] font-bold">
          <Link
            href={`/arena/${contract.id}`}
            onClick={(e) => e.stopPropagation()}
            className="py-1.5 px-1 rounded bg-white hover:bg-zinc-950 hover:text-white dark:bg-zinc-900 dark:hover:bg-zinc-100 dark:hover:text-black text-zinc-900 dark:text-zinc-200 border border-zinc-300 dark:border-zinc-800 transition-all shadow-sm"
            title="Open 3-Agent Voice War-Room"
          >
            WAR-ROOM
          </Link>
          <Link
            href={`/topology/${contract.id}`}
            onClick={(e) => e.stopPropagation()}
            className="py-1.5 px-1 rounded bg-white hover:bg-zinc-950 hover:text-white dark:bg-zinc-900 dark:hover:bg-zinc-100 dark:hover:text-black text-zinc-900 dark:text-zinc-200 border border-zinc-300 dark:border-zinc-800 transition-all shadow-sm"
            title="Open NetworkX Trap Topology"
          >
            TOPOLOGY
          </Link>
          <Link
            href={`/simulator/${contract.id}`}
            onClick={(e) => e.stopPropagation()}
            className="py-1.5 px-1 rounded bg-white hover:bg-zinc-950 hover:text-white dark:bg-zinc-900 dark:hover:bg-zinc-100 dark:hover:text-black text-zinc-900 dark:text-zinc-200 border border-zinc-300 dark:border-zinc-800 transition-all shadow-sm"
            title="Open Financial Exposure &amp; Monte Carlo Simulator"
          >
            SIMULATOR
          </Link>
          <Link
            href={`/obligations/${contract.id}`}
            onClick={(e) => e.stopPropagation()}
            className="py-1.5 px-1 rounded bg-white hover:bg-zinc-950 hover:text-white dark:bg-zinc-900 dark:hover:bg-zinc-100 dark:hover:text-black text-zinc-900 dark:text-zinc-200 border border-zinc-300 dark:border-zinc-800 transition-all shadow-sm"
            title="Open Obligations &amp; MCP Studio"
          >
            MATRIX
          </Link>
        </div>
      </div>

      {/* Deal-Room Modal Triggered Directly from Card */}
      <DealRoomAccessModal
        isOpen={dealRoomOpen}
        onClose={() => setDealRoomOpen(false)}
        contractId={contract.id}
      />

      {/* PDF Document Viewer Modal */}
      <PdfDocumentViewerModal
        isOpen={pdfModalOpen}
        onClose={() => setPdfModalOpen(false)}
        contractId={contract.id}
        documentName={selectedPdfName}
      />
    </div>
  );
}
