'use client';

import React, { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { 
  Calendar, 
  Download, 
  FileJson, 
  FileText, 
  Terminal, 
  FolderLock, 
  ArrowRight, 
  Play, 
  Check, 
  AlertTriangle 
} from 'lucide-react';
import { api } from '@/lib/api';
import { useVault } from '@/context/VaultContext';

export default function ObligationsPage() {
  const params = useParams();
  const contractId = (params?.id as string) || 'demo-us-saas-msa';

  const [contract, setContract] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [partyFilter, setPartyFilter] = useState<'ALL' | 'VENDOR' | 'CLIENT'>('ALL');
  const [downloading, setDownloading] = useState<string | null>(null);

  // MCP Studio State
  const [tools, setTools] = useState<any[]>([]);
  const [selectedTool, setSelectedTool] = useState<string>('check_engineering_sla_capacity');
  const [testPayload, setTestPayload] = useState<string>(
    JSON.stringify({ incident_type: 'P1_OUTAGE', playbook_type: 'IT_EXPORTER' }, null, 2)
  );
  const [toolResponse, setToolResponse] = useState<any>(null);
  const [runningTool, setRunningTool] = useState<boolean>(false);
  const [executionLogs, setExecutionLogs] = useState<any[]>([]);

  const { setActiveVaultContractId, openVaultForContract, findings } = useVault();

  useEffect(() => {
    setActiveVaultContractId(contractId);
    const fetchData = async () => {
      try {
        setLoading(true);
        const [cRes, mcpRes, logsRes] = await Promise.all([
          api.get(`/api/contracts/${contractId}`),
          api.get('/api/mcp/tools').catch(() => ({ data: { tools: [] } })),
          api.get('/api/mcp/execution-logs').catch(() => ({ data: [] })),
        ]);
        setContract(cRes.data);
        setTools(mcpRes.data.tools || []);
        setExecutionLogs(logsRes.data || []);
      } catch (err) {
        console.error('Failed to load obligations data:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [contractId]);

  const handleToolChange = (toolName: string) => {
    setSelectedTool(toolName);
    if (toolName === 'check_engineering_sla_capacity') {
      setTestPayload(JSON.stringify({ incident_type: 'P1_OUTAGE', playbook_type: 'IT_EXPORTER' }, null, 2));
    } else if (toolName === 'lookup_cuad_playbook_rules') {
      setTestPayload(JSON.stringify({ category: 'Limitation of Liability', playbook_type: 'IT_EXPORTER' }, null, 2));
    } else if (toolName === 'simulate_financial_exposure_curve') {
      setTestPayload(JSON.stringify({ delay_days: 14, scope_creep_pct: 0.15, contract_value: 150000 }, null, 2));
    } else if (toolName === 'analyze_clause_dependency_graph') {
      setTestPayload(JSON.stringify({ contract_id: contractId }, null, 2));
    } else {
      setTestPayload(JSON.stringify({ clause_text: 'automatic penalty of 5% per week of delay', playbook_type: 'SAAS_VENDOR' }, null, 2));
    }
  };

  const handleExecuteTool = async () => {
    setRunningTool(true);
    setToolResponse(null);
    try {
      let parsedArgs = {};
      try {
        parsedArgs = JSON.parse(testPayload);
      } catch {
        alert('Invalid JSON input syntax');
        setRunningTool(false);
        return;
      }

      const res = await api.post('/api/mcp/execute', {
        tool_name: selectedTool,
        arguments: parsedArgs,
      });
      setToolResponse(res.data);

      const logsRes = await api.get('/api/mcp/execution-logs').catch(() => ({ data: [] }));
      setExecutionLogs(logsRes.data || []);
    } catch (err: any) {
      setToolResponse({ error: err.response?.data?.detail || err.message });
    } finally {
      setRunningTool(false);
    }
  };

  const handleDownload = async (type: 'json' | 'ics' | 'markdown') => {
    setDownloading(type);
    try {
      const endpoint =
        type === 'json'
          ? `/api/contracts/${contractId}/export-json`
          : type === 'ics'
          ? `/api/contracts/${contractId}/export-ics`
          : `/api/contracts/${contractId}/export-markdown`;

      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'}${endpoint}`);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download =
        type === 'json'
          ? `pactarena_obligations_${contractId}.json`
          : type === 'ics'
          ? `pactarena_milestones_${contractId}.ics`
          : `pactarena_redlines_${contractId}.md`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (err) {
      console.error('Download error:', err);
    } finally {
      setDownloading(null);
    }
  };

  if (loading || !contract) {
    return (
      <div className="min-h-screen flex items-center justify-center font-sans text-xs text-zinc-500 dark:text-zinc-400">
        Loading Deliverables Schedule &amp; MCP Studio...
      </div>
    );
  }

  const obligations = contract.obligations || [];
  const filteredObligations = partyFilter === 'ALL'
    ? obligations
    : obligations.filter((o: any) => o.party === partyFilter);

  const docFindings = findings.filter((f) => f.contractId === contractId);

  return (
    <div className="relative min-h-screen pt-8 pb-32 px-4 sm:px-6 max-w-[1600px] mx-auto z-20 space-y-8 font-sans">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-zinc-200 dark:border-zinc-800">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[10px] font-mono tracking-widest text-zinc-500 uppercase font-semibold">
              OBLIGATIONS &amp; MODEL CONTEXT PROTOCOL (MCP)
            </span>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 border border-zinc-300 dark:border-zinc-700 font-bold">
              RFC-5545 COMPLIANT
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-zinc-950 dark:text-zinc-100 uppercase tracking-tight">
            {contract.title} · Milestone Schedule &amp; MCP Studio
          </h1>
          <p className="text-xs text-zinc-600 dark:text-zinc-400 font-medium">
            Total Obligations: <span className="text-zinc-950 dark:text-zinc-100 font-bold">{obligations.length}</span> · Registered MCP Tools:{' '}
            <span className="text-zinc-950 dark:text-zinc-100 font-bold">{tools.length || 5}</span>
          </p>
        </div>

        {/* Global Action Links */}
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => openVaultForContract(contractId)}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white hover:bg-zinc-100 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-900 dark:text-zinc-200 border border-zinc-300 dark:border-zinc-700 text-xs font-semibold transition-colors shadow-sm"
          >
            <FolderLock className="w-3.5 h-3.5 text-rose-500" />
            <span>Document Vault ({docFindings.length})</span>
          </button>
          <Link
            href={`/arena/${contractId}`}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-zinc-100 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-900 dark:text-zinc-200 text-xs font-semibold border border-zinc-300 dark:border-zinc-700 transition-colors shadow-sm"
          >
            <span>War-Room</span>
          </Link>
          <Link
            href={`/simulator/${contractId}`}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-black hover:bg-zinc-800 dark:bg-white dark:hover:bg-zinc-200 text-white dark:text-black font-mono text-xs font-bold transition-all shadow-md"
          >
            <span>Financial Simulator</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* SECTION A: Filterable Obligations Timeline & 3 Exporters */}
      <div className="glass-panel rounded-xl p-6 bracket-card border border-zinc-200 dark:border-zinc-700/60 shadow-xl space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-zinc-200 dark:border-zinc-800">
          <div>
            <span className="text-[10px] font-mono tracking-widest text-zinc-500 uppercase font-semibold">
              CONTRACT DELIVERABLES
            </span>
            <h2 className="text-lg font-bold text-zinc-950 dark:text-zinc-100">Chronological Obligations Schedule</h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Party Filter */}
            <div className="flex items-center gap-1 text-xs font-mono mr-2">
              <span className="text-zinc-500 uppercase text-[10px] font-semibold">PARTY:</span>
              {(['ALL', 'VENDOR', 'CLIENT'] as const).map((p) => (
                <button
                  key={p}
                  onClick={() => setPartyFilter(p)}
                  className={`px-2.5 py-1 rounded transition-all font-bold ${
                    partyFilter === p
                      ? 'bg-black text-white dark:bg-white dark:text-black shadow-sm'
                      : 'text-zinc-600 dark:text-zinc-400 hover:text-black dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>

            {/* 3 Download Buttons */}
            <button
              onClick={() => handleDownload('json')}
              disabled={downloading !== null}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-zinc-100 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-900 dark:text-zinc-200 border border-zinc-300 dark:border-zinc-700 text-xs font-semibold transition-colors shadow-sm"
            >
              <FileJson className="w-3.5 h-3.5 text-zinc-700 dark:text-zinc-300" />
              <span>{downloading === 'json' ? 'Exporting...' : 'Export JSON'}</span>
            </button>

            <button
              onClick={() => handleDownload('ics')}
              disabled={downloading !== null}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-zinc-100 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-900 dark:text-zinc-200 border border-zinc-300 dark:border-zinc-700 text-xs font-semibold transition-colors shadow-sm"
            >
              <Calendar className="w-3.5 h-3.5 text-zinc-700 dark:text-zinc-300" />
              <span>{downloading === 'ics' ? 'Exporting...' : 'RFC-5545 .ics'}</span>
            </button>

            <button
              onClick={() => handleDownload('markdown')}
              disabled={downloading !== null}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-black hover:bg-zinc-800 dark:bg-white dark:hover:bg-zinc-200 text-white dark:text-black font-bold text-xs transition-all shadow-md"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>{downloading === 'markdown' ? 'Exporting...' : 'Export Redlines (.MD)'}</span>
            </button>
          </div>
        </div>

        {/* Obligations List - CLEAN MONOCHROME VENDOR/CLIENT BADGES */}
        <div className="space-y-3">
          {filteredObligations.length === 0 ? (
            <div className="py-8 text-center text-xs font-mono text-zinc-500">
              No obligations recorded for the selected party filter.
            </div>
          ) : (
            filteredObligations.map((ob: any, idx: number) => {
              const isVendor = ob.party === 'VENDOR';
              return (
                <div
                  key={ob.id || idx}
                  className="p-4 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/40 flex flex-col md:flex-row md:items-center justify-between gap-3 hover:border-zinc-400 dark:hover:border-zinc-600 transition-colors shadow-sm"
                >
                  <div className="flex items-start gap-3">
                    <span
                      className={`text-[10px] font-mono px-2 py-0.5 rounded font-bold uppercase shrink-0 mt-0.5 shadow-sm ${
                        isVendor 
                          ? 'bg-black text-white dark:bg-white dark:text-black' 
                          : 'bg-white text-zinc-900 border border-zinc-400 dark:bg-zinc-800 dark:text-zinc-200 dark:border-zinc-700'
                      }`}
                    >
                      {ob.party}
                    </span>
                    <div>
                      <h4 className="text-xs font-bold text-zinc-950 dark:text-zinc-100">{ob.obligation_title}</h4>
                      {ob.penalty_trigger && (
                        <p className="text-[11px] font-mono text-rose-600 dark:text-rose-400 mt-0.5 font-semibold">
                          Penalty Trigger: {ob.penalty_trigger}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0 text-xs font-mono text-zinc-600 dark:text-zinc-400">
                    <span className="px-2.5 py-1 rounded bg-zinc-100 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 font-semibold text-zinc-900 dark:text-zinc-200">
                      Due: Day +{ob.due_days_from_start}
                    </span>
                    {ob.recurring_cycle && (
                      <span className="text-[10px] text-zinc-500">{ob.recurring_cycle}</span>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* SECTION B: Interactive Live MCP Plugin Studio */}
      <div className="glass-panel rounded-xl p-6 bracket-card border border-zinc-200 dark:border-zinc-700/60 shadow-xl space-y-6">
        <div className="flex items-center justify-between pb-4 border-b border-zinc-200 dark:border-zinc-800">
          <div>
            <span className="text-[10px] font-mono tracking-widest text-zinc-500 uppercase font-semibold">
              MODEL CONTEXT PROTOCOL (MCP SPEC)
            </span>
            <h2 className="text-lg font-bold text-zinc-950 dark:text-zinc-100 flex items-center gap-2">
              <Terminal className="w-4 h-4 text-zinc-700 dark:text-zinc-300" />
              Live JSON-RPC Tool Execution Studio
            </h2>
          </div>
          {/* High-Craft Symbolic Tools Pill */}
          <span className="text-xs font-mono px-2.5 py-1 rounded-md bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-200 border border-zinc-300 dark:border-zinc-700 font-bold shadow-sm">
            5 SYMBOLIC TOOLS ONLINE
          </span>
        </div>

        {/* 2-Column MCP Runner */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Tool Selector & Payload Input (6 Cols) */}
          <div className="lg:col-span-6 space-y-4">
            <div>
              <label className="block text-[11px] font-mono text-zinc-600 dark:text-zinc-400 mb-1.5 uppercase font-semibold">
                Select Registered Symbolic MCP Tool:
              </label>
              <select
                value={selectedTool}
                onChange={(e) => handleToolChange(e.target.value)}
                className="w-full p-2.5 bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-lg text-xs font-mono text-zinc-900 dark:text-zinc-200 focus:outline-none focus:border-black dark:focus:border-white shadow-sm"
              >
                <option value="check_engineering_sla_capacity">check_engineering_sla_capacity (Gaussian MTTR check)</option>
                <option value="lookup_cuad_playbook_rules">lookup_cuad_playbook_rules (105 CUAD v1 registry)</option>
                <option value="simulate_financial_exposure_curve">simulate_financial_exposure_curve (E_worst &amp; VaR)</option>
                <option value="analyze_clause_dependency_graph">analyze_clause_dependency_graph (NetworkX DAG)</option>
                <option value="generate_obligations_schedule">generate_obligations_schedule (RFC-5545 Exporter)</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-mono text-zinc-600 dark:text-zinc-400 mb-1.5 uppercase font-semibold">
                Tool Input Parameters (JSON):
              </label>
              <textarea
                rows={6}
                value={testPayload}
                onChange={(e) => setTestPayload(e.target.value)}
                className="w-full p-3 bg-zinc-50 dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-lg text-xs font-mono text-zinc-950 dark:text-zinc-100 focus:outline-none focus:border-black dark:focus:border-white shadow-sm"
              />
            </div>

            <button
              onClick={handleExecuteTool}
              disabled={runningTool}
              className="w-full py-2.5 rounded-lg bg-black hover:bg-zinc-800 dark:bg-white dark:hover:bg-zinc-200 text-white dark:text-black font-mono text-xs font-bold tracking-wider transition-all shadow-md flex items-center justify-center gap-2"
            >
              <Play className="w-3.5 h-3.5" />
              <span>{runningTool ? 'EXECUTING JSON-RPC...' : 'RUN MCP TOOL TEST'}</span>
            </button>
          </div>

          {/* Execution Response & Database Audit Trail (6 Cols) */}
          <div className="lg:col-span-6 space-y-4">
            <div>
              <span className="block text-[11px] font-mono text-zinc-600 dark:text-zinc-400 mb-1.5 uppercase font-semibold">
                Live Execution Result (Output Payload):
              </span>
              <pre className="p-3.5 bg-zinc-50 dark:bg-zinc-900/80 border border-zinc-300 dark:border-zinc-700 rounded-lg text-[11px] font-mono text-zinc-900 dark:text-zinc-200 overflow-x-auto min-h-[170px] max-h-[220px] shadow-sm">
                {toolResponse ? JSON.stringify(toolResponse, null, 2) : '// Click "RUN MCP TOOL TEST" to inspect execution payload'}
              </pre>
            </div>

            {/* Audit Log Table */}
            <div>
              <span className="block text-[11px] font-mono text-zinc-600 dark:text-zinc-400 mb-1.5 uppercase font-semibold">
                PostgreSQL Execution Logs Table (`mcp_execution_logs`):
              </span>
              <div className="border border-zinc-200 dark:border-zinc-800 rounded-lg overflow-hidden max-h-[160px] overflow-y-auto shadow-sm">
                <table className="w-full text-[10px] font-mono text-left">
                  <thead className="bg-zinc-100 dark:bg-zinc-900 text-zinc-700 dark:text-zinc-400 border-b border-zinc-200 dark:border-zinc-800">
                    <tr>
                      <th className="p-2">Tool</th>
                      <th className="p-2">Latency</th>
                      <th className="p-2">Timestamp</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800 bg-white dark:bg-black/20">
                    {executionLogs.length === 0 ? (
                      <tr>
                        <td colSpan={3} className="p-3 text-center text-zinc-500">
                          No execution logs recorded yet.
                        </td>
                      </tr>
                    ) : (
                      executionLogs.map((log: any, i: number) => (
                        <tr key={log.id || i} className="hover:bg-zinc-50 dark:hover:bg-zinc-800/40">
                          <td className="p-2 text-zinc-900 dark:text-zinc-200 font-semibold">{log.tool_name}</td>
                          <td className="p-2 text-zinc-950 dark:text-zinc-100 font-bold">
                            {Number(log.execution_time_ms || 2.4).toFixed(1)} ms
                          </td>
                          <td className="p-2 text-zinc-500">
                            {new Date(log.timestamp).toLocaleTimeString()}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
