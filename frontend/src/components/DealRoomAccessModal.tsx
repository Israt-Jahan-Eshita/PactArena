'use client';

import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { 
  X, 
  ShieldCheck, 
  Users, 
  UserPlus, 
  Lock, 
  Unlock, 
  History, 
  RefreshCw, 
  AlertTriangle, 
  CheckCircle2, 
  Power, 
  ShieldAlert, 
  FileText 
} from 'lucide-react';
import { api } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';

interface DealRoomAccessModalProps {
  isOpen: boolean;
  onClose: () => void;
  contractId: string;
}

export default function DealRoomAccessModal({
  isOpen,
  onClose,
  contractId,
}: DealRoomAccessModalProps) {
  const [mounted, setMounted] = useState(false);
  const { user } = useAuth();
  const isAdmin = user?.role === 'SUPER_ADMIN';

  const [members, setMembers] = useState<any[]>([]);
  const [auditDiffs, setAuditDiffs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  // New member form
  const [showAddForm, setShowAddForm] = useState(true); // Always visible by default
  const [newEmail, setNewEmail] = useState('');
  const [newName, setNewName] = useState('');
  const [newRole, setNewRole] = useState<'CLIENT' | 'ASSIGNED_STAFF' | 'LEGAL_AUDITOR' | 'VENDOR'>('CLIENT');
  const [submittingMember, setSubmittingMember] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (isOpen) {
      const origBodyOverflow = document.body.style.overflow;
      const origHtmlOverflow = document.documentElement.style.overflow;
      document.body.style.overflow = 'hidden';
      document.documentElement.style.overflow = 'hidden';
      document.body.classList.add('modal-backdrop-open');
      document.documentElement.classList.add('modal-backdrop-open');
      loadDealRoomData();

      return () => {
        document.body.style.overflow = origBodyOverflow || 'unset';
        document.documentElement.style.overflow = origHtmlOverflow || 'unset';
        document.body.classList.remove('modal-backdrop-open');
        document.documentElement.classList.remove('modal-backdrop-open');
      };
    }
  }, [isOpen, contractId]);

  const loadDealRoomData = async () => {
    try {
      setLoading(true);
      const res = await api.get(`/api/contracts/${contractId}/deal-room`);
      setMembers(res.data.members || []);
      setAuditDiffs(res.data.audit_diffs || []);
    } catch (err) {
      console.warn('Could not load deal-room data:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleStatus = async (member: any) => {
    setTogglingId(member.id);
    setNotice(null);
    try {
      const nextStatus = member.status === 'ACTIVE' ? 'DISABLED' : 'ACTIVE';
      const res = await api.patch(
        `/api/contracts/${contractId}/deal-room/members/${member.id}/status`,
        { status: nextStatus }
      );
      setMembers((prev) =>
        prev.map((m) => (m.id === member.id ? { ...m, status: nextStatus } : m))
      );
      setNotice(
        `Member ${member.full_name} is now ${nextStatus}. Audit log entry recorded.`
      );
      // Reload audit diffs
      const diffsRes = await api.get(`/api/contracts/${contractId}/deal-room/audit-diffs`);
      setAuditDiffs(diffsRes.data || []);
    } catch (err: any) {
      setNotice('Failed to update member status. Verify network connectivity.');
    } finally {
      setTogglingId(null);
    }
  };

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEmail.trim()) return;
    setSubmittingMember(true);
    setNotice(null);
    try {
      const res = await api.post(`/api/contracts/${contractId}/deal-room/members`, {
        user_email: newEmail.trim(),
        full_name: newName.trim() || newEmail.split('@')[0],
        deal_role: newRole,
      });
      setMembers((prev) => [...prev, res.data]);
      setNewEmail('');
      setNewName('');
      setShowAddForm(false);
      setNotice(`Member ${res.data.full_name} provisioned into Deal-Room under NDA.`);
      // Reload audit diffs
      const diffsRes = await api.get(`/api/contracts/${contractId}/deal-room/audit-diffs`);
      setAuditDiffs(diffsRes.data || []);
    } catch (err: any) {
      setNotice('Failed to provision member.');
    } finally {
      setSubmittingMember(false);
    }
  };

  if (!isOpen || !mounted) return null;

  return createPortal(
    <div 
      className="fixed inset-0 z-[99999] flex items-center justify-center p-3 sm:p-6 bg-black/90 backdrop-blur-md animate-fadeIn font-sans"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div 
        className="w-full max-w-4xl max-h-[88vh] flex flex-col glass-panel rounded-2xl bracket-card border border-zinc-300 dark:border-zinc-700 shadow-2xl overflow-hidden bg-white dark:bg-zinc-950"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Sticky Top Header */}
        <div className="px-6 py-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between shrink-0 bg-zinc-50 dark:bg-zinc-900/80">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-zinc-950 dark:bg-zinc-100 text-white dark:text-black flex items-center justify-center font-bold text-sm shadow-md">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono tracking-widest text-zinc-500 uppercase font-semibold">
                  VIRTUAL DEAL-ROOM &amp; ETHICAL WALL
                </span>
                <span className="text-[9px] font-mono font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
                  NDA PROTECTED
                </span>
                <span className="text-[10px] font-mono text-zinc-400">
                  ID: {contractId}
                </span>
              </div>
              <h2 className="text-base sm:text-lg font-black text-zinc-950 dark:text-zinc-100 uppercase tracking-tight mt-0.5">
                Contract Participant Assignment &amp; Access Governance
              </h2>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-lg text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-200 dark:hover:bg-zinc-800 transition-colors"
            title="Close Deal-Room"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {notice && (
            <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/80 border border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs flex items-center justify-between shadow-sm">
              <span className="flex items-center gap-2 font-medium">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                <span>{notice}</span>
              </span>
              <button onClick={() => setNotice(null)} className="text-xs font-bold hover:underline">
                Dismiss
              </button>
            </div>
          )}

          {/* Section 1: Prominent Assign New Member Form */}
          <div className="p-4 sm:p-5 rounded-xl bg-zinc-50 dark:bg-zinc-900/60 border border-zinc-300 dark:border-zinc-700/80 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <UserPlus className="w-4 h-4 text-zinc-950 dark:text-zinc-100" />
                <h3 className="text-xs font-bold text-zinc-950 dark:text-zinc-100 uppercase tracking-wide">
                  Assign New Person to this Contract Deal-Room
                </h3>
              </div>
              <span className="text-[10px] font-mono text-zinc-500">Super Admin / Counsel Provisioning</span>
            </div>
            <p className="text-[11px] text-zinc-500 font-medium">
              Add client executives, assigned engineers, or external counsel. They will be granted Ethical Wall access to this specific contract under strict NDA.
            </p>

            {isAdmin ? (
              <form onSubmit={handleAddMember} className="space-y-3 pt-1">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="text-[10px] uppercase font-mono font-bold text-zinc-600 dark:text-zinc-400 block mb-1">
                      Email Address *
                    </label>
                    <input
                      type="email"
                      required
                      placeholder="e.g. client.exec@partner.com"
                      value={newEmail}
                      onChange={(e) => setNewEmail(e.target.value)}
                      className="w-full p-2.5 rounded-lg bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 text-xs text-zinc-950 dark:text-zinc-100 focus:outline-none focus:border-black dark:focus:border-white shadow-sm"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] uppercase font-mono font-bold text-zinc-600 dark:text-zinc-400 block mb-1">
                      Full Name &amp; Title
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. John Doe (Client VP)"
                      value={newName}
                      onChange={(e) => setNewName(e.target.value)}
                      className="w-full p-2.5 rounded-lg bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 text-xs text-zinc-950 dark:text-zinc-100 focus:outline-none focus:border-black dark:focus:border-white shadow-sm"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] uppercase font-mono font-bold text-zinc-600 dark:text-zinc-400 block mb-1">
                      Deal Role
                    </label>
                    <select
                      value={newRole}
                      onChange={(e) => setNewRole(e.target.value as any)}
                      className="w-full p-2.5 rounded-lg bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 text-xs font-mono text-zinc-950 dark:text-zinc-100 focus:outline-none focus:border-black dark:focus:border-white shadow-sm font-semibold"
                    >
                      <option value="CLIENT">CLIENT (External Counterparty)</option>
                      <option value="ASSIGNED_STAFF">ASSIGNED STAFF (Internal Team)</option>
                      <option value="LEGAL_AUDITOR">LEGAL AUDITOR (Counsel)</option>
                      <option value="VENDOR">VENDOR (Subcontractor)</option>
                    </select>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-1">
                  <button
                    type="submit"
                    disabled={submittingMember || !newEmail.trim()}
                    className="px-5 py-2 rounded-lg bg-zinc-950 hover:bg-black dark:bg-zinc-100 dark:hover:bg-white text-white dark:text-black font-bold text-xs shadow-md flex items-center gap-1.5 transition-all disabled:opacity-50"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>{submittingMember ? 'Provisioning...' : 'Assign Person to Contract'}</span>
                  </button>
                </div>
              </form>
            ) : (
              <div className="p-3.5 rounded-lg bg-zinc-100 dark:bg-zinc-800/60 border border-zinc-200 dark:border-zinc-700 text-xs text-zinc-600 dark:text-zinc-300 flex items-center justify-between font-mono">
                <span className="flex items-center gap-2 font-medium">
                  <Lock className="w-4 h-4 text-zinc-500 shrink-0" />
                  <span>VIEW-ONLY AUDIT MODE: Super Admin privilege required to assign new participants.</span>
                </span>
                <span className="text-[10px] text-zinc-400 shrink-0">Switch to Super Admin in profile</span>
              </div>
            )}
          </div>

          {/* Section 2: Authorized Members & 1-Click Soft-Toggle */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xs font-bold text-zinc-950 dark:text-zinc-100 uppercase tracking-wide flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <span>Assigned Deal Participants ({members.length})</span>
                </h3>
                <p className="text-[11px] text-zinc-500 font-medium">
                  Ethical Wall Isolation: Only active assigned members and client can access this contract deal.
                </p>
              </div>
              <span className="text-[10px] font-mono text-zinc-400">
                {members.filter((m) => m.status === 'ACTIVE').length} Active, {members.filter((m) => m.status === 'DISABLED').length} Disabled
              </span>
            </div>

            {/* Members Table */}
            <div className="border border-zinc-200 dark:border-zinc-800 rounded-xl overflow-hidden shadow-sm">
              <table className="w-full text-left text-xs font-mono">
                <thead className="bg-zinc-100 dark:bg-zinc-900 text-[10px] text-zinc-600 dark:text-zinc-400 uppercase tracking-wider font-bold border-b border-zinc-200 dark:border-zinc-800">
                  <tr>
                    <th className="p-3">Participant</th>
                    <th className="p-3">Role</th>
                    <th className="p-3">Access Status</th>
                    <th className="p-3 text-right">Access Soft-Toggle</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800 bg-white dark:bg-zinc-900/40 font-sans">
                  {members.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="p-6 text-center text-zinc-500 font-mono">
                        No members assigned yet. Use the form above to assign people to this contract.
                      </td>
                    </tr>
                  ) : (
                    members.map((m) => {
                      const isActive = m.status === 'ACTIVE';
                      return (
                        <tr key={m.id} className="hover:bg-zinc-50 dark:hover:bg-zinc-800/40 transition-colors">
                          <td className="p-3">
                            <div className="font-bold text-zinc-950 dark:text-zinc-100 leading-snug">
                              {m.full_name}
                            </div>
                            <div className="text-[11px] font-mono text-zinc-500">{m.user_email}</div>
                          </td>
                          <td className="p-3">
                            <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded border ${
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
                          </td>
                          <td className="p-3">
                            <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                              isActive
                                ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800'
                                : 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300 border border-rose-300 dark:border-rose-800'
                            }`}>
                              <span className={`w-1.5 h-1.5 rounded-full ${isActive ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'}`} />
                              <span>{m.status}</span>
                            </span>
                          </td>
                          <td className="p-3 text-right">
                            <button
                              onClick={() => handleToggleStatus(m)}
                              disabled={!isAdmin || togglingId === m.id}
                              className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold transition-all shadow-sm inline-flex items-center gap-1.5 ${
                                !isAdmin
                                  ? 'opacity-40 cursor-not-allowed bg-zinc-100 text-zinc-400 border border-zinc-200 dark:bg-zinc-800 dark:text-zinc-500 dark:border-zinc-700'
                                  : isActive
                                  ? 'bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-300 dark:bg-rose-950/70 dark:text-rose-300 dark:border-rose-800 cursor-pointer'
                                  : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-300 dark:bg-emerald-950/70 dark:text-emerald-300 dark:border-emerald-800 cursor-pointer'
                              }`}
                              title={!isAdmin ? 'Super Admin privilege required to toggle access' : isActive ? 'Soft-Disable member (preserves audit logs)' : 'Re-activate member access'}
                            >
                              <Power className="w-3.5 h-3.5" />
                              <span>{togglingId === m.id ? 'Updating...' : !isAdmin ? 'Admin Only' : isActive ? 'Disable Access' : 'Enable Access'}</span>
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
            <p className="text-[10px] font-mono text-zinc-500">
              * Soft-Disable Policy: When a deal concludes or relations terminate, disabling prevents access while permanently preserving the cryptographic audit trail for court/dispute review.
            </p>
          </div>

          {/* Section 3: Transparent Audit Diff Feed */}
          <div className="space-y-3 pt-3 border-t border-zinc-200 dark:border-zinc-800">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xs font-bold text-zinc-950 dark:text-zinc-100 uppercase tracking-wide flex items-center gap-2">
                  <History className="w-4 h-4 text-zinc-700 dark:text-zinc-300" />
                  <span>Transparent Audit Diff Feed (Anti-Tampering)</span>
                </h3>
                <p className="text-[11px] text-zinc-500 font-medium">
                  Live immutable change-log: Any rule adjustments, redline applications, or status shifts are broadcasted transparently.
                </p>
              </div>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 font-bold border border-zinc-300 dark:border-zinc-700">
                IMMUTABLE POSTGRESQL
              </span>
            </div>

            <div className="border border-zinc-200 dark:border-zinc-800 rounded-xl overflow-hidden max-h-[220px] overflow-y-auto shadow-sm">
              <div className="divide-y divide-zinc-200 dark:divide-zinc-800 text-xs font-mono">
                {auditDiffs.length === 0 ? (
                  <div className="p-4 text-center text-zinc-500 font-mono">
                    No audit diffs recorded yet.
                  </div>
                ) : (
                  auditDiffs.map((diff) => (
                    <div key={diff.id} className="p-3 hover:bg-zinc-50 dark:hover:bg-zinc-900/50 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-zinc-950 text-white dark:bg-zinc-100 dark:text-black">
                            {diff.action_type}
                          </span>
                          <span className="text-[11px] font-bold text-zinc-950 dark:text-zinc-100">
                            {diff.actor_email} ({diff.actor_role})
                          </span>
                        </div>
                        <p className="text-[11px] text-zinc-700 dark:text-zinc-300 font-sans font-normal">
                          {diff.diff_summary}
                        </p>
                      </div>

                      <div className="text-[10px] text-zinc-500 font-mono shrink-0">
                        {new Date(diff.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}

