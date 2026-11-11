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
  Loader2 
} from 'lucide-react';
import { api } from '@/lib/api';

const PIPELINE_STAGES = [
  { id: 1, label: 'Stage 1: PyMuPDF Local Text & Nested Table Extraction', icon: FileText },
  { id: 2, label: 'Stage 2: PII Anonymization Shield (Emails, Phones, IBANs Masked)', icon: ShieldCheck },
  { id: 3, label: 'Stage 3: NetworkX Condensation Graph & Circular Cycle Check', icon: GitFork },
  { id: 4, label: 'Stage 4: 3-Agent Adversarial War-Room (Opposing Counsel, Defender, Arbiter)', icon: Cpu },
];

export default function UploadDropzone() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [playbookType, setPlaybookType] = useState<string>('SAAS_VENDOR');
  const [customPlaybook, setCustomPlaybook] = useState<string>('');
  const [contractTitle, setContractTitle] = useState<string>('');
  const [counterparty, setCounterparty] = useState<string>('');
  const [jurisdiction, setJurisdiction] = useState<string>('US - Delaware');
  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [currentStage, setCurrentStage] = useState<number>(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setSelectedFile(file);
      if (!contractTitle) {
        setContractTitle(file.name.replace(/\.[^/.]+$/, ''));
      }
    }
  };

  const handleUpload = async () => {
    if (!selectedFile) return;

    setIsUploading(true);
    setErrorMsg(null);
    setCurrentStage(1);

    const activePlaybook = playbookType === 'CUSTOM' ? (customPlaybook || 'GENERAL_COMMERCIAL') : playbookType;

    const formData = new FormData();
    formData.append('file', selectedFile);
    formData.append('title', contractTitle || selectedFile.name);
    formData.append('playbook_type', activePlaybook);
    formData.append('jurisdiction', jurisdiction || 'Global Commercial');
    if (counterparty) formData.append('counterparty_name', counterparty);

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
        router.push(`/arena/${res.data.contract_id}`);
      }, 600);
    } catch (err: any) {
      clearInterval(stageTimer);
      setIsUploading(false);
      setErrorMsg(err.response?.data?.detail || 'Failed to upload and analyze contract PDF.');
    }
  };

  return (
    <div className="w-full glass-panel rounded-xl p-6 bracket-card border border-zinc-700/60 shadow-xl space-y-4 font-sans text-xs">
      <div className="flex items-center justify-between pb-3 border-b border-zinc-800">
        <div className="flex items-center gap-2">
          <UploadCloud className="w-4 h-4 text-zinc-300" />
          <h3 className="font-bold text-zinc-100 uppercase tracking-wider text-sm">
            Autonomous PDF Ingestion Pipeline
          </h3>
        </div>
        <span className="text-[10px] px-2 py-0.5 rounded bg-zinc-800 text-zinc-400 border border-zinc-700 font-mono">
          LOCAL PARSING · NO PII LEAKAGE
        </span>
      </div>

      {/* Playbook Selector Tabs (Includes Custom option for dynamic filtering) */}
      <div>
        <label className="text-[11px] font-medium text-zinc-400 block mb-1.5 uppercase">
          Select or Specify Legal Playbook / Category:
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
          <button
            type="button"
            onClick={() => setPlaybookType('SAAS_VENDOR')}
            className={`p-3 rounded-lg border text-left transition-all ${
              playbookType === 'SAAS_VENDOR'
                ? 'bg-zinc-200 text-black font-semibold border-zinc-300 shadow-md'
                : 'bg-black/30 border-zinc-800 text-zinc-400 hover:border-zinc-700'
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
                ? 'bg-zinc-200 text-black font-semibold border-zinc-300 shadow-md'
                : 'bg-black/30 border-zinc-800 text-zinc-400 hover:border-zinc-700'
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
                ? 'bg-zinc-200 text-black font-semibold border-zinc-300 shadow-md'
                : 'bg-black/30 border-zinc-800 text-zinc-400 hover:border-zinc-700'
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
                ? 'bg-zinc-200 text-black font-semibold border-zinc-300 shadow-md'
                : 'bg-black/30 border-zinc-800 text-zinc-400 hover:border-zinc-700'
            }`}
          >
            <div className="font-semibold text-xs">Custom Category</div>
            <div className="text-[10px] opacity-75 mt-0.5">
              Define your own playbook category.
            </div>
          </button>
        </div>

        {/* Custom Playbook Input */}
        {playbookType === 'CUSTOM' && (
          <div className="mt-2.5">
            <input
              type="text"
              value={customPlaybook}
              onChange={(e) => setCustomPlaybook(e.target.value)}
              placeholder="Enter Custom Category / Playbook (e.g. FINTECH_OUTSOURCING, HEALTHCARE_SOW)"
              className="w-full bg-black/40 border border-zinc-700 rounded-lg px-3 py-1.5 text-xs text-zinc-200 focus:outline-none focus:border-zinc-500 font-mono"
            />
          </div>
        )}
      </div>

      {/* Drag & Drop File Zone */}
      <div
        onClick={() => fileInputRef.current?.click()}
        className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-all ${
          selectedFile
            ? 'border-emerald-600 bg-emerald-950/20'
            : 'border-zinc-700 hover:border-zinc-500 bg-black/20 hover:bg-black/40'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf"
          onChange={handleFileChange}
          className="hidden"
        />
        <div className="flex flex-col items-center gap-2">
          <div className="w-10 h-10 rounded-full bg-zinc-800 flex items-center justify-center text-zinc-300">
            <UploadCloud className="w-5 h-5" />
          </div>
          <div>
            <span className="text-xs font-bold text-zinc-200 block">
              {selectedFile ? selectedFile.name : 'Click or Drag & Drop Contract PDF'}
            </span>
            <span className="text-[11px] text-zinc-500">
              {selectedFile
                ? `${(selectedFile.size / 1024).toFixed(1)} KB · Ready to Ingest`
                : 'Supports commercial agreements, MSAs, SOWs, and SLA annexes'}
            </span>
          </div>
        </div>
      </div>

      {/* Contract Metadata Fields */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
        <div>
          <label className="text-[10px] uppercase font-mono text-zinc-400 block mb-1">Contract Title</label>
          <input
            type="text"
            value={contractTitle}
            onChange={(e) => setContractTitle(e.target.value)}
            placeholder="e.g. Master Services Agreement 2026"
            className="w-full bg-black/40 border border-zinc-700 rounded-lg px-3 py-1.5 text-xs text-zinc-200 focus:outline-none focus:border-zinc-500 font-sans"
          />
        </div>
        <div>
          <label className="text-[10px] uppercase font-mono text-zinc-400 block mb-1">Counterparty Entity</label>
          <input
            type="text"
            value={counterparty}
            onChange={(e) => setCounterparty(e.target.value)}
            placeholder="e.g. Acme Global Enterprises LLC"
            className="w-full bg-black/40 border border-zinc-700 rounded-lg px-3 py-1.5 text-xs text-zinc-200 focus:outline-none focus:border-zinc-500 font-sans"
          />
        </div>
        <div>
          <label className="text-[10px] uppercase font-mono text-zinc-400 block mb-1">Jurisdiction / Law</label>
          <input
            type="text"
            value={jurisdiction}
            onChange={(e) => setJurisdiction(e.target.value)}
            placeholder="e.g. US - Delaware, UK - London, Singapore, Bangladesh"
            className="w-full bg-black/40 border border-zinc-700 rounded-lg px-3 py-1.5 text-xs text-zinc-200 focus:outline-none focus:border-zinc-500 font-sans"
          />
        </div>
      </div>

      {/* Upload & Run Button */}
      <button
        onClick={handleUpload}
        disabled={!selectedFile || isUploading}
        className="w-full mt-4 py-3 rounded-lg bg-zinc-100 hover:bg-white text-black font-semibold text-xs flex items-center justify-center gap-2 shadow-xl hover:scale-[1.01] transition-all disabled:opacity-40"
      >
        {isUploading ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>ANALYZING CONTRACT TOPOLOGY &amp; MATH...</span>
          </>
        ) : (
          <span>RUN FULL PIPELINE INSPECTION &rarr;</span>
        )}
      </button>

      {/* Progress Stages Bar */}
      {isUploading && (
        <div className="mt-4 p-4 rounded-xl bg-black/40 border border-zinc-700/80 space-y-2">
          <span className="text-[10px] font-mono text-zinc-400 uppercase font-bold block mb-1">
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
                      ? 'text-emerald-400 font-medium'
                      : isCurrent
                      ? 'text-zinc-200 font-semibold animate-pulse'
                      : 'text-zinc-600'
                  }`}
                >
                  {isCompleted ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  ) : isCurrent ? (
                    <Loader2 className="w-3.5 h-3.5 text-zinc-300 animate-spin" />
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
        <div className="p-3 rounded-lg bg-rose-950/80 border border-rose-800 text-rose-300 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}
    </div>
  );
}
