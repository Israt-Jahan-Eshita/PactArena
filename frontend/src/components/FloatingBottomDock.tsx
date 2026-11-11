'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { 
  Sun, 
  Moon, 
  ShieldCheck, 
  FolderLock, 
  Sparkles 
} from 'lucide-react';
import { useTheme } from '@/context/ThemeContext';
import { useAuth } from '@/context/AuthContext';
import { useVault } from '@/context/VaultContext';

interface FloatingBottomDockProps {
  onOpenCompliance: () => void;
  onOpenMcp?: () => void;
  activeContractId?: string;
}

export default function FloatingBottomDock({
  onOpenCompliance,
  activeContractId = 'demo-us-saas-msa',
}: FloatingBottomDockProps) {
  const pathname = usePathname();
  const { theme, toggleTheme } = useTheme();
  const { user, demoSwitch } = useAuth();
  const { findings, openVaultForContract, activeVaultContractId } = useVault();

  const [isLifted, setIsLifted] = useState(false);
  const [switching, setSwitching] = useState(false);

  const docId = activeContractId || activeVaultContractId || 'demo-us-saas-msa';
  const docFindings = findings.filter((f) => f.contractId === docId);

  useEffect(() => {
    const handleScroll = () => {
      const currentScrollY = window.scrollY;
      if (currentScrollY > 40) {
        setIsLifted(true);
      } else {
        setIsLifted(false);
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleRoleToggle = async () => {
    setSwitching(true);
    const next = user?.role === 'SUPER_ADMIN' ? 'USER' : 'SUPER_ADMIN';
    await demoSwitch(next);
    setSwitching(false);
  };

  // User instruction: NO numbers (1, 2, 3...), clean sans font
  const navLinks = [
    { label: 'INTRO', href: '/' },
    { label: 'HUB', href: '/hub' },
    { label: 'WAR-ROOM', href: `/arena/${docId}` },
    { label: 'TOPOLOGY', href: `/topology/${docId}` },
    { label: 'SIMULATOR', href: `/simulator/${docId}` },
    { label: 'OBLIGATIONS', href: `/obligations/${docId}` },
    { label: 'RULES', href: '/admin' },
    { label: 'PROFILE', href: '/profile' },
  ];

  return (
    <div
      className={`fixed bottom-5 left-1/2 -translate-x-1/2 z-50 transition-all duration-300 ease-out max-w-[96vw] ${
        isLifted
          ? '-translate-y-2.5 scale-[1.012] backdrop-blur-2xl'
          : 'translate-y-0 scale-100 backdrop-blur-md'
      }`}
    >
      <div 
        className="glass-panel rounded-full px-3.5 py-2 flex items-center gap-1.5 shadow-2xl border border-zinc-200 dark:border-zinc-700/60 font-sans text-xs overflow-x-auto max-w-full transition-colors"
        style={{
          background: 'var(--bg-elevated)',
          boxShadow: isLifted ? '0 16px 36px rgba(0,0,0,0.2)' : 'var(--neu-shadow)'
        }}
      >
        {/* Navigation Links without numbers */}
        <div className="flex items-center gap-1 shrink-0 font-medium">
          {navLinks.map((link) => {
            const isActive = link.href === '/' 
              ? pathname === '/' 
              : pathname.startsWith(link.href.split('/')[1] ? `/${link.href.split('/')[1]}` : '---');

            return (
              <Link
                key={link.label}
                href={link.href}
                className={`px-3 py-1.5 rounded-full transition-all shrink-0 text-xs ${
                  isActive
                    ? 'bg-zinc-950 text-white dark:bg-zinc-100 dark:text-black font-bold shadow-sm'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800/60'
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </div>

        {/* Vertical divider */}
        <div className="h-4 w-[1px] bg-zinc-300 dark:bg-zinc-700/60 mx-1 shrink-0" />

        {/* Quick Action Pills */}
        <div className="flex items-center gap-1.5 shrink-0 font-medium">
          {/* Pop-up Evidence Vault Pill */}
          <button
            onClick={() => openVaultForContract(docId)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-900 dark:text-zinc-100 border border-zinc-300 dark:border-zinc-700 transition-colors text-xs shadow-sm"
            title="Open Attached Document Pop-Up Evidence Vault"
          >
            <FolderLock className="w-3.5 h-3.5 text-rose-500" />
            <span className="hidden sm:inline font-semibold">VAULT</span>
            <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
              docFindings.length > 0 ? 'bg-rose-500 text-white' : 'bg-zinc-300 dark:bg-zinc-700 text-zinc-800 dark:text-zinc-300'
            }`}>
              {docFindings.length}
            </span>
          </button>

          {/* 1-Click Role Switcher */}
          <button
            onClick={handleRoleToggle}
            disabled={switching}
            className={`flex items-center gap-1 px-3 py-1.5 rounded-full border text-xs font-semibold transition-colors shadow-sm ${
              user?.role === 'SUPER_ADMIN'
                ? 'bg-zinc-900 text-white border-zinc-900 dark:bg-zinc-100 dark:text-black dark:border-zinc-100'
                : 'bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-900 dark:text-zinc-100 border-zinc-300 dark:border-zinc-700'
            }`}
            title="Toggle between USER and SUPER_ADMIN"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-zinc-700 dark:text-zinc-300" />
            <span>{user?.role === 'SUPER_ADMIN' ? 'ADMIN' : 'USER'}</span>
          </button>

          {/* Compliance Modal Trigger */}
          <button
            onClick={onOpenCompliance}
            className="flex items-center gap-1 px-3 py-1.5 rounded-full bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-900 dark:text-zinc-200 border border-zinc-300 dark:border-zinc-700 transition-colors text-xs shadow-sm"
            title="View Hackathon Compliance Documentation"
          >
            <Sparkles className="w-3.5 h-3.5 text-zinc-700 dark:text-zinc-300" />
            <span className="hidden md:inline">COMPLIANCE</span>
          </button>

          {/* B&W Theme Toggle Button with text */}
          <button
            onClick={toggleTheme}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-900 dark:text-zinc-100 border border-zinc-300 dark:border-zinc-700 transition-colors text-xs shadow-sm font-semibold"
            title={`Switch to ${theme === 'dark' ? 'Light Warm Paper' : 'Dark Obsidian Carbon'}`}
          >
            {theme === 'dark' ? (
              <>
                <Sun className="w-3.5 h-3.5 text-amber-300" />
                <span>LIGHT</span>
              </>
            ) : (
              <>
                <Moon className="w-3.5 h-3.5 text-zinc-700" />
                <span>DARK</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
