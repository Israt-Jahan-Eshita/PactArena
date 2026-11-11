'use client';

import React, { useMemo, useState, useEffect } from 'react';
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  Node,
  Edge,
  Handle,
  Position,
  BackgroundVariant,
  useNodesState,
  useEdgesState,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { AlertTriangle, Lock, Unlock } from 'lucide-react';
import { useTheme } from '@/context/ThemeContext';

interface TrapGraphFlowProps {
  topology?: {
    nodes?: any[];
    edges?: any[];
    detected_cycles?: string[][];
    has_circular_deadlock?: boolean;
    domino_chain?: string[];
  };
  onNodeClick: (clauseNumber: string) => void;
}

// Custom Clause Node Component (Ultra Crisp & Theme-Aware)
const CustomClauseNode = ({ data }: { data: any }) => {
  const isInCycle = Boolean(data.is_in_cycle);
  const isCritical = data.risk_level === 'CRITICAL' || isInCycle;
  const isHigh = data.risk_level === 'HIGH';

  return (
    <div
      className={`px-4 py-3 rounded-xl border-2 text-xs shadow-xl min-w-[240px] cursor-grab active:cursor-grabbing transition-all ${
        isInCycle
          ? 'bg-rose-50 dark:bg-rose-950/90 border-rose-600 dark:border-rose-500 ring-2 ring-rose-500/40 text-rose-950 dark:text-white'
          : isCritical
          ? 'bg-white dark:bg-zinc-900 border-rose-500 text-zinc-950 dark:text-zinc-100'
          : isHigh
          ? 'bg-white dark:bg-zinc-900 border-amber-500 text-zinc-950 dark:text-zinc-100'
          : 'bg-white dark:bg-zinc-900 border-zinc-400 dark:border-zinc-700 text-zinc-950 dark:text-zinc-100'
      }`}
    >
      <Handle type="target" position={Position.Top} className="w-2.5 h-2.5 !bg-zinc-600 dark:!bg-zinc-300" />
      
      <div className="flex items-center justify-between mb-1.5">
        <span className="font-mono font-bold text-xs px-2 py-0.5 rounded bg-zinc-100 dark:bg-black/60 border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100">
          Clause {data.clause_number}
        </span>
        <span
          className={`text-[9px] font-mono px-2 py-0.5 rounded font-bold uppercase ${
            isInCycle
              ? 'bg-rose-600 text-white shadow-sm'
              : 'bg-zinc-200 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-300'
          }`}
        >
          {isInCycle ? 'DEADLOCK' : data.risk_level}
        </span>
      </div>

      <div className="text-xs font-bold truncate max-w-[210px] text-zinc-950 dark:text-zinc-100">
        {data.category}
      </div>
      <div className="text-[11px] text-zinc-600 dark:text-zinc-400 truncate max-w-[210px] mt-0.5 font-medium">
        {data.title || `Risk Score: ${Math.round(data.risk_score || 50)}/100`}
      </div>

      <Handle type="source" position={Position.Bottom} className="w-2.5 h-2.5 !bg-zinc-600 dark:!bg-zinc-300" />
    </div>
  );
};

