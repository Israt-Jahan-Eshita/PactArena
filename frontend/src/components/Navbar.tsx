'use client';

import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { Shield, LogOut, User as UserIcon, Terminal, Sparkles, Sun, Moon } from 'lucide-react';

interface NavbarProps {
  onOpenMcp?: () => void;
  onOpenCompliance?: () => void;
}

export default function Navbar({ onOpenMcp, onOpenCompliance }: NavbarProps) {
  const router = useRouter();
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();

  const userInitial = user?.full_name ? user.full_name.charAt(0).toUpperCase() : user?.email ? user.email.charAt(0).toUpperCase() : 'U';
  const roleName = user?.role === 'SUPER_ADMIN' ? 'ADMIN' : 'USER';

  const handleLogout = () => {
    logout();
    router.push('/login');
  };

  return (
    <nav 
      data-navbar="true"
      className="w-full border-b border-zinc-200 dark:border-zinc-800/80 px-4 py-2.5 backdrop-blur-md sticky top-[29px] z-40 transition-colors"
      style={{ background: 'var(--bg-elevated)' }}
    >
      <div className="max-w-[1600px] mx-auto flex items-center justify-between">
        {/* Brand Logo - STRICTLY PACTARENA */}
        <Link href="/" className="flex items-center gap-2.5 group">
          <div className="w-8 h-8 rounded-lg bg-zinc-900 dark:bg-zinc-100 flex items-center justify-center text-white dark:text-black font-extrabold shadow-md group-hover:scale-105 transition-transform">
            <Shield className="w-4 h-4 text-white dark:text-black" />
          </div>
          <div>
            <span className="font-extrabold text-base tracking-tight text-zinc-950 dark:text-zinc-100 group-hover:text-rose-500 transition-colors block">
              PACTARENA
            </span>
            <p className="text-[10px] text-zinc-600 dark:text-zinc-400">Neuro-Symbolic Topology &amp; Financial Exposure Engine</p>
          </div>
        </Link>

        {/* Global Navigation Links per specification: Home, Hub, Rules, Profile */}
        <div className="hidden md:flex items-center gap-1.5 text-xs font-semibold">
          <Link
            href="/"
            className="px-3 py-1.5 rounded-lg text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
          >
            Home
          </Link>
          {user && (
            <>
              <Link
                href="/hub"
                className="px-3 py-1.5 rounded-lg text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
              >
                Document Hub
              </Link>
              <Link
                href="/admin"
                className="px-3 py-1.5 rounded-lg text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
              >
                Rules Engine
              </Link>
              <Link
                href="/profile"
                className="px-3 py-1.5 rounded-lg text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
              >
                Profile
              </Link>
            </>
          )}
        </div>

        {/* Right Controls: Theme Toggle, MCP Telemetry, 8/8 Compliance, User Profile Circle & Logout */}
        <div className="flex items-center gap-2">
          {/* Theme Toggle Button */}
          <button
            onClick={toggleTheme}
            className="p-1.5 rounded-full bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-800 dark:text-zinc-200 border border-zinc-300 dark:border-zinc-700 transition-colors shadow-sm"
            title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Mode`}
          >
            {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-zinc-700" />}
          </button>

          {/* Upper Bar: MCP Telemetry Drawer Trigger (Authenticated Only) */}
          {user && onOpenMcp && (
            <button
              onClick={onOpenMcp}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-900 dark:text-zinc-100 border border-zinc-300 dark:border-zinc-700 text-xs font-mono font-semibold transition-all shadow-sm"
              title="Open Live MCP JSON-RPC Telemetry Drawer"
            >
              <Terminal className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span className="hidden sm:inline">MCP TELEMETRY</span>
              <span className="sm:hidden">MCP</span>
            </button>
          )}

          {/* Upper Bar: 8/8 Hackathon Compliance Modal Trigger */}
          {onOpenCompliance && (
            <button
              onClick={onOpenCompliance}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-900 dark:text-zinc-100 border border-zinc-300 dark:border-zinc-700 text-xs font-mono font-semibold transition-all shadow-sm"
              title="Open 8/8 Hackathon Compliance Modal"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              <span className="hidden sm:inline">8/8 COMPLIANCE</span>
              <span className="sm:hidden">COMPLIANCE</span>
            </button>
          )}

          {user ? (
            <div className="flex items-center gap-2 pl-2 pr-1.5 py-1 rounded-full bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 shadow-sm transition-colors">
              {/* Clickable Profile Pill */}
              <Link 
                href="/profile" 
                className="flex items-center gap-2 group hover:opacity-80 transition-opacity"
                title="Open User Profile & Role Settings"
              >
                {/* User Profile Avatar Circle */}
                <div 
                  className="w-7 h-7 rounded-full bg-zinc-900 text-white dark:bg-zinc-100 dark:text-black font-bold text-xs flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform"
                >
                  {userInitial}
                </div>

                {/* Profile Details */}
                <div className="hidden sm:flex flex-col text-left text-xs pr-1 leading-tight">
                  <span className="font-semibold text-zinc-900 dark:text-zinc-100 text-[11px] truncate max-w-[130px]">
                    {user.full_name || user.email.split('@')[0]}
                  </span>
                  <span className="text-[9px] font-mono text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
                    [{roleName}]
                  </span>
                </div>
              </Link>

              {/* Logout Button */}
              <button
                onClick={handleLogout}
                title="Sign out of account"
                className="p-1.5 rounded-full text-zinc-500 dark:text-zinc-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                href="/login"
                className="px-3.5 py-1.5 rounded-full bg-white hover:bg-zinc-100 dark:bg-zinc-900 dark:hover:bg-zinc-800 text-zinc-900 dark:text-zinc-100 border border-zinc-300 dark:border-zinc-700 text-xs font-semibold shadow-sm transition-colors"
              >
                Sign In
              </Link>
              <Link
                href="/login?tab=register"
                className="px-3.5 py-1.5 rounded-full bg-zinc-900 hover:bg-black dark:bg-zinc-100 dark:hover:bg-white text-white dark:text-black text-xs font-bold shadow-sm transition-all"
              >
                Register
              </Link>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
}
