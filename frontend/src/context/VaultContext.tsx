'use client';

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { api } from '@/lib/api';

export interface VaultFinding {
  id: string;
  contractId: string;
  type: 'clause' | 'trap' | 'financial' | 'agent_note';
  title: string;
  category: string;
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'SAFE';
  content: string;
  recommendation?: string;
  timestamp: number;
}

interface VaultContextType {
  findings: VaultFinding[];
  isAutoSaveEnabled: boolean;
  toggleAutoSave: () => void;
  saveFinding: (item: Omit<VaultFinding, 'id' | 'timestamp'>) => void;
  removeFinding: (id: string) => void;
  clearFindingsForContract: (contractId: string) => void;
  getFindingsForContract: (contractId: string) => VaultFinding[];
  isVaultOpen: boolean;
  setIsVaultOpen: (open: boolean) => void;
  activeVaultContractId: string;
  setActiveVaultContractId: (id: string) => void;
  openVaultForContract: (contractId: string) => void;
  exportVaultMarkdown: (contractId: string, contractTitle?: string) => void;
  exportVaultJson: (contractId: string, contractTitle?: string) => void;
}

const VaultContext = createContext<VaultContextType>({
  findings: [],
  isAutoSaveEnabled: true,
  toggleAutoSave: () => {},
  saveFinding: () => {},
  removeFinding: () => {},
  clearFindingsForContract: () => {},
  getFindingsForContract: () => [],
  isVaultOpen: false,
  setIsVaultOpen: () => {},
  activeVaultContractId: '',
  setActiveVaultContractId: () => {},
  openVaultForContract: () => {},
  exportVaultMarkdown: () => {},
  exportVaultJson: () => {},
});

