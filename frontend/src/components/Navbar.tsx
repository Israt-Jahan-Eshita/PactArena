'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { Shield, Sparkles, Terminal, FileCode2, UserCheck, ShieldAlert, LogOut, ExternalLink } from 'lucide-react';

interface NavbarProps {
  onOpenComplianceModal: () => void;
  onOpenMcpDrawer: () => void;
}

export default function Navbar({ onOpenComplianceModal, onOpenMcpDrawer }: NavbarProps) {
  const { user, demoSwitch, logout } = useAuth();
  const [switching, setSwitching] = useState(false);

  const handleRoleToggle = async () => {
    setSwitching(true);
    const nextRole = user?.role === 'SUPER_ADMIN' ? 'USER' : 'SUPER_ADMIN';
    await demoSwitch(nextRole);
    setSwitching(false);
  };

  return (
    <nav className="w-full bg-slate-950/80 border-b border-slate-800/80 px-4 py-3 backdrop-blur-md sticky top-[33px] z-40">
      <div className="max-w-7xl mx-auto flex items-center justify-between">
        {/* Brand Logo */}
        <Link href="/" className="flex items-center gap-2.5 group">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-cyan-400 flex items-center justify-center shadow-lg shadow-indigo-500/20 group-hover:scale-105 transition-transform">
            <Shield className="w-5 h-5 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-lg tracking-tight text-white group-hover:text-indigo-400 transition-colors">
                PactArena <span className="text-cyan-400 font-extrabold">AI</span>
              </span>
              <span className="text-[10px] uppercase tracking-wider font-mono font-semibold px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                #46 ContractMind
              </span>
            </div>
            <p className="text-[11px] text-slate-400">Neuro-Symbolic Topology & Financial Stress Engine</p>
          </div>
        </Link>

        {/* Center / Right Controls */}
        <div className="flex items-center gap-2.5">
          {/* Hackathon Compliance Modal Button */}
          <button
            onClick={onOpenComplianceModal}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-indigo-950/60 hover:bg-indigo-900/60 text-indigo-300 border border-indigo-500/30 transition-all shadow-sm"
          >
            <Sparkles className="w-3.5 h-3.5 text-cyan-400 animate-spin" />
            <span>Hackathon 8/8 Compliance</span>
          </button>

          {/* Live MCP Drawer Button */}
          <button
            onClick={onOpenMcpDrawer}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-700 transition-all shadow-sm"
          >
            <Terminal className="w-3.5 h-3.5 text-emerald-400" />
            <span className="hidden sm:inline">MCP Plugin Drawer</span>
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
          </button>

          {/* Admin Playbook Console Link (Visible if SUPER_ADMIN) */}
          {user?.role === 'SUPER_ADMIN' && (
            <Link
              href="/admin"
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-amber-950/60 hover:bg-amber-900/60 text-amber-300 border border-amber-500/30 transition-all"
            >
              <FileCode2 className="w-3.5 h-3.5 text-amber-400" />
              <span>105-Rule Playbook</span>
            </Link>
          )}

          {/* 1-Click Judge Role Switcher Button */}
          <button
            onClick={handleRoleToggle}
            disabled={switching}
            title="Click to toggle between USER and SUPER_ADMIN instantly"
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg border transition-all ${
              user?.role === 'SUPER_ADMIN'
                ? 'bg-amber-500/10 text-amber-300 border-amber-500/40 hover:bg-amber-500/20'
                : 'bg-cyan-500/10 text-cyan-300 border-cyan-500/40 hover:bg-cyan-500/20'
            }`}
          >
            <UserCheck className="w-3.5 h-3.5" />
            <span>Role: {user?.role || 'USER'}</span>
            <span className="text-[10px] opacity-70 underline ml-0.5">(1-Click Switch)</span>
          </button>

          {user && (
            <button
              onClick={logout}
              title="Logout"
              className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition-colors"
            >
              <LogOut className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </nav>
  );
}

