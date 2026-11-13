'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { 
  User, 
  Shield, 
  ShieldCheck, 
  Key, 
  Building2, 
  Mail, 
  CheckCircle2, 
  ArrowLeft, 
  LogOut, 
  FileText, 
  Cpu, 
  Activity, 
  Settings, 
  FolderLock, 
  Sparkles,
  Lock,
  Unlock,
  RefreshCw
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useVault } from '@/context/VaultContext';

export default function ProfilePage() {
  const router = useRouter();
  const { user, isDemoAccount, logout, demoSwitch } = useAuth();
  const { findings, openVaultForContract } = useVault();
  const [switching, setSwitching] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  const isAdmin = user?.role === 'SUPER_ADMIN';
  const userInitial = user?.full_name ? user.full_name.charAt(0).toUpperCase() : user?.email ? user.email.charAt(0).toUpperCase() : 'U';

  const handleRoleToggle = async () => {
    setSwitching(true);
    setFeedbackMsg(null);
    const nextRole = isAdmin ? 'USER' : 'SUPER_ADMIN';
    try {
      await demoSwitch(nextRole);
      setFeedbackMsg(`Security role switched to ${nextRole === 'SUPER_ADMIN' ? 'Super Admin' : 'Standard User'}`);
    } catch (e) {
      setFeedbackMsg('Role switch failed. Ensure backend service is reachable.');
    } finally {
      setSwitching(false);
    }
  };

  const handleSignOut = () => {
    logout();
    router.push('/login');
  };

  if (!user) {
    return (
      <div className="min-h-[80vh] flex flex-col items-center justify-center p-4 font-sans text-center space-y-4">
        <div className="w-12 h-12 rounded-xl bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center text-zinc-600 dark:text-zinc-300">
          <User className="w-6 h-6" />
        </div>
        <h2 className="text-lg font-bold text-zinc-950 dark:text-zinc-100">
          No Active Session Found
        </h2>
        <p className="text-xs text-zinc-600 dark:text-zinc-400 max-w-sm">
          Please sign in with your enterprise credentials or use a test account to inspect your profile.
        </p>
        <Link
          href="/login"
          className="px-5 py-2.5 rounded-lg bg-zinc-950 hover:bg-black dark:bg-zinc-100 dark:hover:bg-white text-white dark:text-black font-bold text-xs shadow-md transition-all"
        >
          Go to Sign In Portal
        </Link>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen pt-8 pb-32 px-4 sm:px-6 max-w-5xl mx-auto z-20 font-sans space-y-6">
      {/* Top Header & Breadcrumb */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-zinc-200 dark:border-zinc-800">
        <div className="flex items-center gap-3">
          <Link
            href="/hub"
            className="p-2 rounded-lg bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-900 dark:text-zinc-200 border border-zinc-300 dark:border-zinc-700 transition-colors shadow-sm"
            title="Return to Document Hub"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono tracking-widest text-zinc-500 uppercase font-semibold">
                IDENTITY &amp; ACCESS
              </span>
              <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-200 border border-zinc-300 dark:border-zinc-700">
                ACTIVE SESSION
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-zinc-950 dark:text-zinc-100 uppercase tracking-tight mt-0.5">
              User &amp; Admin Profile Console
            </h1>
          </div>
        </div>

        <button
          onClick={handleSignOut}
          className="flex items-center gap-2 px-3.5 py-2 rounded-lg bg-white hover:bg-rose-50 text-rose-600 border border-rose-300 dark:bg-zinc-900 dark:hover:bg-rose-950/40 dark:text-rose-400 dark:border-rose-900/60 text-xs font-bold transition-colors shadow-sm self-start sm:self-center"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Sign Out</span>
        </button>
      </div>

      {feedbackMsg && (
        <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/80 border border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs flex items-center justify-between shadow-sm">
          <span className="flex items-center gap-2 font-medium">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
            <span>{feedbackMsg}</span>
          </span>
          <button
            onClick={() => setFeedbackMsg(null)}
            className="text-xs font-bold hover:underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Main Profile Grid */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
        {/* Left Column: User Card (5 Cols) */}
        <div className="md:col-span-5 glass-panel rounded-xl p-6 bracket-card border border-zinc-200 dark:border-zinc-700/60 shadow-lg space-y-6">
          {/* Avatar and Primary Identity */}
          <div className="flex flex-col items-center text-center space-y-3 pb-6 border-b border-zinc-200 dark:border-zinc-800">
            <div className="w-20 h-20 rounded-full bg-zinc-950 text-white dark:bg-zinc-100 dark:text-black font-black text-2xl flex items-center justify-center shadow-xl border-4 border-zinc-200 dark:border-zinc-800">
              {userInitial}
            </div>

            <div>
              <h2 className="text-lg font-black text-zinc-950 dark:text-zinc-100 tracking-tight">
                {user.full_name || 'Authenticated User'}
              </h2>
              <p className="text-xs text-zinc-600 dark:text-zinc-400 font-mono mt-0.5">
                {user.email}
              </p>
            </div>

            <div className="flex items-center gap-2 pt-1">
              <span className={`text-[10px] font-mono font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider ${
                isAdmin
                  ? 'bg-zinc-950 text-white dark:bg-zinc-100 dark:text-black shadow-sm'
                  : 'bg-zinc-100 text-zinc-800 dark:bg-zinc-800 dark:text-zinc-300 border border-zinc-300 dark:border-zinc-700'
              }`}>
                {isAdmin ? 'SUPER_ADMIN (RULES & CONFIG)' : 'USER (CLIENT / COUNSEL)'}
              </span>
            </div>
          </div>

          {/* Account Details */}
          <div className="space-y-3 text-xs">
            <div className="flex items-center justify-between py-1.5 border-b border-zinc-100 dark:border-zinc-800/60">
              <span className="text-zinc-500 font-medium flex items-center gap-1.5">
                <Building2 className="w-3.5 h-3.5" />
                <span>Organization Type:</span>
              </span>
              <span className="font-semibold text-zinc-900 dark:text-zinc-200">
                {user.organization_type}
              </span>
            </div>

            <div className="flex items-center justify-between py-1.5 border-b border-zinc-100 dark:border-zinc-800/60">
              <span className="text-zinc-500 font-medium flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                <span>PII Shield Status:</span>
              </span>
              <span className="font-semibold font-mono text-emerald-600 dark:text-emerald-400">
                ACTIVE (AUTO-MASKED)
              </span>
            </div>

            <div className="flex items-center justify-between py-1.5 border-b border-zinc-100 dark:border-zinc-800/60">
              <span className="text-zinc-500 font-medium flex items-center gap-1.5">
                <FolderLock className="w-3.5 h-3.5 text-rose-500" />
                <span>Saved Evidence Findings:</span>
              </span>
              <span className="font-bold font-mono text-zinc-900 dark:text-zinc-100">
                {findings.length} Items in Vault
              </span>
            </div>
          </div>

          {/* 1-Click Role Switcher (Demo Accounts Only) */}
          <div className="pt-2">
            {isDemoAccount ? (
              <div className="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-900/60 border border-zinc-200 dark:border-zinc-800 space-y-2.5">
                <span className="text-[10px] font-mono text-zinc-600 dark:text-zinc-400 font-bold block uppercase tracking-wider">
                  DEMO ROLE SWITCHER
                </span>
                <p className="text-[11px] text-zinc-600 dark:text-zinc-400 leading-relaxed font-normal">
                  Toggle between <strong className="text-zinc-900 dark:text-zinc-100">Standard User</strong> (view &amp; simulate only) and <strong className="text-zinc-900 dark:text-zinc-100">Super Admin</strong> (edit, assign &amp; save).
                </p>
                <button
                  type="button"
                  onClick={handleRoleToggle}
                  disabled={switching}
                  className="w-full py-2 px-3 rounded-lg bg-zinc-900 hover:bg-black dark:bg-zinc-100 dark:hover:bg-white text-white dark:text-black font-bold text-xs transition-all shadow-md flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {switching ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Switching Role...</span>
                    </>
                  ) : (
                    <>
                      <span>Switch to {isAdmin ? 'Standard User' : 'Super Admin'} Role</span>
                    </>
                  )}
                </button>
              </div>
            ) : (
              <div className="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-900/60 border border-zinc-200 dark:border-zinc-800 space-y-1.5">
                <span className="text-[10px] font-mono text-zinc-600 dark:text-zinc-400 font-bold block uppercase tracking-wider">
                  ROLE GOVERNANCE ENFORCED
                </span>
                <p className="text-[11px] text-zinc-600 dark:text-zinc-400 leading-relaxed">
                  {isAdmin
                    ? 'Super Admin account: Full write, assignment, rule calibration, and database persistence cleared.'
                    : 'Standard User account: Cleared for contract inspection and live what-if simulation (changes are not saved to database).'}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Privileges & Security Diagnostics (7 Cols) */}
        <div className="md:col-span-7 space-y-6">
          {/* Role Access & Permissions Matrix */}
          <div className="glass-panel rounded-xl p-6 bracket-card border border-zinc-200 dark:border-zinc-700/60 shadow-lg space-y-4">
            <div className="pb-3 border-b border-zinc-200 dark:border-zinc-800">
              <span className="text-[10px] font-mono tracking-widest text-zinc-500 uppercase font-semibold">
                ACCESS PERMISSIONS MATRIX
              </span>
              <h3 className="text-base font-bold text-zinc-950 dark:text-zinc-100 mt-0.5">
                Current Role: {isAdmin ? 'Super Admin Privileges' : 'Standard User Privileges'}
              </h3>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="p-3 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/40 flex items-center justify-between">
                <div>
                  <span className="font-bold text-zinc-950 dark:text-zinc-100 block">PDF Ingestion &amp; Deal-Room Assignment</span>
                  <span className="text-[11px] text-zinc-500">Upload contracts, assign deal participants, and manage Ethical Walls.</span>
                </div>
                {isAdmin ? (
                  <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 font-bold">
                    FULL ACCESS
                  </span>
                ) : (
                  <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400 font-bold">
                    ADMIN ONLY
                  </span>
                )}
              </div>

              <div className="p-3 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/40 flex items-center justify-between">
                <div>
                  <span className="font-bold text-zinc-950 dark:text-zinc-100 block">NetworkX Circular Deadlock Topology</span>
                  <span className="text-[11px] text-zinc-500">Directed DAG cycle detection and domino cascade visualization.</span>
                </div>
                <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 font-bold">
                  ENABLED
                </span>
              </div>

              <div className="p-3 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/40 flex items-center justify-between">
                <div>
                  <span className="font-bold text-zinc-950 dark:text-zinc-100 block">3-Agent War-Room &amp; Financial Simulator</span>
                  <span className="text-[11px] text-zinc-500">Interrogate clauses, simulate redlines &amp; run Monte Carlo stress tests.</span>
                </div>
                {isAdmin ? (
                  <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 font-bold">
                    EDIT &amp; SAVE
                  </span>
                ) : (
                  <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 font-bold">
                    SIMULATE ONLY
                  </span>
                )}
              </div>

              <div className="p-3 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/40 flex items-center justify-between">
                <div>
                  <span className="font-bold text-zinc-950 dark:text-zinc-100 block">105-Rule CUAD Admin Console</span>
                  <span className="text-[11px] text-zinc-500">Live rule editing across 41 contract categories.</span>
                </div>
                {isAdmin ? (
                  <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-zinc-950 text-white dark:bg-zinc-100 dark:text-black font-bold">
                    FULL ACCESS
                  </span>
                ) : (
                  <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400 font-bold">
                    VIEW ONLY
                  </span>
                )}
              </div>

              <div className="p-3 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/40 flex items-center justify-between">
                <div>
                  <span className="font-bold text-zinc-950 dark:text-zinc-100 block">Live MCP Server Telemetry Drawer</span>
                  <span className="text-[11px] text-zinc-500">Run symbolic JSON-RPC 2.0 tools with verifiable payloads.</span>
                </div>
                <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 font-bold">
                  ENABLED
                </span>
              </div>
            </div>
          </div>

          {/* Quick Action Navigation Buttons */}
          <div className="grid grid-cols-2 gap-3 text-xs font-bold">
            <Link
              href="/hub"
              className="py-3 px-4 rounded-xl bg-white hover:bg-zinc-100 dark:bg-zinc-900 dark:hover:bg-zinc-800 text-zinc-900 dark:text-zinc-100 border border-zinc-300 dark:border-zinc-700 text-center transition-colors shadow-sm flex items-center justify-center gap-2"
            >
              <FileText className="w-4 h-4" />
              <span>Contract Repositories</span>
            </Link>

            <Link
              href="/admin"
              className="py-3 px-4 rounded-xl bg-zinc-900 hover:bg-black dark:bg-zinc-100 dark:hover:bg-white text-white dark:text-black text-center transition-all shadow-md flex items-center justify-center gap-2"
            >
              <Shield className="w-4 h-4" />
              <span>105-Rule Playbook</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