export function VaultProvider({ children }: { children: React.ReactNode }) {
  const [findings, setFindings] = useState<VaultFinding[]>([]);
  const [isAutoSaveEnabled, setIsAutoSaveEnabled] = useState<boolean>(true);
  const [isVaultOpen, setIsVaultOpen] = useState<boolean>(false);
  const [activeVaultContractId, setActiveVaultContractId] = useState<string>('');

  const persistFindings = useCallback((updated: VaultFinding[]) => {
    setFindings(updated);
    try {
      localStorage.setItem('pactarena_vault_findings', JSON.stringify(updated));
    } catch {
      // Ignore quota errors
    }
  }, []);

  // Load initial cache from localStorage and sync with PostgreSQL backend when authenticated
  useEffect(() => {
    let localItems: VaultFinding[] = [];
    try {
      const stored = localStorage.getItem('pactarena_vault_findings');
      if (stored) {
        localItems = JSON.parse(stored);
        setFindings(localItems);
      }
      const storedAutoSave = localStorage.getItem('pactarena_vault_autosave');
      if (storedAutoSave !== null) {
        setIsAutoSaveEnabled(storedAutoSave === 'true');
      }
    } catch {
      // Ignore localStorage parse errors
    }

    const syncWithDatabase = async () => {
      if (typeof window === 'undefined') return;
      const token = localStorage.getItem('pactarena_token');
      if (!token) return;

      try {
        const res = await api.get<VaultFinding[]>('/api/contracts/vault/all');
        const remoteItems = Array.isArray(res.data) ? res.data : [];

        // Merge remote + local items without duplicates (by contractId + title + content)
        const mergedMap = new Map<string, VaultFinding>();
        for (const r of remoteItems) {
          const key = `${r.contractId}::${r.title}::${r.content}`;
          mergedMap.set(key, r);
        }

        const unsyncedLocals: VaultFinding[] = [];
        for (const l of localItems) {
          const key = `${l.contractId}::${l.title}::${l.content}`;
          if (!mergedMap.has(key)) {
            mergedMap.set(key, l);
            unsyncedLocals.push(l);
          }
        }

        const mergedList = Array.from(mergedMap.values()).sort(
          (a, b) => b.timestamp - a.timestamp
        );
        persistFindings(mergedList);

        // Push any unsynced local findings up to PostgreSQL in the background
        for (const item of unsyncedLocals.slice(0, 20)) {
          api.post('/api/contracts/vault/findings', item).catch(() => {});
        }
      } catch {
        // Keep local cache if offline or backend endpoint not yet deployed
      }
    };

    syncWithDatabase();
  }, [persistFindings]);

  const toggleAutoSave = () => {
    const nextVal = !isAutoSaveEnabled;
    setIsAutoSaveEnabled(nextVal);
    try {
      localStorage.setItem('pactarena_vault_autosave', String(nextVal));
    } catch {}
  };

  const saveFinding = (item: Omit<VaultFinding, 'id' | 'timestamp'>) => {
    const newFinding: VaultFinding = {
      ...item,
      id: `vf-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      timestamp: Date.now(),
    };

    let wasAdded = false;
    setFindings((prev) => {
      const exists = prev.some(
        (f) =>
          f.contractId === item.contractId &&
          f.title === item.title &&
          f.content === item.content
      );
      if (exists) return prev;
      wasAdded = true;
      const next = [newFinding, ...prev];
      try {
        localStorage.setItem('pactarena_vault_findings', JSON.stringify(next));
      } catch {}
      return next;
    });

    if (wasAdded && typeof window !== 'undefined' && localStorage.getItem('pactarena_token')) {
      api.post('/api/contracts/vault/findings', newFinding).catch(() => {});
    }
  };

  const removeFinding = (id: string) => {
    const updated = findings.filter((f) => f.id !== id);
    persistFindings(updated);
    if (typeof window !== 'undefined' && localStorage.getItem('pactarena_token')) {
      api.delete(`/api/contracts/vault/findings/${encodeURIComponent(id)}`).catch(() => {});
    }
  };

  const clearFindingsForContract = (contractId: string) => {
    const updated = findings.filter((f) => f.contractId !== contractId);
    persistFindings(updated);
    if (typeof window !== 'undefined' && localStorage.getItem('pactarena_token')) {
      api.delete(`/api/contracts/${encodeURIComponent(contractId)}/vault`).catch(() => {});
    }
  };

  const getFindingsForContract = (contractId: string) => {
    return findings.filter((f) => f.contractId === contractId);
  };

  const openVaultForContract = (contractId: string) => {
    setActiveVaultContractId(contractId);
    setIsVaultOpen(true);
  };

  const exportVaultMarkdown = (contractId: string, contractTitle: string = 'Contract') => {
    const contractFindings = getFindingsForContract(contractId);
    let md = `# PactArena -- Evidence Vault Dossier\n`;
    md += `**Target Contract:** ${contractTitle} (${contractId})\n`;
    md += `**Generated:** ${new Date().toISOString()}\n`;
    md += `**Total Saved Findings:** ${contractFindings.length}\n\n---\n\n`;

    contractFindings.forEach((f, idx) => {
      md += `### ${idx + 1}. [${f.severity}] ${f.title}\n`;
      md += `- **Type:** ${f.type.toUpperCase()}\n`;
      md += `- **Category:** ${f.category}\n`;
      md += `- **Timestamp:** ${new Date(f.timestamp).toLocaleString()}\n\n`;
      md += `**Evidence Excerpt:**\n\`\`\`\n${f.content}\n\`\`\`\n\n`;
      if (f.recommendation) {
        md += `**Recommended Redline / Action:**\n> ${f.recommendation}\n\n`;
      }
      md += `---\n\n`;
    });

    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `pactarena-vault-${contractId}.md`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const exportVaultJson = (contractId: string, contractTitle: string = 'Contract') => {
    const contractFindings = getFindingsForContract(contractId);
    const payload = {
      system: 'PactArena Evidence Vault',
      contractId,
      contractTitle,
      exportDate: new Date().toISOString(),
      findingsCount: contractFindings.length,
      findings: contractFindings,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `pactarena-vault-${contractId}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <VaultContext.Provider
      value={{
        findings,
        isAutoSaveEnabled,
        toggleAutoSave,
        saveFinding,
        removeFinding,
        clearFindingsForContract,
        getFindingsForContract,
        isVaultOpen,
        setIsVaultOpen,
        activeVaultContractId,
        setActiveVaultContractId,
        openVaultForContract,
        exportVaultMarkdown,
        exportVaultJson,
      }}
    >
      {children}
    </VaultContext.Provider>
  );
}

export const useVault = () => useContext(VaultContext);
