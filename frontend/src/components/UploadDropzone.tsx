'use client';

import React, { useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { UploadCloud, FileText, CheckCircle2, ShieldCheck, Cpu, GitFork, AlertCircle, Loader2 } from 'lucide-react';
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
  const [contractTitle, setContractTitle] = useState<string>('');
  const [counterparty, setCounterparty] = useState<string>('');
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

    const formData = new FormData();
    formData.append('file', selectedFile);
    formData.append('title', contractTitle || selectedFile.name);
    formData.append('playbook_type', playbookType);
    if (counterparty) formData.append('counterparty_name', counterparty);

    // Multi-stage animation progression simulation
    const stageTimer = setInterval(() => {
      setCurrentStage((prev) => (prev < 4 ? prev + 1 : prev));
    }, 600);

    try {
      const res = await api.post('/api/contracts/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      clearInterval(stageTimer);
      setCurrentStage(4);
      setTimeout(() => {
        router.push(`/contracts/${res.data.contract_id}`);
      }, 700);
    } catch (err: any) {
      clearInterval(stageTimer);
      setIsUploading(false);
      setErrorMsg(err?.response?.data?.detail || 'Failed to upload and analyze contract.');
    }
  };

  return (
    <div className="w-full bg-slate-900/60 border border-slate-800 rounded-2xl p-6 shadow-xl backdrop-blur-sm">
      <div className="flex items-center gap-2 mb-4">
        <UploadCloud className="w-5 h-5 text-indigo-400" />
        <h2 className="text-base font-bold text-white">Custom Contract PDF Ingestion Hub</h2>
      </div>

      {/* Playbook Selection */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-4">
        <button
          type="button"
          onClick={() => setPlaybookType('SAAS_VENDOR')}
          className={`p-3 rounded-xl border text-left transition-all ${
            playbookType === 'SAAS_VENDOR'
              ? 'bg-indigo-600/15 border-indigo-500 text-white shadow-sm'
              : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:border-slate-700'
          }`}
        >
          <span className="font-bold text-xs block mb-1">Standard SaaS & Agency SLA</span>
          <span className="text-[11px] opacity-75">US/EU standard SaaS terms, uptime credits & liability caps</span>
        </button>

        <button
          type="button"
          onClick={() => setPlaybookType('IT_EXPORTER')}
          className={`p-3 rounded-xl border text-left transition-all ${
            playbookType === 'IT_EXPORTER'
              ? 'bg-indigo-600/15 border-indigo-500 text-white shadow-sm'
              : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:border-slate-700'
          }`}
        >
          <span className="font-bold text-xs block mb-1">BD IT Exporter vs Foreign Client</span>
          <span className="text-[11px] opacity-75">UAT deadlock traps, WIP recovery & 5% weekly delay fines</span>
        </button>

        <button
          type="button"
          onClick={() => setPlaybookType('NRB_CROSS_BORDER')}
          className={`p-3 rounded-xl border text-left transition-all ${
            playbookType === 'NRB_CROSS_BORDER'
              ? 'bg-indigo-600/15 border-indigo-500 text-white shadow-sm'
              : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:border-slate-700'
          }`}
        >
          <span className="font-bold text-xs block mb-1">NRB Cross-Border JV & Equity</span>
          <span className="text-[11px] opacity-75">Foreign exchange repatriation, SIAC arbitration & dilution</span>
        </button>
      </div>

      {/* Drag & Drop Area */}
      <div
        onClick={() => fileInputRef.current?.click()}
        className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-all ${
          selectedFile
            ? 'border-emerald-500/50 bg-emerald-950/10'
            : 'border-slate-700 hover:border-indigo-500 bg-slate-950/40 hover:bg-slate-950/60'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf"
          onChange={handleFileChange}
          className="hidden"
        />
        <div className="flex flex-col items-center justify-center gap-2">
          {selectedFile ? (
            <>
              <div className="w-10 h-10 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
                <FileText className="w-5 h-5" />
              </div>
              <span className="text-xs font-bold text-white">{selectedFile.name}</span>
              <span className="text-[11px] text-emerald-400 font-mono">
                {(selectedFile.size / 1024).toFixed(1)} KB — Ready to Scan
              </span>
            </>
          ) : (
            <>
              <div className="w-10 h-10 rounded-full bg-indigo-500/20 text-indigo-400 flex items-center justify-center">
                <UploadCloud className="w-5 h-5" />
              </div>
              <span className="text-xs font-bold text-slate-200">
                Click to browse or drag & drop your contract PDF
              </span>
              <span className="text-[11px] text-slate-500">
                Automatic PII Masking: Emails, phone numbers, and bank account numbers are redacted before inference.
              </span>
            </>
          )}
        </div>
      </div>

      {/* Metadata Inputs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4">
        <div>
          <label className="text-[11px] text-slate-400 block mb-1">Contract Title (Optional)</label>
          <input
            type="text"
            placeholder="e.g. Master Services Agreement 2026"
            value={contractTitle}
            onChange={(e) => setContractTitle(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-indigo-500"
          />
        </div>
        <div>
          <label className="text-[11px] text-slate-400 block mb-1">Counterparty Entity (Optional)</label>
          <input
            type="text"
            placeholder="e.g. Apex Global Solutions LLC"
            value={counterparty}
            onChange={(e) => setCounterparty(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-indigo-500"
          />
        </div>
      </div>

      {/* Error Alert */}
      {errorMsg && (
        <div className="mt-3 p-3 rounded-lg bg-rose-950/60 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Upload & Ingestion Button */}
      <button
        onClick={handleUpload}
        disabled={!selectedFile || isUploading}
        className="w-full mt-4 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-cyan-500 hover:from-indigo-500 hover:to-cyan-400 disabled:opacity-50 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-indigo-500/20 transition-all"
      >
        {isUploading ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Processing Pipeline...</span>
          </>
        ) : (
          <span>Launch Neuro-Symbolic Ingestion Pipeline</span>
        )}
      </button>

      {/* Pipeline Scanning Beam Animation */}
      {isUploading && (
        <div className="mt-4 p-4 rounded-xl bg-slate-950 border border-indigo-500/30 space-y-2 animate-fadeIn">
          <span className="text-[11px] font-mono text-cyan-400 font-bold block mb-1">
            ⚡ Automated Ingestion Stages:
          </span>
          {PIPELINE_STAGES.map((st) => {
            const Icon = st.icon;
            const isDone = currentStage > st.id;
            const isCurrent = currentStage === st.id;
            return (
              <div
                key={st.id}
                className={`flex items-center gap-2.5 text-xs transition-colors ${
                  isDone
                    ? 'text-emerald-400'
                    : isCurrent
                    ? 'text-cyan-300 font-bold animate-pulse'
                    : 'text-slate-600'
                }`}
              >
                {isDone ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                ) : (
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                )}
                <span>{st.label}</span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

