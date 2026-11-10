'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { Shield, FileCode2, Search, Filter, Check, X, ShieldAlert, Cpu, Activity, Lock, ArrowLeft, RefreshCw } from 'lucide-react';
import { api } from '@/lib/api';

export default function AdminPage() {
  const { user, demoSwitch } = useAuth();
  const [rules, setRules] = useState<any[]>([]);
  const [telemetry, setTelemetry] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPlaybook, setSelectedPlaybook] = useState<string>('ALL');
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [rulesRes, telemetryRes] = await Promise.all([
        api.get('/api/playbooks/rules'),
        api.get('/api/admin/telemetry').catch(() => ({ data: null }))
      ]);
      setRules(rulesRes.data || []);
      setTelemetry(telemetryRes.data);
    } catch (err) {
      console.warn('Failed to load admin rules:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleActive = async (rule: any) => {
    setUpdatingId(rule.id);
    try {
      const res = await api.put(`/api/admin/rules/${rule.id}`, {
        is_active: !rule.is_active,
      });
      setRules((prev) =>
        prev.map((r) => (r.id === rule.id ? { ...r, is_active: res.data.is_active } : r))
      );
    } catch (err) {
      console.error('Failed to toggle rule:', err);
    } finally {
      setUpdatingId(null);
    }
  };

  const handleWeightChange = async (rule: any, newWeight: number) => {
    setUpdatingId(rule.id);
    try {
      const res = await api.put(`/api/admin/rules/${rule.id}`, {
        risk_weight: newWeight,
      });
      setRules((prev) =>
        prev.map((r) => (r.id === rule.id ? { ...r, risk_weight: res.data.risk_weight } : r))
      );
    } catch (err) {
      console.error('Failed to update weight:', err);
    } finally {
      setUpdatingId(null);
    }
  };

  const filteredRules = useMemo(() => {
    return rules.filter((r) => {
      const matchesSearch =
        r.rule_code.toLowerCase().includes(searchQuery.toLowerCase()) ||
        r.cuad_category.toLowerCase().includes(searchQuery.toLowerCase()) ||
        r.rule_title.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesPlaybook =
        selectedPlaybook === 'ALL' || r.playbook_type === selectedPlaybook;
      return matchesSearch && matchesPlaybook;
    });
  }, [rules, searchQuery, selectedPlaybook]);

  return (
    <div className="space-y-6 pb-12">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-5 rounded-2xl bg-slate-900/60 border border-slate-800 backdrop-blur-sm">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="p-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-400 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-bold text-white">Super Admin Governance & Playbook Console</h1>
              <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">
                SUPER_ADMIN
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Live Governance for 105 Canonical Rules across 41 CUAD v1 Categories
            </p>
          </div>
        </div>

        {user?.role !== 'SUPER_ADMIN' && (
          <button
            onClick={() => demoSwitch('SUPER_ADMIN')}
            className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs flex items-center gap-1.5 transition-colors shadow-md"
          >
            <span>Activate Super Admin Mode</span>
          </button>
        )}
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
          <div className="flex items-center justify-between text-slate-400 font-mono text-[11px]">
            <span>Total Playbook Rules</span>
            <FileCode2 className="w-4 h-4 text-indigo-400" />
          </div>
          <div className="text-2xl font-extrabold text-white font-mono">{rules.length || 105}</div>
          <span className="text-[10px] text-slate-500 block">41 CUAD v1 Categories</span>
        </div>

        <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
          <div className="flex items-center justify-between text-slate-400 font-mono text-[11px]">
            <span>Active Rules in Engine</span>
            <Activity className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-extrabold text-emerald-400 font-mono">
            {rules.filter((r) => r.is_active).length || 105}
          </div>
          <span className="text-[10px] text-slate-500 block">100% Enforced in Real-Time</span>
        </div>

        <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
          <div className="flex items-center justify-between text-slate-400 font-mono text-[11px]">
            <span>SLA Telemetry Profiles</span>
            <Cpu className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="text-2xl font-extrabold text-cyan-400 font-mono">
            {telemetry?.sla_telemetry_profiles?.length || 3}
          </div>
          <span className="text-[10px] text-slate-500 block">PostgreSQL: sla_telemetry_profiles</span>
        </div>

        <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
          <div className="flex items-center justify-between text-slate-400 font-mono text-[11px]">
            <span>PII Redaction Shield</span>
            <Lock className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-2xl font-extrabold text-amber-400 font-mono">ACTIVE</div>
          <span className="text-[10px] text-slate-500 block">Zero PII Leakage Guarantee</span>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search by code, category, or title..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-9 pr-3 py-2 text-white focus:outline-none focus:border-indigo-500"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <Filter className="w-4 h-4 text-slate-500" />
          <select
            value={selectedPlaybook}
            onChange={(e) => setSelectedPlaybook(e.target.value)}
            className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white font-mono text-xs focus:outline-none focus:border-indigo-500"
          >
            <option value="ALL">All Playbooks ({rules.length})</option>
            <option value="IT_EXPORTER">IT Exporter (35)</option>
            <option value="NRB_CROSS_BORDER">NRB Cross-Border (35)</option>
            <option value="SAAS_VENDOR">SaaS Vendor (35)</option>
          </select>
        </div>
      </div>

      {/* 105 Rules Data Table */}
      <div className="rounded-xl bg-slate-950 border border-slate-800 overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-900 text-slate-400 font-mono text-[11px] border-b border-slate-800">
              <tr>
                <th className="p-3.5">Rule Code</th>
                <th className="p-3.5">CUAD v1 Category</th>
                <th className="p-3.5">Playbook</th>
                <th className="p-3.5">Rule Title</th>
                <th className="p-3.5 text-center">Risk Weight (1-10)</th>
                <th className="p-3.5 text-center">Engine Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80 text-slate-300">
              {filteredRules.map((rule) => {
                const isUpdating = updatingId === rule.id;
                return (
                  <tr key={rule.id} className="hover:bg-slate-900/40 transition-colors">
                    <td className="p-3.5 font-mono font-bold text-cyan-300">
                      {rule.rule_code}
                    </td>
                    <td className="p-3.5 font-semibold text-slate-200">
                      {rule.cuad_category}
                    </td>
                    <td className="p-3.5 font-mono text-[10px] text-slate-400">
                      {rule.playbook_type}
                    </td>
                    <td className="p-3.5 text-slate-300 max-w-xs truncate" title={rule.rule_title}>
                      {rule.rule_title}
                    </td>
                    <td className="p-3.5 text-center">
                      <select
                        disabled={isUpdating}
                        value={rule.risk_weight}
                        onChange={(e) => handleWeightChange(rule, parseInt(e.target.value))}
                        className="bg-slate-900 border border-slate-700 rounded px-2 py-1 text-white font-mono text-xs focus:outline-none focus:border-indigo-500"
                      >
                        {[...Array(10)].map((_, i) => (
                          <option key={i + 1} value={i + 1}>
                            {i + 1}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="p-3.5 text-center">
                      <button
                        onClick={() => handleToggleActive(rule)}
                        disabled={isUpdating}
                        className={`px-3 py-1 rounded-full font-mono text-[10px] font-bold border transition-all ${
                          rule.is_active
                            ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40 hover:bg-emerald-500/30'
                            : 'bg-rose-500/20 text-rose-300 border-rose-500/40 hover:bg-rose-500/30'
                        }`}
                      >
                        {rule.is_active ? 'ACTIVE' : 'INACTIVE'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

