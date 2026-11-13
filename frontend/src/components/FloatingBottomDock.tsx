'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { 
  ShieldCheck, 
  FolderLock, 
  Users, 
  Shield
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useVault } from '@/context/VaultContext';
import DealRoomAccessModal from '@/components/DealRoomAccessModal';

interface FloatingBottomDockProps {
  onOpenCompliance?: () => void;
  onOpenMcp?: () => void;
  activeContractId?: string;
}

export default function FloatingBottomDock({
  activeContractId,
}: FloatingBottomDockProps) {
  const pathname = usePathname();
  const { user, isDemoAccount, demoSwitch } = useAuth();
  const { findings, openVaultForContract, activeVaultContractId } = useVault();

  const [isLifted, setIsLifted] = useState(false);
  const [switching, setSwitching] = useState(false);
  const [isDealRoomOpen, setIsDealRoomOpen] = useState(false);

  // Extract dynamic contract ID from URL path if inside contract sub-routes
  const pathSegments = (pathname || '').split('/').filter(Boolean);
  let pathContractId: string | null = null;
  if (pathSegments.length >= 2 && ['contracts', 'arena', 'topology', 'simulator', 'obligations'].includes(pathSegments[0])) {
    pathContractId = pathSegments[1];
  }

  const docId = pathContractId || activeContractId || activeVaultContractId || 'demo-us-saas-msa';
  const docFindings = findings.filter((f) => f.contractId === docId);

  const isContractRoute = pathname.includes('/arena/') || 
                          pathname.includes('/topology/') || 
                          pathname.includes('/simulator/') || 
                          pathname.includes('/obligations/') || 
                          pathname.includes('/contracts/');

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

  // Dedicated Contract Sub-route Switcher inside Contract routes
  const contractSubRoutes = [
    { label: 'OVERVIEW', href: `/contracts/${docId}` },
    { label: 'WAR-ROOM', href: `/arena/${docId}` },
    { label: 'TOPOLOGY', href: `/topology/${docId}` },
    { label: 'SIMULATOR', href: `/simulator/${docId}` },
    { label: 'OBLIGATIONS', href: `/obligations/${docId}` },
  ];

  // Only show Floating Bottom Dock inside Contract Analysis views for authenticated users
  if (!isContractRoute || !user) {
    return null;
  }

  return (
    <div
      data-floating-dock="true"
      className={`fixed bottom-5 left-1/2 -translate-x-1/2 z-30 transition-all duration-300 ease-out max-w-[96vw] ${
        isDealRoomOpen ? 'opacity-0 pointer-events-none' : ''
      } ${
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
        {/* Contract Sub-Route Switcher (Strictly No Global App Links) */}
        <div className="flex items-center gap-1 shrink-0 font-medium">
          {contractSubRoutes.map((link) => {
            const isActive = pathname.startsWith(link.href.split('?')[0]);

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

          {/* Deal-Room Access & Audit Diff Trigger Pill */}
          <button
            onClick={() => setIsDealRoomOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-900 dark:text-zinc-100 border border-zinc-300 dark:border-zinc-700 transition-colors text-xs font-semibold shadow-sm shrink-0"
            title="Open Virtual Deal-Room Access & Transparent Audit Diff"
          >
            <Users className="w-3.5 h-3.5 text-zinc-800 dark:text-zinc-200" />
            <span>DEAL-ROOM</span>
          </button>
        </div>

        {/* Vertical divider */}
        <div className="h-4 w-[1px] bg-zinc-300 dark:bg-zinc-700/60 mx-1 shrink-0" />

        {/* Contract Scoped Tools (Strictly No Duplicate Global Theme/Compliance) */}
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

          {/* Role Indicator (1-Click Switcher strictly for Demo Accounts) */}
          {isDemoAccount ? (
            <button
              onClick={handleRoleToggle}
              disabled={switching}
              className={`flex items-center gap-1 px-3 py-1.5 rounded-full border text-xs font-semibold transition-colors shadow-sm ${
                user?.role === 'SUPER_ADMIN'
                  ? 'bg-zinc-900 text-white border-zinc-900 dark:bg-zinc-100 dark:text-black dark:border-zinc-100'
                  : 'bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-900 dark:text-zinc-100 border-zinc-300 dark:border-zinc-700'
              }`}
              title="Demo Switch: Toggle between USER and SUPER_ADMIN"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-zinc-700 dark:text-zinc-300" />
              <span>{user?.role === 'SUPER_ADMIN' ? 'ADMIN' : 'USER'}</span>
            </button>
          ) : (
            <span
              className={`flex items-center gap-1 px-3 py-1.5 rounded-full border text-xs font-semibold shadow-sm ${
                user?.role === 'SUPER_ADMIN'
                  ? 'bg-zinc-900 text-white border-zinc-900 dark:bg-zinc-100 dark:text-black dark:border-zinc-100'
                  : 'bg-zinc-100 text-zinc-700 border-zinc-300 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700'
              }`}
              title={user?.role === 'SUPER_ADMIN' ? 'Super Admin Clearance' : 'View & Simulate Only'}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>{user?.role === 'SUPER_ADMIN' ? 'ADMIN' : 'VIEW ONLY'}</span>
            </span>
          )}
        </div>
      </div>

      {/* Contract-Scoped Deal-Room Access & Transparent Audit Diff Modal */}
      <DealRoomAccessModal
        isOpen={isDealRoomOpen}
        onClose={() => setIsDealRoomOpen(false)}
        contractId={docId}
      />
    </div>
  );
}
