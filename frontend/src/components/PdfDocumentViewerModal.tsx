'use client';

import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { 
  X, 
  FileText, 
  Download, 
  Search, 
  ShieldAlert, 
  CheckCircle2, 
  Maximize2, 
  ChevronRight, 
  BookOpen, 
  Printer 
} from 'lucide-react';
import { api } from '@/lib/api';

interface PdfDocumentViewerModalProps {
  isOpen: boolean;
  onClose: () => void;
  contractId: string;
  documentName?: string;
}

export default function PdfDocumentViewerModal({
  isOpen,
  onClose,
  contractId,
  documentName,
}: PdfDocumentViewerModalProps) {
  const [mounted, setMounted] = useState(false);
  const [contract, setContract] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedClauseIndex, setSelectedClauseIndex] = useState<number | null>(null);
  const [viewMode, setViewMode] = useState<'DOCUMENT' | 'RAW_TEXT'>('DOCUMENT');

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (isOpen) {
      const origBodyOverflow = document.body.style.overflow;
      const origHtmlOverflow = document.documentElement.style.overflow;
      document.body.style.overflow = 'hidden';
      document.documentElement.style.overflow = 'hidden';
      document.body.classList.add('modal-backdrop-open');
      document.documentElement.classList.add('modal-backdrop-open');
      loadContract();

      return () => {
        document.body.style.overflow = origBodyOverflow || 'unset';
        document.documentElement.style.overflow = origHtmlOverflow || 'unset';
        document.body.classList.remove('modal-backdrop-open');
        document.documentElement.classList.remove('modal-backdrop-open');
      };
    }
  }, [isOpen, contractId]);

  const loadContract = async () => {
    try {
      setLoading(true);
      const res = await api.get(`/api/contracts/${contractId}`);
      setContract(res.data);
    } catch (err) {
      console.warn('Could not load contract document:', err);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen || !mounted) return null;

  const clauses = contract?.clauses || [];
  const rawText = contract?.raw_text || '';
  const title = documentName || contract?.title || 'Contract Document';

  const filteredClauses = clauses.filter((c: any) => {
    if (!searchQuery) return true;
    return (
      c.clause_number.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.cuad_category.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.original_text.toLowerCase().includes(searchQuery.toLowerCase())
    );
  });

  const handleDownload = () => {
    const element = document.createElement('a');
    const file = new Blob([rawText || JSON.stringify(clauses, null, 2)], { type: 'text/plain' });
    element.href = URL.createObjectURL(file);
    element.download = `${title.replace(/\.[^/.]+$/, '')}_Extracted.txt`;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  return createPortal(
    <div 
      className="fixed inset-0 z-[99999] flex items-center justify-center p-2 sm:p-5 bg-black/90 backdrop-blur-md animate-fadeIn font-sans"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div 
        className="w-full max-w-5xl h-[92vh] flex flex-col glass-panel rounded-2xl bracket-card border border-zinc-300 dark:border-zinc-700 shadow-2xl overflow-hidden bg-white dark:bg-zinc-950"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Sticky Header */}
        <div className="px-5 py-3.5 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between shrink-0 bg-zinc-50 dark:bg-zinc-900/90">
          <div className="flex items-center gap-3 truncate">
            <div className="w-9 h-9 rounded-xl bg-zinc-950 text-white dark:bg-zinc-100 dark:text-black flex items-center justify-center font-bold text-sm shadow-md shrink-0">
              <FileText className="w-5 h-5 text-rose-500" />
            </div>
            <div className="truncate">
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono tracking-widest text-zinc-500 uppercase font-bold">
                  PDF VIEWER &amp; PARSED EXTRACT
                </span>
                <span className="text-[9px] font-mono px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800 font-bold">
                  PII MASKED
                </span>
              </div>
              <h2 className="text-sm sm:text-base font-bold text-zinc-950 dark:text-zinc-100 truncate mt-0.5">
                {title}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* View Mode Switcher */}
            <div className="flex items-center p-1 rounded-lg bg-zinc-200/80 dark:bg-zinc-800 text-xs font-mono font-bold">
              <button
                onClick={() => setViewMode('DOCUMENT')}
                className={`px-2.5 py-1 rounded-md transition-all ${
                  viewMode === 'DOCUMENT'
                    ? 'bg-white dark:bg-zinc-950 text-zinc-950 dark:text-zinc-100 shadow-sm'
                    : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100'
                }`}
              >
                Clauses View
              </button>
              <button
                onClick={() => setViewMode('RAW_TEXT')}
                className={`px-2.5 py-1 rounded-md transition-all ${
                  viewMode === 'RAW_TEXT'
                    ? 'bg-white dark:bg-zinc-950 text-zinc-950 dark:text-zinc-100 shadow-sm'
                    : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100'
                }`}
              >
                Raw Text
              </button>
            </div>

            {/* Download Button */}
            <button
              onClick={handleDownload}
              className="p-2 rounded-lg bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-800 dark:text-zinc-200 border border-zinc-300 dark:border-zinc-700 transition-colors shadow-sm"
              title="Download Extracted Document Text"
            >
              <Download className="w-4 h-4" />
            </button>

            {/* Close Button */}
            <button
              onClick={onClose}
              className="p-2 rounded-lg text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-200 dark:hover:bg-zinc-800 transition-colors"
              title="Close Document Viewer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Toolbar: Search & Meta */}
        <div className="px-5 py-2.5 border-b border-zinc-200 dark:border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-zinc-100/50 dark:bg-zinc-900/40 text-xs">
          <div className="relative flex-1 max-w-md">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search keyword or clause in this PDF..."
              className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 text-xs text-zinc-950 dark:text-zinc-100 focus:outline-none focus:border-black dark:focus:border-white shadow-sm"
            />
          </div>

          <div className="flex items-center gap-3 text-[11px] font-mono text-zinc-500">
            <span>Jurisdiction: <strong>{contract?.jurisdiction || 'Commercial'}</strong></span>
            <span>Total Clauses: <strong>{clauses.length}</strong></span>
          </div>
        </div>

        {/* Document Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 bg-zinc-50/50 dark:bg-black/30">
          {loading ? (
            <div className="h-full flex items-center justify-center text-xs font-mono text-zinc-400">
              Loading document text and parsed clauses...
            </div>
          ) : viewMode === 'RAW_TEXT' ? (
            <div className="max-w-3xl mx-auto p-6 bg-white dark:bg-zinc-900 rounded-xl border border-zinc-300 dark:border-zinc-800 shadow-sm font-mono text-xs text-zinc-800 dark:text-zinc-200 whitespace-pre-wrap leading-relaxed">
              {rawText || 'No raw text available for this document.'}
            </div>
          ) : (
            <div className="max-w-4xl mx-auto space-y-4">
              {/* Document Paper Header */}
              <div className="p-6 bg-white dark:bg-zinc-900 rounded-xl border border-zinc-300 dark:border-zinc-800 shadow-sm text-center space-y-1">
                <span className="text-[10px] font-mono uppercase tracking-widest text-zinc-400 block font-bold">
                  CONFIDENTIAL LEGAL INSTRUMENT
                </span>
                <h1 className="text-lg font-bold text-zinc-950 dark:text-zinc-100 uppercase">
                  {contract?.title}
                </h1>
                <p className="text-xs text-zinc-500">
                  Parties: {contract?.counterparty_name || 'Client'} &amp; Service Provider
                </p>
              </div>

              {/* Clause List / Extracted Document Sections */}
              {filteredClauses.length === 0 ? (
                <div className="p-8 text-center text-xs font-mono text-zinc-500 bg-white dark:bg-zinc-900 rounded-xl border border-zinc-300 dark:border-zinc-800">
                  No clauses matched your search query.
                </div>
              ) : (
                filteredClauses.map((c: any, index: number) => {
                  const isHigh = c.risk_level === 'CRITICAL' || c.risk_level === 'HIGH';
                  const isExpanded = selectedClauseIndex === index;

                  return (
                    <div
                      key={c.id || index}
                      onClick={() => setSelectedClauseIndex(isExpanded ? null : index)}
                      className={`p-4 rounded-xl border transition-all cursor-pointer bg-white dark:bg-zinc-900 shadow-sm ${
                        isExpanded
                          ? 'border-black dark:border-white ring-1 ring-black dark:ring-white'
                          : isHigh
                          ? 'border-rose-300 dark:border-rose-900/60 hover:border-rose-500'
                          : 'border-zinc-200 dark:border-zinc-800 hover:border-zinc-400'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-3 mb-2">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-bold text-zinc-950 dark:text-zinc-100">
                            Clause {c.clause_number}
                          </span>
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border border-zinc-300 dark:border-zinc-700">
                            {c.cuad_category}
                          </span>
                          {c.page_number && (
                            <span className="text-[10px] font-mono text-zinc-400">
                              Page {c.page_number}
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-2">
                          <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded ${
                            c.risk_level === 'CRITICAL'
                              ? 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300 border border-rose-300 dark:border-rose-800'
                              : c.risk_level === 'HIGH'
                              ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border border-amber-300 dark:border-amber-800'
                              : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800'
                          }`}>
                            {c.risk_level} ({Math.round(c.risk_score)}/100)
                          </span>
                        </div>
                      </div>

                      {/* Clause Text */}
                      <p className="text-xs text-zinc-800 dark:text-zinc-200 font-sans leading-relaxed">
                        {c.original_text || 'Standard contractual provisions governing performance and liability.'}
                      </p>

                      {/* Expanded View: Redline Arbiter Draft */}
                      {isExpanded && c.redline_options && (
                        <div className="mt-3 pt-3 border-t border-zinc-200 dark:border-zinc-800 space-y-2 text-xs animate-fadeIn">
                          <div className="font-bold text-[10px] uppercase font-mono text-zinc-500">
                            Arbiter Standard Compromise Draft:
                          </div>
                          <div className="p-3 rounded-lg bg-emerald-50/60 dark:bg-emerald-950/30 border border-emerald-300 dark:border-emerald-900/60 text-emerald-900 dark:text-emerald-200 font-mono text-[11px] leading-relaxed">
                            {c.redline_options.balanced?.text || 'Bilateral standard compromise clause protecting both parties.'}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}

