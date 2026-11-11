'use client';

import React, { useState, useEffect } from 'react';
import { X, Terminal, Play, Clock, CheckCircle2, RefreshCw, Cpu } from 'lucide-react';
import { api } from '@/lib/api';

interface DrawerProps {
  isOpen: boolean;
  onClose: () => void;
  contractId?: string;
}

export default function McpTelemetryDrawer({ isOpen, onClose, contractId }: DrawerProps) {
  const [tools, setTools] = useState<any[]>([]);
  const [selectedTool, setSelectedTool] = useState<string>('check_engineering_sla_capacity');
  const [testPayload, setTestPayload] = useState<string>(
    JSON.stringify({ promised_resolution_hours: 4.0, org_name: 'TechCore Agency' }, null, 2)
  );
  const [running, setRunning] = useState<boolean>(false);
  const [testResponse, setTestResponse] = useState<any>(null);
  const [executionLogs, setExecutionLogs] = useState<any[]>([]);

  useEffect(() => {
    if (isOpen) {
      loadTools();
      if (contractId) loadLogs(contractId);
    }
  }, [isOpen, contractId]);

  const loadTools = async () => {
    try {
      const res = await api.get('/api/mcp/tools');
      setTools(res.data.tools || []);
    } catch (err) {
      console.warn('Could not load MCP tools:', err);
    }
  };

  const loadLogs = async (cId: string) => {
    try {
      const res = await api.get(`/api/mcp/logs/${cId}`);
      setExecutionLogs(res.data || []);
    } catch (err) {
      console.warn('Could not load MCP logs:', err);
    }
  };

  const handleToolChange = (toolName: string) => {
    setSelectedTool(toolName);
    if (toolName === 'check_engineering_sla_capacity') {
      setTestPayload(JSON.stringify({ promised_resolution_hours: 4.0, org_name: 'TechCore Agency' }, null, 2));
    } else if (toolName === 'lookup_cuad_playbook_rules') {
      setTestPayload(JSON.stringify({ clause_text: 'automatic penalty of 5% per week of delay', playbook_type: 'SAAS_VENDOR' }, null, 2));
    } else if (toolName === 'simulate_financial_exposure_curve') {
      setTestPayload(JSON.stringify({ contract_value: 150000, delay_days: 21, scope_creep_pct: 0.20 }, null, 2));
    } else if (toolName === 'analyze_clause_dependency_graph') {
      setTestPayload(JSON.stringify({ contract_id: contractId || 'demo-us-saas-msa' }, null, 2));
    } else {
      setTestPayload(JSON.stringify({ contract_id: contractId || 'demo-us-saas-msa' }, null, 2));
    }
  };

  const handleRunTool = async () => {
    setRunning(true);
    setTestResponse(null);
    try {
      const parsedParams = JSON.parse(testPayload);
      const res = await api.post('/api/mcp/execute', {
        tool_name: selectedTool,
        contract_id: contractId || 'demo-us-saas-msa',
        parameters: parsedParams
      });
      setTestResponse(res.data);
      if (contractId) loadLogs(contractId);
    } catch (err: any) {
      setTestResponse({
        error: err?.response?.data?.detail || err.message || 'Execution error'
      });
    }
    setRunning(false);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-black/60 backdrop-blur-sm font-sans">
      <div className="absolute inset-y-0 right-0 max-w-full flex pl-10">
        <div className="w-screen max-w-xl bg-white dark:bg-[#141418] border-l border-zinc-300 dark:border-zinc-800 shadow-2xl flex flex-col transition-colors">
          {/* Header */}
          <div className="p-4 bg-zinc-50 dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-zinc-900 text-white dark:bg-zinc-100 dark:text-black flex items-center justify-center font-bold shadow-sm">
                <Terminal className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-zinc-950 dark:text-zinc-100 flex items-center gap-2">
                  Model Context Protocol (MCP) Live Inspector
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-zinc-200 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-300 border border-zinc-300 dark:border-zinc-700 font-bold">
                    JSON-RPC 2.0
                  </span>
                </h2>
                <p className="text-[11px] text-zinc-600 dark:text-zinc-400 font-medium">Deterministic Symbolic Tool Telemetry</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-zinc-500 hover:text-black dark:text-zinc-400 dark:hover:text-white hover:bg-zinc-200 dark:hover:bg-zinc-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Drawer Body */}
          <div className="p-5 overflow-y-auto space-y-5 flex-1 text-xs">
            {/* Live Interactive Tool Tester */}
            <div className="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-900/80 border border-zinc-200 dark:border-zinc-800 space-y-3 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="font-bold text-zinc-950 dark:text-zinc-100 text-xs flex items-center gap-1.5">
                  <Cpu className="w-4 h-4 text-zinc-700 dark:text-zinc-300" />
                  <span>Execute MCP Symbolic Tool Live</span>
                </span>
                <span className="text-[10px] text-zinc-500 font-mono font-semibold">Interactive Verification Testbed</span>
              </div>

              <div>
                <label className="text-[11px] text-zinc-600 dark:text-zinc-400 font-semibold block mb-1">Select Registered Tool</label>
                <select
                  value={selectedTool}
                  onChange={(e) => handleToolChange(e.target.value)}
                  className="w-full bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-lg px-2.5 py-1.5 text-zinc-950 dark:text-zinc-100 font-mono text-xs focus:outline-none focus:border-black dark:focus:border-white shadow-sm"
                >
                  {tools.map((t) => (
                    <option key={t.name} value={t.name}>
                      {t.name}
                    </option>
                  ))}
                  {tools.length === 0 && (
                    <>
                      <option value="check_engineering_sla_capacity">check_engineering_sla_capacity</option>
                      <option value="lookup_cuad_playbook_rules">lookup_cuad_playbook_rules</option>
                      <option value="analyze_clause_dependency_graph">analyze_clause_dependency_graph</option>
                      <option value="simulate_financial_exposure_curve">simulate_financial_exposure_curve</option>
                      <option value="generate_obligations_schedule">generate_obligations_schedule</option>
                    </>
                  )}
                </select>
              </div>

              <div>
                <label className="text-[11px] text-zinc-600 dark:text-zinc-400 font-semibold block mb-1">JSON Parameters Payload</label>
                <textarea
                  rows={4}
                  value={testPayload}
                  onChange={(e) => setTestPayload(e.target.value)}
                  className="w-full bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-lg p-2.5 text-zinc-950 dark:text-zinc-100 font-mono text-[11px] focus:outline-none focus:border-black dark:focus:border-white resize-none shadow-sm"
                />
              </div>

              <button
                onClick={handleRunTool}
                disabled={running}
                className="w-full py-2 rounded-lg bg-black hover:bg-zinc-800 dark:bg-white dark:hover:bg-zinc-200 text-white dark:text-black font-bold text-xs flex items-center justify-center gap-2 transition-all shadow-md"
              >
                {running ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Executing via JSON-RPC...</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>Run MCP Tool &amp; Measure Latency</span>
                  </>
                )}
              </button>

              {/* Execution Result */}
              {testResponse && (
                <div className="p-3 rounded-lg bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 space-y-2 shadow-sm">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-semibold text-zinc-900 dark:text-zinc-300 flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5 text-zinc-900 dark:text-zinc-100" />
                      <span>Execution Result</span>
                    </span>
                    {testResponse.execution_time_ms && (
                      <span className="font-mono text-zinc-950 dark:text-zinc-100 font-bold bg-zinc-100 dark:bg-zinc-800 px-2 py-0.5 rounded border border-zinc-300 dark:border-zinc-700">
                        {testResponse.execution_time_ms} ms
                      </span>
                    )}
                  </div>
                  <pre className="text-[10px] text-zinc-900 dark:text-zinc-300 font-mono overflow-x-auto max-h-48 p-2 rounded bg-zinc-50 dark:bg-zinc-900/60 border border-zinc-200 dark:border-zinc-800">
                    {JSON.stringify(testResponse, null, 2)}
                  </pre>
                </div>
              )}
            </div>

            {/* Historical Execution Logs from PostgreSQL */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-bold text-zinc-950 dark:text-zinc-100 text-xs flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-zinc-700 dark:text-zinc-300" />
                  <span>Real-Time Audit Trail (PostgreSQL: mcp_execution_logs)</span>
                </span>
                <span className="text-[10px] text-zinc-500 font-mono font-semibold">Live Session</span>
              </div>

              {executionLogs.length === 0 ? (
                <div className="p-6 rounded-xl bg-zinc-50 dark:bg-zinc-900/40 border border-zinc-200 dark:border-zinc-800 text-center text-zinc-500 text-xs">
                  No MCP tool calls logged yet for this contract. Run a live test above to generate the first trace!
                </div>
              ) : (
                <div className="space-y-2">
                  {executionLogs.map((log) => (
                    <div
                      key={log.id}
                      className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-900/60 border border-zinc-200 dark:border-zinc-800 space-y-1.5 hover:border-zinc-400 dark:hover:border-zinc-600 transition-colors shadow-sm"
                    >
                      <div className="flex items-center justify-between font-mono text-[11px]">
                        <span className="text-zinc-950 dark:text-zinc-100 font-bold">{log.tool_name}</span>
                        <span className="text-zinc-950 dark:text-zinc-100 font-bold bg-zinc-200 dark:bg-zinc-800 px-1.5 py-0.2 rounded border border-zinc-300 dark:border-zinc-700">
                          {log.execution_time_ms} ms
                        </span>
                      </div>
                      <div className="text-[10px] text-zinc-500 font-mono">
                        {new Date(log.timestamp).toLocaleTimeString()}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
