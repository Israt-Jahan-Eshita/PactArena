'use client';

import React, { useMemo } from 'react';
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  Node,
  Edge,
  Handle,
  Position,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { AlertTriangle, GitFork, RefreshCw, Zap } from 'lucide-react';

interface TrapGraphFlowProps {
  topology: {
    nodes: any[];
    edges: any[];
    detected_cycles: string[][];
    has_circular_deadlock: boolean;
    domino_chain: string[];
  };
  onNodeClick: (clauseNumber: string) => void;
}

// Custom Clause Node Component
const CustomClauseNode = ({ data }: { data: any }) => {
  const isCritical = data.risk_level === 'CRITICAL';
  const isHigh = data.risk_level === 'HIGH';

  return (
    <div
      className={`px-3.5 py-2.5 rounded-xl border text-xs shadow-xl min-w-[200px] cursor-pointer transition-all ${
        data.is_in_cycle
          ? 'bg-rose-950/80 border-rose-500 shadow-rose-500/20 ring-2 ring-rose-500/50'
          : isCritical
          ? 'bg-rose-950/40 border-rose-600/80'
          : isHigh
          ? 'bg-amber-950/40 border-amber-600/80'
          : 'bg-slate-900/90 border-slate-700'
      }`}
    >
      <Handle type="target" position={Position.Top} className="w-2 h-2 bg-indigo-400" />
      
      <div className="flex items-center justify-between mb-1">
        <span className="font-mono font-bold text-white text-[11px] px-1.5 py-0.5 rounded bg-slate-950 border border-slate-800">
          Clause {data.clause_number}
        </span>
        <span
          className={`text-[9px] font-mono px-1.5 py-0.2 rounded font-bold uppercase ${
            data.is_in_cycle ? 'bg-rose-500 text-white' : 'text-slate-400'
          }`}
        >
          {data.is_in_cycle ? 'DEADLOCK' : data.risk_level}
        </span>
      </div>

      <div className="text-[10px] text-cyan-300 font-semibold truncate max-w-[180px]">
        {data.category}
      </div>
      <div className="text-[10px] text-slate-400 truncate max-w-[180px]">
        {data.title || `Risk: ${Math.round(data.risk_score)}`}
      </div>

      <Handle type="source" position={Position.Bottom} className="w-2 h-2 bg-indigo-400" />
    </div>
  );
};

export default function TrapGraphFlow({ topology, onNodeClick }: TrapGraphFlowProps) {
  const nodeTypes = useMemo(() => ({ clauseNode: CustomClauseNode }), []);

  const rfNodes: Node[] = useMemo(() => {
    return (topology?.nodes || []).map((n, idx) => ({
      id: String(n.id),
      type: 'clauseNode',
      position: n.position || { x: 100 + (idx % 3) * 250, y: 80 + Math.floor(idx / 3) * 160 },
      data: n.data || {
        clause_number: n.id,
        category: 'General',
        risk_level: 'SAFE',
        risk_score: 50,
        is_in_cycle: false,
      },
    }));
  }, [topology?.nodes]);

  const rfEdges: Edge[] = useMemo(() => {
    return (topology?.edges || []).map((e) => ({
      id: String(e.id),
      source: String(e.source),
      target: String(e.target),
      animated: e.animated || e.data?.is_cycle || false,
      label: e.label || e.data?.relationship || 'DEPENDS_ON',
      style: e.style || {
        stroke: e.data?.is_cycle ? '#ef4444' : '#6366f1',
        strokeWidth: e.data?.is_cycle ? 3 : 1.5,
      },
      labelStyle: { fill: '#cbd5e1', fontSize: 10, fontFamily: 'monospace' },
      labelBgStyle: { fill: '#0f172a', fillOpacity: 0.8 },
      labelBgPadding: [4, 2] as [number, number],
      labelBgBorderRadius: 4,
    }));
  }, [topology?.edges]);

  return (
    <div className="flex flex-col h-full bg-slate-950 rounded-2xl overflow-hidden border border-slate-800">
      {/* Alert Header if Circular Trap Exists */}
      <div className="p-3 bg-slate-900 border-b border-slate-800 flex items-center justify-between text-xs">
        <div className="flex items-center gap-2">
          <GitFork className="w-4 h-4 text-indigo-400" />
          <span className="font-bold text-white">NetworkX Symbolic Dependency Graph</span>
        </div>

        {topology?.has_circular_deadlock ? (
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-rose-950/80 border border-rose-500/40 text-rose-300 font-mono text-[11px] font-bold animate-pulse">
            <AlertTriangle className="w-3.5 h-3.5 text-rose-400" />
            <span>Circular Deadlock Detected (Tarjan SCC)</span>
          </div>
        ) : (
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-950/60 border border-emerald-500/30 text-emerald-400 font-mono text-[11px]">
            <Zap className="w-3.5 h-3.5" />
            <span>Condensed DAG Verified (Safe)</span>
          </div>
        )}
      </div>

      {/* React Flow Canvas */}
      <div className="flex-1 w-full h-full min-h-[450px]">
        <ReactFlow
          nodes={rfNodes}
          edges={rfEdges}
          nodeTypes={nodeTypes}
          onNodeClick={(_, node) => onNodeClick(String(node.data?.clause_number || node.id))}
          fitView
          fitViewOptions={{ padding: 0.2 }}
        >
          <Background color="#1e293b" gap={16} />
          <Controls className="bg-slate-900 border-slate-800 text-white fill-white" />
          <MiniMap
            nodeColor={(n: any) => (n.data?.is_in_cycle ? '#ef4444' : '#6366f1')}
            maskColor="#090d16cc"
            className="bg-slate-950 border-slate-800 rounded-lg"
          />
        </ReactFlow>
      </div>

      {/* Footer Info Bar */}
      <div className="p-2.5 bg-slate-900/80 border-t border-slate-800 flex items-center justify-between text-[11px] text-slate-400 font-mono">
        <span>Click any node to jump to the clause in the left pane</span>
        {topology?.domino_chain && topology.domino_chain.length > 0 && (
          <span className="text-cyan-400">
            Longest Risk Chain: {topology.domino_chain.join(' ➔ ')}
          </span>
        )}
      </div>
    </div>
  );
}
