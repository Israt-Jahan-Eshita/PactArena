'use client';

import React, { useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { 
  UploadCloud, 
  FileText, 
  CheckCircle2, 
  ShieldCheck, 
  Cpu, 
  GitFork, 
  AlertCircle, 
  Loader2,
  Users,
  UserPlus,
  Trash2,
  Plus
} from 'lucide-react';
import { api } from '@/lib/api';

const PIPELINE_STAGES = [
  { id: 1, label: 'Stage 1: PyMuPDF Local Text & Multi-Document Extraction', icon: FileText },
  { id: 2, label: 'Stage 2: PII Anonymization Shield (Emails, Phones, IBANs Masked)', icon: ShieldCheck },
  { id: 3, label: 'Stage 3: NetworkX Condensation Graph & Multi-Hop Trap Topology', icon: GitFork },
  { id: 4, label: 'Stage 4: 3-Agent Adversarial War-Room (Opposing Counsel, Defender, Arbiter)', icon: Cpu },
];

interface Stakeholder {
  email: string;
  name: string;
  role: 'CLIENT' | 'ASSIGNED_STAFF' | 'LEGAL_AUDITOR' | 'VENDOR';
}

export default function UploadDropzone() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Multi-file state
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [playbookType, setPlaybookType] = useState<string>('SAAS_VENDOR');
  const [customPlaybook, setCustomPlaybook] = useState<string>('');
  const [contractTitle, setContractTitle] = useState<string>('');
  const [counterparty, setCounterparty] = useState<string>('');
  const [jurisdiction, setJurisdiction] = useState<string>('US - Delaware');

  // Stakeholders assigned during creation
  const [stakeholders, setStakeholders] = useState<Stakeholder[]>([
    { email: 'client.vp@enterprise-partner.com', name: 'Client VP of Procurement', role: 'CLIENT' },
    { email: 'staff.dev@techcore.io', name: 'Lead Solutions Architect', role: 'ASSIGNED_STAFF' },
    { email: 'general.counsel@lawcorp.io', name: 'General Counsel & Auditor', role: 'LEGAL_AUDITOR' },
  ]);

  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [currentStage, setCurrentStage] = useState<number>(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const newFiles = Array.from(e.target.files);
      setSelectedFiles((prev) => [...prev, ...newFiles]);
      if (!contractTitle && newFiles[0]) {
        setContractTitle(newFiles[0].name.replace(/\.[^/.]+$/, '').replace(/_/g, ' ').toUpperCase());
      }
    }
  };

  const removeFile = (index: number) => {
    setSelectedFiles((prev) => prev.filter((_, idx) => idx !== index));
  };

  const updateStakeholder = (index: number, field: keyof Stakeholder, value: string) => {
    setStakeholders((prev) =>
      prev.map((s, idx) => (idx === index ? { ...s, [field]: value } : s))
    );
  };

  const addStakeholder = () => {
    setStakeholders((prev) => [
      ...prev,
      { email: '', name: '', role: 'ASSIGNED_STAFF' }
    ]);
  };

  const removeStakeholder = (index: number) => {
    setStakeholders((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleUpload = async () => {
    if (selectedFiles.length === 0) {
      setErrorMsg('Please select at least one contract PDF to ingest.');
      return;
    }

    setIsUploading(true);
    setErrorMsg(null);
    setCurrentStage(1);

    const activePlaybook = playbookType === 'CUSTOM' ? (customPlaybook || 'GENERAL_COMMERCIAL') : playbookType;

    const formData = new FormData();
    selectedFiles.forEach((f) => {
      formData.append('files', f);
    });
    // Fallback single file field for backward compatibility
    formData.append('file', selectedFiles[0]);

    formData.append('title', contractTitle || selectedFiles[0].name.replace(/\.[^/.]+$/, ''));
    formData.append('playbook_type', activePlaybook);
    formData.append('jurisdiction', jurisdiction || 'Global Commercial');
    if (counterparty) formData.append('counterparty_name', counterparty);

    // Filter valid assigned stakeholders
    const validMembers = stakeholders.filter((s) => s.email.trim().length > 0);
    formData.append('assigned_members', JSON.stringify(validMembers));

    // Multi-stage animation progression simulation
    const stageTimer = setInterval(() => {
      setCurrentStage((prev) => {
        if (prev < 4) return prev + 1;
        return prev;
      });
    }, 700);

    try {
      const res = await api.post('/api/contracts/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      clearInterval(stageTimer);
      setCurrentStage(4);

      setTimeout(() => {
        router.push(`/contracts/${res.data.contract_id}`);
      }, 600);
    } catch (err: any) {
      clearInterval(stageTimer);
      setIsUploading(false);
      setErrorMsg(err.response?.data?.detail || 'Failed to upload and analyze contract documents.');
    }
  };

  return (
    <div className="w-full glass-panel rounded-xl p-6 bracket-card border border-zinc-300 dark:border-zinc-700/60 shadow-xl space-y-5 font-sans text-xs">
      <div className="flex items-center justify-between pb-3 border-b border-zinc-200 dark:border-zinc-800">
        <div className="flex items-center gap-2">
          <UploadCloud className="w-4 h-4 text-zinc-950 dark:text-zinc-100" />
          <h3 className="font-bold text-zinc-950 dark:text-zinc-100 uppercase tracking-wider text-sm">
            Autonomous Multi-PDF Ingestion Pipeline &amp; Deal-Room Setup
          </h3>
        </div>
        <span className="text-[10px] px-2 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 border border-zinc-300 dark:border-zinc-700 font-mono">
          LOCAL PARSING · NO PII LEAKAGE
        </span>
      </div>

      {/* Playbook Selector Tabs */}
      <div>
        <label className="text-[11px] font-bold text-zinc-700 dark:text-zinc-300 block mb-1.5 uppercase font-mono">
          1. Select or Specify Legal Playbook / Category:
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
          <button
            type="button"
            onClick={() => setPlaybookType('SAAS_VENDOR')}
            className={`p-3 rounded-lg border text-left transition-all ${
              playbookType === 'SAAS_VENDOR'
                ? 'bg-zinc-950 text-white dark:bg-zinc-100 dark:text-black font-semibold border-black dark:border-white shadow-md'
                : 'bg-white dark:bg-zinc-900 border-zinc-300 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:border-zinc-500'
            }`}
          >
            <div className="font-semibold text-xs">SaaS Vendor</div>
            <div className="text-[10px] opacity-75 mt-0.5">
              MSAs, subscription tiers &amp; uptime SLA.
            </div>
          </button>

          <button
            type="button"
            onClick={() => setPlaybookType('NRB_CROSS_BORDER')}
            className={`p-3 rounded-lg border text-left transition-all ${
              playbookType === 'NRB_CROSS_BORDER'
                ? 'bg-zinc-950 text-white dark:bg-zinc-100 dark:text-black font-semibold border-black dark:border-white shadow-md'
                : 'bg-white dark:bg-zinc-900 border-zinc-300 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:border-zinc-500'
            }`}
          >
            <div className="font-semibold text-xs">NRB Cross-Border JV</div>
            <div className="text-[10px] opacity-75 mt-0.5">
              Foreign exchange &amp; profit repatriation.
            </div>
          </button>

          <button
            type="button"
            onClick={() => setPlaybookType('IT_EXPORTER')}
            className={`p-3 rounded-lg border text-left transition-all ${
              playbookType === 'IT_EXPORTER'
                ? 'bg-zinc-950 text-white dark:bg-zinc-100 dark:text-black font-semibold border-black dark:border-white shadow-md'
                : 'bg-white dark:bg-zinc-900 border-zinc-300 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:border-zinc-500'
            }`}
          >
            <div className="font-semibold text-xs">IT Agency &amp; Team</div>
            <div className="text-[10px] opacity-75 mt-0.5">
              Scope creep defense &amp; milestone sign-off.
            </div>
          </button>

          <button
            type="button"
            onClick={() => setPlaybookType('CUSTOM')}
            className={`p-3 rounded-lg border text-left transition-all ${
              playbookType === 'CUSTOM'
                ? 'bg-zinc-950 text-white dark:bg-zinc-100 dark:text-black font-semibold border-black dark:border-white shadow-md'
                : 'bg-white dark:bg-zinc-900 border-zinc-300 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:border-zinc-500'
            }`}
          >
            <div className="font-semibold text-xs">Custom Category</div>
            <div className="text-[10px] opacity-75 mt-0.5">
              Define your own playbook category.
            </div>
          </button>
        </div>

        {playbookType === 'CUSTOM' && (
          <div className="mt-2.5">
            <input
              type="text"
              value={customPlaybook}
              onChange={(e) => setCustomPlaybook(e.target.value)}
              placeholder="Enter Custom Category / Playbook (e.g. FINTECH_OUTSOURCING, HEALTHCARE_SOW)"
              className="w-full bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-lg px-3 py-1.5 text-xs text-zinc-950 dark:text-zinc-100 focus:outline-none focus:border-black dark:focus:border-white font-mono"
            />
          </div>
        )}
      </div>

      {/* Multi-Document PDF Upload Zone */}
      <div>
        <label className="text-[11px] font-bold text-zinc-700 dark:text-zinc-300 block mb-1.5 uppercase font-mono">
          2. Contract Documents &amp; Annexures (Upload All Related PDFs for this Contract Repository):
        </label>
        
        <div
          onClick={() => fileInputRef.current?.click()}
          className="border-2 border-dashed rounded-xl p-5 text-center cursor-pointer transition-all border-zinc-300 dark:border-zinc-700 hover:border-black dark:hover:border-white bg-zinc-50/50 dark:bg-zinc-900/30 hover:bg-zinc-100 dark:hover:bg-zinc-900/60"
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf"
            multiple
            onChange={handleFileChange}
            className="hidden"
          />
          <div className="flex flex-col items-center gap-1.5">
            <div className="w-9 h-9 rounded-full bg-zinc-200 dark:bg-zinc-800 flex items-center justify-center text-zinc-800 dark:text-zinc-200">
              <UploadCloud className="w-5 h-5" />
            </div>
            <div>
              <span className="text-xs font-bold text-zinc-900 dark:text-zinc-100 block">
                Click or Drag &amp; Drop All Related PDF Documents
              </span>
              <span className="text-[11px] text-zinc-500">
                You can select multiple files at once (e.g. Master Services Agreement, SLA Schedule, SOW, Security Addendum)
              </span>
            </div>
          </div>
        </div>

        {/* Selected Files List */}
        {selectedFiles.length > 0 && (
          <div className="mt-3 space-y-1.5">
            <div className="text-[10px] font-mono uppercase font-bold text-zinc-500">
              Attached Document Bundle ({selectedFiles.length} files):
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {selectedFiles.map((file, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between p-2 rounded-lg bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 text-xs shadow-sm"
                >
                  <div className="flex items-center gap-2 truncate">
                    <FileText className="w-4 h-4 text-rose-500 shrink-0" />
                    <span className="font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                      {file.name}
                    </span>
                    <span className="text-[10px] font-mono text-zinc-400 shrink-0">
                      ({(file.size / 1024).toFixed(1)} KB)
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      removeFile(idx);
                    }}
                    className="p-1 rounded text-zinc-400 hover:text-rose-600 transition-colors"
                    title="Remove this document"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Contract Metadata Fields */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
        <div>
          <label className="text-[10px] uppercase font-mono font-bold text-zinc-600 dark:text-zinc-400 block mb-1">
            Contract Title *
          </label>
          <input
            type="text"
            required
            value={contractTitle}
            onChange={(e) => setContractTitle(e.target.value)}
            placeholder="e.g. Master Services Agreement 2026"
            className="w-full bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-lg px-3 py-2 text-xs text-zinc-950 dark:text-zinc-100 focus:outline-none focus:border-black dark:focus:border-white shadow-sm font-sans"
          />
        </div>
        <div>
          <label className="text-[10px] uppercase font-mono font-bold text-zinc-600 dark:text-zinc-400 block mb-1">
            Counterparty Entity
          </label>
          <input
            type="text"
            value={counterparty}
            onChange={(e) => setCounterparty(e.target.value)}
            placeholder="e.g. Acme Global Enterprises LLC"
            className="w-full bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-lg px-3 py-2 text-xs text-zinc-950 dark:text-zinc-100 focus:outline-none focus:border-black dark:focus:border-white shadow-sm font-sans"
          />
        </div>
        <div>
          <label className="text-[10px] uppercase font-mono font-bold text-zinc-600 dark:text-zinc-400 block mb-1">
            Jurisdiction / Governing Law
          </label>
          <input
            type="text"
            value={jurisdiction}
            onChange={(e) => setJurisdiction(e.target.value)}
            placeholder="e.g. US - Delaware, UK - London, Singapore"
            className="w-full bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-lg px-3 py-2 text-xs text-zinc-950 dark:text-zinc-100 focus:outline-none focus:border-black dark:focus:border-white shadow-sm font-sans"
          />
        </div>
      </div>

      {/* Assign Stakeholders / Ethical Wall RBAC */}
      <div className="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-900/60 border border-zinc-300 dark:border-zinc-700/80 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-zinc-950 dark:text-zinc-100" />
            <h4 className="text-xs font-bold text-zinc-950 dark:text-zinc-100 uppercase tracking-wide font-mono">
              3. Assign Stakeholders &amp; Participants (Virtual Deal-Room Access):
            </h4>
          </div>
          <button
            type="button"
            onClick={addStakeholder}
            className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-zinc-900 hover:bg-black dark:bg-zinc-100 dark:hover:bg-white text-white dark:text-black text-[11px] font-bold shadow-sm"
          >
            <Plus className="w-3 h-3" />
            <span>Add Participant</span>
          </button>
        </div>
        <p className="text-[11px] text-zinc-500">
          Only these assigned members will have access to this contract repository under strict Ethical Wall isolation.
        </p>

        <div className="space-y-2">
          {stakeholders.map((s, idx) => (
            <div key={idx} className="grid grid-cols-1 sm:grid-cols-7 gap-2 items-center">
              <div className="sm:col-span-3">
                <input
                  type="email"
                  placeholder="name@company.com"
                  value={s.email}
                  onChange={(e) => updateStakeholder(idx, 'email', e.target.value)}
                  className="w-full bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-lg px-2.5 py-1.5 text-xs text-zinc-950 dark:text-zinc-100 focus:outline-none focus:border-black dark:focus:border-white"
                />
              </div>
              <div className="sm:col-span-2">
                <input
                  type="text"
                  placeholder="Full Name / Designation"
                  value={s.name}
                  onChange={(e) => updateStakeholder(idx, 'name', e.target.value)}
                  className="w-full bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-lg px-2.5 py-1.5 text-xs text-zinc-950 dark:text-zinc-100 focus:outline-none focus:border-black dark:focus:border-white"
                />
              </div>
              <div className="sm:col-span-2 flex items-center gap-1.5">
                <select
                  value={s.role}
                  onChange={(e) => updateStakeholder(idx, 'role', e.target.value as any)}
                  className="w-full bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-lg px-2 py-1.5 text-[11px] font-mono text-zinc-950 dark:text-zinc-100 focus:outline-none font-semibold"
                >
                  <option value="CLIENT">CLIENT</option>
                  <option value="ASSIGNED_STAFF">STAFF</option>
                  <option value="LEGAL_AUDITOR">LEGAL AUDITOR</option>
                  <option value="VENDOR">VENDOR</option>
                </select>
                {stakeholders.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeStakeholder(idx)}
                    className="p-1.5 rounded text-zinc-400 hover:text-rose-600 transition-colors shrink-0"
                    title="Remove participant"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Upload & Run Button */}
      <button
        onClick={handleUpload}
        disabled={selectedFiles.length === 0 || isUploading}
        className="w-full mt-4 py-3 rounded-lg bg-zinc-950 hover:bg-black dark:bg-zinc-100 dark:hover:bg-white text-white dark:text-black font-bold text-xs flex items-center justify-center gap-2 shadow-xl hover:scale-[1.008] transition-all disabled:opacity-40"
      >
        {isUploading ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>INGESTING {selectedFiles.length} DOCUMENTS &amp; PROVISIONING DEAL-ROOM...</span>
          </>
        ) : (
          <span>CREATE CONTRACT REPOSITORY &amp; RUN ANALYSIS ({selectedFiles.length} Documents Selected) &rarr;</span>
        )}
      </button>

      {/* Progress Stages Bar */}
      {isUploading && (
        <div className="mt-4 p-4 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 space-y-2">
          <span className="text-[10px] font-mono text-zinc-500 uppercase font-bold block mb-1">
            Pipeline Execution Telemetry:
          </span>
          <div className="space-y-1.5">
            {PIPELINE_STAGES.map((st) => {
              const Icon = st.icon;
              const isCompleted = currentStage > st.id;
              const isCurrent = currentStage === st.id;

              return (
                <div
                  key={st.id}
                  className={`flex items-center gap-2 text-xs transition-colors ${
                    isCompleted
                      ? 'text-emerald-600 dark:text-emerald-400 font-medium'
                      : isCurrent
                      ? 'text-zinc-950 dark:text-zinc-100 font-semibold animate-pulse'
                      : 'text-zinc-400'
                  }`}
                >
                  {isCompleted ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  ) : isCurrent ? (
                    <Loader2 className="w-3.5 h-3.5 text-zinc-700 dark:text-zinc-300 animate-spin" />
                  ) : (
                    <Icon className="w-3.5 h-3.5" />
                  )}
                  <span>{st.label}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {errorMsg && (
        <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/80 border border-rose-300 dark:border-rose-800 text-rose-800 dark:text-rose-300 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}
    </div>
  );
}
