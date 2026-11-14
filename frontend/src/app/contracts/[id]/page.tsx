'use client';

import React, { useEffect, useState, use } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { 
  ArrowLeft, 
  Users, 
  GitFork, 
  Activity, 
  Calendar, 
  RefreshCw, 
  AlertCircle,
  FileText,
  FolderLock,
  UserPlus,
  Power,
  ShieldCheck,
  History,
  ExternalLink,
  ChevronRight,
  ShieldAlert,
  BookOpen,
  Trash2
} from 'lucide-react';
import { api } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { useVault } from '@/context/VaultContext';
import DealRoomAccessModal from '@/components/DealRoomAccessModal';
import PdfDocumentViewerModal from '@/components/PdfDocumentViewerModal';

export default function ContractDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const contractId = resolvedParams.id;
  const router = useRouter();

  const [contract, setContract] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [dealRoomOpen, setDealRoomOpen] = useState(false);
  const [pdfViewerOpen, setPdfViewerOpen] = useState(false);
  const [selectedDocName, setSelectedDocName] = useState<string>('');
  const [togglingMemberId, setTogglingMemberId] = useState<string | null>(null);
  const [deletingDoc, setDeletingDoc] = useState<string | null>(null);

  const { user } = useAuth();
  const isAdmin = user?.role === 'SUPER_ADMIN';
  const { openVaultForContract, findings } = useVault();
  const docFindings = findings.filter((f) => f.contractId === contractId);

  useEffect(() => {
    loadContract();
  }, [contractId]);

  const loadContract = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/api/contracts/${contractId}`);
      setContract(res.data);
    } catch (err) {
      console.error('Failed to load contract details:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenPdf = (filename: string) => {
    setSelectedDocName(filename);
    setPdfViewerOpen(true);
  };

  const handleDeleteContract = async () => {
    if (!window.confirm(`Delete contract repository "${contract?.title || contractId}" and all its documents?`)) {
      return;
    }
    try {
      await api.delete(`/api/contracts/${contractId}`);
      router.push('/hub');
    } catch (err) {
      console.error('Failed to delete contract:', err);
      router.push('/hub');
    }
  };

  const handleDeleteDocument = async (e: React.MouseEvent, filename: string) => {
    e.stopPropagation();
    if (!contract) return;
    try {
      setDeletingDoc(filename);
      const res = await api.delete(
        `/api/contracts/${contractId}/documents?filename=${encodeURIComponent(filename)}`
      );
      setContract({
        ...contract,
        attached_files:
          res.data?.attached_files ??
          (contract.attached_files || []).filter((f: string) => f !== filename),
        overall_risk_score: res.data?.updated_overall_risk_score ?? contract.overall_risk_score,
      });
    } catch (err) {
      console.error('Failed to delete document:', err);
      setContract({
        ...contract,
        attached_files: (contract.attached_files || []).filter((f: string) => f !== filename),
      });
    } finally {
      setDeletingDoc(null);
    }
  };

  const handleToggleMember = async (member: any) => {
    setTogglingMemberId(member.id);
    try {
      const nextStatus = member.status === 'ACTIVE' ? 'DISABLED' : 'ACTIVE';
      await api.patch(
        `/api/contracts/${contractId}/deal-room/members/${member.id}/status`,
        { status: nextStatus }
      );
      await loadContract();
    } catch (err) {
      console.error('Failed to toggle member status:', err);
    } finally {
      setTogglingMemberId(null);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3">
        <RefreshCw className="w-8 h-8 text-zinc-950 dark:text-zinc-100 animate-spin" />
        <span className="text-xs text-zinc-500 font-mono">Loading Contract Repository &amp; Ethical Wall...</span>
      </div>
    );
  }

  if (!contract) {
    return (
      <div className="max-w-xl mx-auto my-16 p-8 text-center glass-panel rounded-2xl border border-zinc-300 dark:border-zinc-800 space-y-4">
        <AlertCircle className="w-10 h-10 text-rose-500 mx-auto" />
        <h2 className="text-base font-bold text-zinc-950 dark:text-zinc-100">Contract Not Found</h2>
        <p className="text-xs text-zinc-500">The requested contract repository could not be located.</p>
        <Link href="/hub" className="inline-block px-4 py-2 bg-zinc-950 text-white dark:bg-zinc-100 dark:text-black rounded-lg text-xs font-bold">
          Return to Document Hub
        </Link>
      </div>
    );
  }

  const riskScore = Math.round(contract.overall_risk_score || 78);
  const isCritical = riskScore >= 75;
  const isModerate = riskScore >= 45 && riskScore < 75;

  const rawAttachedFiles: string[] = contract.attached_files || [
    `${contract.title.replace(/\s+/g, '_')}.pdf`
  ];
  const attachedFiles: string[] = Array.from(new Set(rawAttachedFiles));
  const members = contract.deal_members || [];
  const auditDiffs = contract.audit_diffs || [];

  return (
    <div className="relative min-h-screen pt-6 pb-32 px-4 sm:px-8 max-w-7xl mx-auto z-20 font-sans space-y-6">
      {/* Top Header & Breadcrumb */}
      <div className="glass-panel p-5 rounded-2xl bracket-card border border-zinc-200 dark:border-zinc-800 shadow-md flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            href="/hub"
            className="p-2 rounded-xl bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-900 dark:text-zinc-100 border border-zinc-300 dark:border-zinc-700 transition-colors shadow-sm"
            title="Return to Document Hub"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[10px] font-mono tracking-widest text-zinc-500 uppercase font-semibold">
                CONTRACT REPOSITORY &amp; GOVERNANCE
              </span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-zinc-100 text-zinc-900 dark:bg-zinc-800 dark:text-zinc-200 border border-zinc-300 dark:border-zinc-700 font-semibold">
                {contract.jurisdiction}
              </span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-zinc-950 text-white dark:bg-zinc-100 dark:text-black font-bold">
                {contract.playbook_used}
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-zinc-950 dark:text-zinc-100 uppercase tracking-tight mt-1">
              {contract.title}
            </h1>
            <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-0.5">
              Counterparty: <span className="font-semibold text-zinc-900 dark:text-zinc-200">{contract.counterparty_name}</span> · ID: <span className="font-mono text-zinc-500">{contract.id}</span>
            </p>
          </div>
        </div>

        {/* Risk Radial Badge & Quick Actions */}
        <div className="flex items-center gap-4 shrink-0">
          <button
            onClick={handleDeleteContract}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/60 dark:hover:bg-rose-900/70 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 text-xs font-bold transition-colors shadow-sm"
            title="Delete this entire contract repository"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Delete Contract</span>
          </button>
          <div className="flex items-center gap-3">
            <div className="text-right">
              <span className="text-[10px] font-mono uppercase text-zinc-500 block font-semibold">Overall Risk Score</span>
              <span className={`text-xl font-mono font-extrabold ${
                isCritical ? 'text-rose-600 dark:text-rose-400' : isModerate ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400'
              }`}>
                {riskScore} / 100
              </span>
              <span className="text-[9px] font-mono text-zinc-400 block">
                Dynamic CUAD weighted average
              </span>
            </div>
            <div className={`w-12 h-12 rounded-full border-2 flex items-center justify-center font-mono font-bold text-sm ${
              isCritical
                ? 'border-rose-500 text-rose-700 bg-rose-50 dark:bg-rose-950/50 dark:text-rose-400'
                : isModerate
                ? 'border-amber-500 text-amber-700 bg-amber-50 dark:bg-amber-950/50 dark:text-amber-400'
                : 'border-emerald-500 text-emerald-700 bg-emerald-50 dark:bg-emerald-950/50 dark:text-emerald-400'
            }`}>
              {riskScore}
            </div>
          </div>
        </div>
      </div>

      {/* Main Grid: Uploaded PDFs & Assigned People */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Section 1: Uploaded PDFs & Attached Contract Documents */}
        <div className="glass-panel p-5 rounded-2xl bracket-card border border-zinc-200 dark:border-zinc-800 shadow-md space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-zinc-200 dark:border-zinc-800">
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-zinc-950 dark:text-zinc-100" />
              <h2 className="text-xs font-mono font-bold uppercase tracking-wider text-zinc-950 dark:text-zinc-100">
                Contract Documents ({attachedFiles.length})
              </h2>
            </div>
            <button
              onClick={() => openVaultForContract(contract.id)}
              className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-900 dark:text-zinc-100 border border-zinc-300 dark:border-zinc-700 text-[11px] font-semibold transition-colors shadow-sm"
            >
              <FolderLock className="w-3.5 h-3.5 text-rose-500" />
              <span>Evidence Vault ({docFindings.length})</span>
            </button>
          </div>

          <p className="text-xs text-zinc-500">
            Click any document to open and inspect the parsed text and extracted clauses, or delete individual PDFs:
          </p>

          <div className="space-y-2">
            {attachedFiles.map((filename, idx) => (
              <div
                key={idx}
                onClick={() => handleOpenPdf(filename)}
                className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-900/60 border border-zinc-200 dark:border-zinc-800/80 hover:border-black dark:hover:border-white transition-all cursor-pointer flex items-center justify-between gap-3 text-xs group"
              >
                <div className="flex items-center gap-2.5 truncate">
                  <div className="w-7 h-7 rounded-lg bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0 border border-rose-200 dark:border-rose-900/40">
                    <FileText className="w-4 h-4" />
                  </div>
                  <div className="truncate">
                    <span className="font-bold text-zinc-950 dark:text-zinc-100 truncate block group-hover:text-rose-600 transition-colors">
                      {filename}
                    </span>
                    <span className="text-[10px] font-mono text-zinc-500">
                      Parsed &amp; Masked · {contract.clauses?.length || 0} Clauses Extracted
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span className="px-2.5 py-1 rounded-md text-[11px] font-mono font-bold bg-white dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 border border-zinc-300 dark:border-zinc-700 group-hover:border-black dark:group-hover:border-white transition-all flex items-center gap-1">
                    <BookOpen className="w-3 h-3 text-zinc-500" />
                    <span>Open PDF</span>
                  </span>
                  <button
                    type="button"
                    onClick={(e) => handleDeleteDocument(e, filename)}
                    disabled={deletingDoc === filename}
                    className="p-1.5 rounded-md bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/60 dark:hover:bg-rose-900 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-800 transition-colors"
                    title={`Delete PDF "${filename}"`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Section 2: Assigned Stakeholders / Deal-Room Members */}
        <div className="glass-panel p-5 rounded-2xl bracket-card border border-zinc-200 dark:border-zinc-800 shadow-md space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-zinc-200 dark:border-zinc-800">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-zinc-950 dark:text-zinc-100" />
              <h2 className="text-xs font-mono font-bold uppercase tracking-wider text-zinc-950 dark:text-zinc-100">
                Assigned Contract Participants ({members.length})
              </h2>
            </div>
            {isAdmin && (
              <button
                onClick={() => setDealRoomOpen(true)}
                className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-zinc-950 hover:bg-black dark:bg-zinc-100 dark:hover:bg-white text-white dark:text-black text-[11px] font-bold transition-all shadow-sm"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Add Participant</span>
              </button>
            )}
          </div>

          <p className="text-xs text-zinc-500">
            Ethical Wall Isolation: Only active assigned individuals have authorized access to this contract:
          </p>

          <div className="space-y-2">
            {members.map((m: any) => {
              const isActive = m.status === 'ACTIVE';
              return (
                <div
                  key={m.id}
                  className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-900/60 border border-zinc-200 dark:border-zinc-800/80 flex items-center justify-between gap-3 text-xs"
                >
                  <div className="space-y-0.5 truncate">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-zinc-950 dark:text-zinc-100 truncate">
                        {m.full_name}
                      </span>
                      <span className={`text-[9px] font-mono font-bold px-1.5 py-0.2 rounded border ${
                        m.deal_role === 'CLIENT'
                          ? 'bg-zinc-100 text-zinc-900 border-zinc-400 dark:bg-zinc-800 dark:text-zinc-200'
                          : m.deal_role === 'LEGAL_AUDITOR'
                          ? 'bg-amber-50 text-amber-800 border-amber-300 dark:bg-amber-950 dark:text-amber-300'
                          : m.deal_role === 'VENDOR'
                          ? 'bg-zinc-200 text-zinc-800 border-zinc-400 dark:bg-zinc-800 dark:text-zinc-400'
                          : 'bg-zinc-950 text-white dark:bg-zinc-100 dark:text-black'
                      }`}>
                        {m.deal_role}
                      </span>
                    </div>
                    <div className="text-[11px] font-mono text-zinc-500 truncate">{m.user_email}</div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                      isActive
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800'
                        : 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300 border border-rose-300 dark:border-rose-800'
                    }`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${isActive ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                      <span>{m.status}</span>
                    </span>

                    <button
                      onClick={() => handleToggleMember(m)}
                      disabled={!isAdmin || togglingMemberId === m.id}
                      className={`px-2.5 py-1 rounded-md text-[10px] font-mono font-bold transition-all border ${
                        !isAdmin
                          ? 'opacity-40 cursor-not-allowed bg-zinc-100 text-zinc-400 border-zinc-200 dark:bg-zinc-800 dark:text-zinc-500 dark:border-zinc-700'
                          : isActive
                          ? 'bg-rose-50 hover:bg-rose-100 text-rose-700 border-rose-300 dark:bg-rose-950/70 dark:text-rose-300 dark:border-rose-800 cursor-pointer'
                          : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-300 dark:bg-emerald-950/70 dark:text-emerald-300 dark:border-emerald-800 cursor-pointer'
                      }`}
                      title={!isAdmin ? 'Super Admin privilege required to toggle access' : isActive ? 'Soft-Disable member' : 'Reactivate member'}
                    >
                      {togglingMemberId === m.id ? '...' : !isAdmin ? 'Admin Only' : isActive ? 'Disable' : 'Enable'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>



      {/* Section 4: Tamper-Evident Contract Audit Diff Log */}
      <div className="glass-panel p-5 rounded-2xl bracket-card border border-zinc-200 dark:border-zinc-800 shadow-md space-y-3">
        <div className="flex items-center justify-between pb-3 border-b border-zinc-200 dark:border-zinc-800">
          <div className="flex items-center gap-2">
            <History className="w-4 h-4 text-zinc-950 dark:text-zinc-100" />
            <h2 className="text-xs font-mono font-bold uppercase tracking-wider text-zinc-950 dark:text-zinc-100">
              Contract Tamper-Evident Audit Log ({auditDiffs.length})
            </h2>
          </div>
          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-300 dark:bg-emerald-950 dark:text-emerald-300 dark:border-emerald-800 font-bold">
            IMMUTABLE POSTGRESQL RECORD
          </span>
        </div>

        <div className="space-y-2 max-h-[220px] overflow-y-auto">
          {auditDiffs.length === 0 ? (
            <div className="p-4 text-center text-xs font-mono text-zinc-500">
              No audit diffs recorded for this contract yet.
            </div>
          ) : (
            auditDiffs.map((diff: any) => (
              <div
                key={diff.id}
                className="p-3 rounded-lg bg-zinc-50 dark:bg-zinc-900/60 border border-zinc-200 dark:border-zinc-800 text-xs font-mono flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="px-1.5 py-0.2 rounded text-[10px] font-bold bg-zinc-950 text-white dark:bg-zinc-100 dark:text-black">
                      {diff.action_type}
                    </span>
                    <span className="font-bold text-zinc-950 dark:text-zinc-100">
                      {diff.actor_email} ({diff.actor_role})
                    </span>
                  </div>
                  <p className="text-[11px] text-zinc-600 dark:text-zinc-300 font-sans mt-0.5">
                    {diff.diff_summary}
                  </p>
                </div>
                <div className="text-[10px] text-zinc-400 shrink-0">
                  {new Date(diff.timestamp).toLocaleString()}
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Deal-Room Access Modal */}
      <DealRoomAccessModal
        isOpen={dealRoomOpen}
        onClose={() => setDealRoomOpen(false)}
        contractId={contract.id}
      />

      {/* PDF Document Viewer Modal */}
      <PdfDocumentViewerModal
        isOpen={pdfViewerOpen}
        onClose={() => setPdfViewerOpen(false)}
        contractId={contract.id}
        documentName={selectedDocName}
      />
    </div>
  );
}
