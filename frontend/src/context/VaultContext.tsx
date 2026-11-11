'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';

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

  useEffect(() => {
    try {
      const stored = localStorage.getItem('pactarena_vault_findings');
      if (stored) {
        setFindings(JSON.parse(stored));
      }
      const storedAutoSave = localStorage.getItem('pactarena_vault_autosave');
      if (storedAutoSave !== null) {
        setIsAutoSaveEnabled(storedAutoSave === 'true');
      }
    } catch {
      // Ignore localStorage parse errors
    }
  }, []);

  const persistFindings = (updated: VaultFinding[]) => {
    setFindings(updated);
    try {
      localStorage.setItem('pactarena_vault_findings', JSON.stringify(updated));
    } catch {
      // Ignore quota errors
    }
  };

  const toggleAutoSave = () => {
    const nextVal = !isAutoSaveEnabled;
    setIsAutoSaveEnabled(nextVal);
    try {
      localStorage.setItem('pactarena_vault_autosave', String(nextVal));
    } catch {}
  };

  const saveFinding = (item: Omit<VaultFinding, 'id' | 'timestamp'>) => {
    // Avoid exact duplicate content for same contract
    const existing = findings.find(
      (f) => f.contractId === item.contractId && f.title === item.title && f.content === item.content
    );
    if (existing) return;

    const newFinding: VaultFinding = {
      ...item,
      id: `vf-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
      timestamp: Date.now(),
    };
    persistFindings([newFinding, ...findings]);
  };

  const removeFinding = (id: string) => {
    const updated = findings.filter((f) => f.id !== id);
    persistFindings(updated);
  };

  const clearFindingsForContract = (contractId: string) => {
    const updated = findings.filter((f) => f.contractId !== contractId);
    persistFindings(updated);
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