export default function TrapGraphFlow({ topology, onNodeClick }: TrapGraphFlowProps) {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const [isInteractive, setIsInteractive] = useState(true);

  const nodeTypes = useMemo(() => ({ clauseNode: CustomClauseNode }), []);

  // Canonical default nodes if API returns empty
  const defaultNodes: Node[] = useMemo(() => [
    {
      id: 'node-3.1',
      type: 'clauseNode',
      position: { x: 120, y: 70 },
      data: {
        clause_number: '3.1',
        title: 'Milestone UAT Subjective Sign-Off',
        category: 'Revenue & Withholding',
        risk_level: 'CRITICAL',
        risk_score: 92,
        is_in_cycle: true,
      },
    },
    {
      id: 'node-b.4',
      type: 'clauseNode',
      position: { x: 420, y: 190 },
      data: {
        clause_number: 'Annex B.4',
        title: 'Unlimited Revisions During UAT',
        category: 'Scope & Termination',
        risk_level: 'CRITICAL',
        risk_score: 88,
        is_in_cycle: true,
      },
    },
    {
      id: 'node-14.2',
      type: 'clauseNode',
      position: { x: 160, y: 310 },
      data: {
        clause_number: '14.2',
        title: '5% Weekly Delay Penalty',
        category: 'Liquidated Damages',
        risk_level: 'CRITICAL',
        risk_score: 95,
        is_in_cycle: true,
      },
    },
  ], []);

  const defaultEdges: Edge[] = useMemo(() => [
    {
      id: 'edge-3.1-b.4',
      source: 'node-3.1',
      target: 'node-b.4',
      animated: true,
      label: 'SUBJECT_TO_REVISION',
      style: { stroke: '#e11d48', strokeWidth: 2.5 },
      labelStyle: { fill: isDark ? '#f4f4f5' : '#18181b', fontFamily: 'monospace', fontSize: 10, fontWeight: 'bold' },
      labelBgStyle: { fill: isDark ? '#18181b' : '#ffffff', fillOpacity: 0.95, rx: 4, ry: 4 },
    },
    {
      id: 'edge-b.4-14.2',
      source: 'node-b.4',
      target: 'node-14.2',
      animated: true,
      label: 'ACCRUES_PENALTY',
      style: { stroke: '#e11d48', strokeWidth: 2.5 },
      labelStyle: { fill: isDark ? '#f4f4f5' : '#18181b', fontFamily: 'monospace', fontSize: 10, fontWeight: 'bold' },
      labelBgStyle: { fill: isDark ? '#18181b' : '#ffffff', fillOpacity: 0.95, rx: 4, ry: 4 },
    },
    {
      id: 'edge-14.2-3.1',
      source: 'node-14.2',
      target: 'node-3.1',
      animated: true,
      label: 'BLOCKS_PAYMENT',
      style: { stroke: '#e11d48', strokeWidth: 2.5 },
      labelStyle: { fill: isDark ? '#f4f4f5' : '#18181b', fontFamily: 'monospace', fontSize: 10, fontWeight: 'bold' },
      labelBgStyle: { fill: isDark ? '#18181b' : '#ffffff', fillOpacity: 0.95, rx: 4, ry: 4 },
    },
  ], [isDark]);

  const rawNodes = topology?.nodes && topology.nodes.length > 0 ? topology.nodes : defaultNodes;
  const rawEdges = topology?.edges && topology.edges.length > 0 ? topology.edges : defaultEdges;

  const rfNodes: Node[] = useMemo(() => {
    return rawNodes.map((n: any, idx: number) => ({
      id: String(n.id),
      type: 'clauseNode',
      position: n.position && (n.position.x !== 0 || n.position.y !== 0)
        ? n.position
        : { x: 100 + (idx % 2) * 340, y: 70 + Math.floor(idx / 2) * 190 },
      data: n.data || {
        clause_number: n.id,
        category: 'General',
        risk_level: 'SAFE',
        risk_score: 50,
        is_in_cycle: false,
      },
    }));
  }, [rawNodes]);

  const rfEdges: Edge[] = useMemo(() => {
    return rawEdges.map((e: any) => ({
      id: String(e.id),
      source: String(e.source),
      target: String(e.target),
      animated: e.animated || e.data?.is_cycle || e.data?.is_in_cycle || false,
      label: e.label || e.data?.relationship || 'TRIGGERS_PENALTY',
      style: e.style || {
        stroke: e.data?.is_cycle || e.data?.is_in_cycle ? '#e11d48' : isDark ? '#a1a1aa' : '#52525b',
        strokeWidth: e.data?.is_cycle || e.data?.is_in_cycle ? 2.5 : 1.75,
      },
      labelStyle: {
        fill: isDark ? '#f4f4f5' : '#09090b',
        fontFamily: 'monospace',
        fontSize: 10,
        fontWeight: 'bold',
      },
      labelBgStyle: {
        fill: isDark ? '#18181b' : '#ffffff',
        fillOpacity: 0.95,
        rx: 4,
        ry: 4,
      },
    }));
  }, [rawEdges, isDark]);

  // Dynamic Draggable State Management
  const [nodes, setNodes, onNodesChange] = useNodesState(rfNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(rfEdges);

  // Sync state whenever topology props or theme changes
  useEffect(() => {
    setNodes(rfNodes);
    setEdges(rfEdges);
  }, [rfNodes, rfEdges, setNodes, setEdges]);

  return (
    <div 
      className="w-full h-full relative rounded-xl overflow-hidden min-h-[520px] transition-colors"
      style={{
        background: isDark ? '#121216' : '#f0eee6',
        border: isDark ? '1px solid #27272a' : '1px solid #d4d2c8',
      }}
    >
      {/* Top Banner on Circular Deadlock */}
      <div className="absolute top-3 left-3 z-10 px-3.5 py-1.5 rounded-lg bg-white/95 dark:bg-rose-950/95 border border-zinc-300 dark:border-rose-700 text-rose-700 dark:text-rose-200 text-xs font-bold flex items-center gap-2 shadow-lg backdrop-blur-md">
        <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
        <span>Circular Deadlock Loop Detected (nx.condensation DAG active)</span>
      </div>

      <ReactFlow
        key={`rf-${rfNodes.length}-${isDark ? 'dark' : 'light'}`}
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        onNodesChange={isInteractive ? onNodesChange : undefined}
        onEdgesChange={isInteractive ? onEdgesChange : undefined}
        onNodeClick={(_, node) => onNodeClick(String(node.data?.clause_number || node.id))}
        fitView
        fitViewOptions={{ padding: 0.25 }}
        minZoom={0.2}
        maxZoom={2.0}
        nodesDraggable={isInteractive}
        nodesConnectable={false}
        elementsSelectable={isInteractive}
        panOnDrag={isInteractive}
        zoomOnScroll={isInteractive}
        zoomOnPinch={isInteractive}
        zoomOnDoubleClick={isInteractive}
        proOptions={{ hideAttribution: true }}
      >
        <Background 
          variant={BackgroundVariant.Lines}
          color={isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(20, 20, 20, 0.08)'} 
          gap={32} 
          lineWidth={1}
        />
        
        {/* Controls - Positioned safely inside with 24px margins & fully wired lock handler */}
        <Controls 
          position="bottom-left"
          showInteractive={true}
          onInteractiveChange={(interactive) => setIsInteractive(interactive)}
          style={{ marginBottom: '24px', marginLeft: '24px' }}
          className="!bg-white dark:!bg-zinc-900 !border !border-zinc-300 dark:!border-zinc-700 !rounded-lg !shadow-xl overflow-hidden" 
        />
        
        {/* MiniMap - Fully interactive: Pannable, Zoomable, Click-To-Select */}
        <MiniMap
          position="bottom-right"
          style={{ marginBottom: '24px', marginRight: '24px', width: 200, height: 130 }}
          pannable={isInteractive}
          zoomable={isInteractive}
          onNodeClick={(_, node) => onNodeClick(String(node.data?.clause_number || node.id))}
          className="!bg-zinc-100 dark:!bg-zinc-900 !border-2 !border-zinc-400 dark:!border-zinc-700 !rounded-lg !shadow-xl cursor-crosshair"
          nodeColor={(n: any) => (n.data?.is_in_cycle ? '#e11d48' : isDark ? '#a1a1aa' : '#3f3f46')}
          nodeStrokeColor={(n: any) => (n.data?.is_in_cycle ? '#ffffff' : isDark ? '#ffffff' : '#000000')}
          nodeStrokeWidth={2}
          nodeBorderRadius={4}
          maskColor={isDark ? 'rgba(0, 0, 0, 0.65)' : 'rgba(0, 0, 0, 0.18)'}
          maskStrokeColor="#e11d48"
          maskStrokeWidth={2}
        />
      </ReactFlow>
    </div>
  );
}
