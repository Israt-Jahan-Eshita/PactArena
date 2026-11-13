'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { 
  Shield, 
  LogOut, 
  User as UserIcon, 
  Terminal, 
  Sparkles, 
  Sun, 
  Moon, 
  Menu, 
  X,
  Home,
  FileText,
  SlidersHorizontal
} from 'lucide-react';

interface NavbarProps {
  onOpenMcp?: () => void;
  onOpenCompliance?: () => void;
}

export default function Navbar({ onOpenMcp, onOpenCompliance }: NavbarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const userInitial = user?.full_name ? user.full_name.charAt(0).toUpperCase() : user?.email ? user.email.charAt(0).toUpperCase() : 'U';
  const roleName = user?.role === 'SUPER_ADMIN' ? 'ADMIN' : 'USER';

  // Automatically close mobile menu when route changes
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleLogout = () => {
    logout();
    setMobileMenuOpen(false);
    router.push('/login');
  };

  const navLinks = [
    { href: '/', label: 'Home', icon: Home, requireAuth: false },
    { href: '/hub', label: 'Document Hub', icon: FileText, requireAuth: true },
    { href: '/admin', label: 'Rules Engine', icon: SlidersHorizontal, requireAuth: true },
    { href: '/profile', label: 'Profile', icon: UserIcon, requireAuth: true },
  ];

  const visibleNavLinks = navLinks.filter((l) => !l.requireAuth || user);

  return (
    <nav 
      data-navbar="true"
      className="w-full border-b border-zinc-200 dark:border-zinc-800/80 px-3 sm:px-4 py-2.5 backdrop-blur-md sticky top-[29px] z-40 transition-colors"
      style={{ background: 'var(--bg-elevated)' }}
    >
      <div className="max-w-[1600px] mx-auto flex items-center justify-between gap-2">
        {/* Brand Logo - STRICTLY PACTARENA */}
        <Link href="/" className="flex items-center gap-2 group shrink-0">
          <div className="w-8 h-8 rounded-lg bg-zinc-900 dark:bg-zinc-100 flex items-center justify-center text-white dark:text-black font-extrabold shadow-md group-hover:scale-105 transition-transform shrink-0">
            <Shield className="w-4 h-4 text-white dark:text-black" />
          </div>
          <div>
            <span className="font-extrabold text-sm sm:text-base tracking-tight text-zinc-950 dark:text-zinc-100 group-hover:text-rose-500 transition-colors block">
              PACTARENA
            </span>
            <p className="text-[9px] sm:text-[10px] text-zinc-600 dark:text-zinc-400 hidden xs:block">
              Neuro-Symbolic Topology &amp; Financial Exposure Engine
            </p>
          </div>
        </Link>

        {/* Desktop Global Navigation Links: Home, Hub, Rules, Profile */}
        <div className="hidden lg:flex items-center gap-1 text-xs font-semibold">
          {visibleNavLinks.map((link) => {
            const Icon = link.icon;
            const isActive = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors ${
                  isActive
                    ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950 font-bold shadow-sm'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{link.label}</span>
              </Link>
            );
          })}
        </div>

        {/* Right Controls: Theme, MCP, Compliance, User Pill, & Responsive Hamburger */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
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
              className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-full bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-900 dark:text-zinc-100 border border-zinc-300 dark:border-zinc-700 text-xs font-mono font-semibold transition-all shadow-sm"
              title="Open Live MCP JSON-RPC Telemetry Drawer"
            >
              <Terminal className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span className="hidden sm:inline">MCP TELEMETRY</span>
              <span className="sm:hidden text-[11px]">MCP</span>
            </button>
          )}

          {/* Upper Bar: 8/8 Hackathon Compliance Modal Trigger */}
          {onOpenCompliance && (
            <button
              onClick={onOpenCompliance}
              className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-full bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-900 dark:text-zinc-100 border border-zinc-300 dark:border-zinc-700 text-xs font-mono font-semibold transition-all shadow-sm"
              title="Open 8/8 Hackathon Compliance Modal"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              <span className="hidden sm:inline">8/8 COMPLIANCE</span>
              <span className="sm:hidden text-[11px]">8/8</span>
            </button>
          )}

          {user ? (
            <div className="flex items-center gap-1.5 sm:gap-2 pl-1.5 sm:pl-2 pr-1 sm:pr-1.5 py-1 rounded-full bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 shadow-sm transition-colors">
              {/* Clickable Profile Pill */}
              <Link 
                href="/profile" 
                className="flex items-center gap-1.5 sm:gap-2 group hover:opacity-80 transition-opacity"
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
                  <span className="font-semibold text-zinc-900 dark:text-zinc-100 text-[11px] truncate max-w-[110px]">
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
            <div className="flex items-center gap-1.5">
              <Link
                href="/login"
                className="px-3 py-1.5 rounded-full bg-white hover:bg-zinc-100 dark:bg-zinc-900 dark:hover:bg-zinc-800 text-zinc-900 dark:text-zinc-100 border border-zinc-300 dark:border-zinc-700 text-xs font-semibold shadow-sm transition-colors"
              >
                Sign In
              </Link>
              <Link
                href="/login?tab=register"
                className="px-3 py-1.5 rounded-full bg-zinc-900 hover:bg-black dark:bg-zinc-100 dark:hover:bg-white text-white dark:text-black text-xs font-bold shadow-sm transition-all"
              >
                Register
              </Link>
            </div>
          )}

          {/* Mobile / Minimized Screen Hamburger Menu Toggle Button */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="lg:hidden p-2 rounded-xl bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-900 dark:text-zinc-100 border border-zinc-300 dark:border-zinc-700 transition-all shadow-sm flex items-center justify-center"
            aria-label="Toggle navigation menu"
            title={mobileMenuOpen ? 'Close Navigation Menu' : 'Open Navigation Menu'}
          >
            {mobileMenuOpen ? (
              <X className="w-4 h-4 text-rose-500" />
            ) : (
              <Menu className="w-4 h-4" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile / Minimized Screen Dropdown Menu */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-zinc-200 dark:border-zinc-800 mt-2.5 pt-2 pb-3 px-2 space-y-1 animate-in slide-in-from-top-2 duration-200 bg-[var(--bg-elevated)] rounded-2xl shadow-2xl border border-zinc-200 dark:border-zinc-700/60">
          <div className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 dark:text-zinc-400 px-3 py-1 font-bold flex items-center justify-between">
            <span>Navigation Menu</span>
            <span className="text-[9px] lowercase font-sans text-zinc-400">click to open</span>
          </div>

          <div className="grid grid-cols-2 gap-1.5 p-1">
            {visibleNavLinks.map((link) => {
              const Icon = link.icon;
              const isActive = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center gap-2 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                    isActive
                      ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950 font-bold shadow-md'
                      : 'bg-zinc-100/70 hover:bg-zinc-200/80 dark:bg-zinc-800/70 dark:hover:bg-zinc-700 text-zinc-800 dark:text-zinc-200'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0 text-rose-500 dark:text-rose-400" />
                  <span className="truncate">{link.label}</span>
                </Link>
              );
            })}
          </div>

          {/* Quick Shortcuts for Drawer / Compliance on mobile */}
          <div className="pt-2 px-1 flex items-center gap-2 border-t border-zinc-100 dark:border-zinc-800/80">
            {user && onOpenMcp && (
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenMcp();
                }}
                className="flex-1 flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-[11px] font-mono font-medium text-zinc-800 dark:text-zinc-200 border border-zinc-200 dark:border-zinc-700/60"
              >
                <Terminal className="w-3.5 h-3.5 text-emerald-500" />
                <span>MCP Telemetry</span>
              </button>
            )}
            {onOpenCompliance && (
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenCompliance();
                }}
                className="flex-1 flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-[11px] font-mono font-medium text-zinc-800 dark:text-zinc-200 border border-zinc-200 dark:border-zinc-700/60"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                <span>8/8 Compliance</span>
              </button>
            )}
          </div>
        </div>
      )}
    </nav>
  );
}

