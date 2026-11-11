'use client';

import React, { useState, useEffect, useRef } from 'react';
import { 
  Volume2, 
  VolumeX, 
  Play, 
  Pause, 
  RotateCcw, 
  ShieldAlert, 
  FolderLock, 
  Check, 
  UserCheck, 
  Scale
} from 'lucide-react';
import { useVault } from '@/context/VaultContext';

interface AgentTurn {
  id: string;
  agentName: 'Opposing Counsel' | 'User Defender' | 'Arbiter & Optimizer';
  agentRole: 'OPPOSING' | 'DEFENDER' | 'ARBITER';
  citation: string;
  isRedFlag: boolean;
  text: string;
  audioSettings: { pitch: number; rate: number };
}

interface LiveAgentVoiceChatProps {
  contractId: string;
  clauseNumber?: string;
  clauseCategory?: string;
  agentDebateJson?: string;
}

export default function LiveAgentVoiceChat({
  contractId,
  clauseNumber = '3.1',
  clauseCategory = 'Limitation of Liability & UAT',
  agentDebateJson,
}: LiveAgentVoiceChatProps) {
  const { saveFinding } = useVault();

  // Voice toggle state
  const [isVoiceEnabled, setIsVoiceEnabled] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTurnIdx, setCurrentTurnIdx] = useState(0);
  const [streamedText, setStreamedText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [savedTurns, setSavedTurns] = useState<Record<string, boolean>>({});

  const transcriptEndRef = useRef<HTMLDivElement>(null);

  // Parse debate from JSON or use rich default debate turns
  const debateTurns: AgentTurn[] = React.useMemo(() => {
    if (agentDebateJson) {
      try {
        const parsed = JSON.parse(agentDebateJson);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed.map((item, i) => ({
            id: `turn-${i}`,
            agentName: item.agent === 'Opposing Counsel' ? 'Opposing Counsel' : item.agent === 'User Defender' ? 'User Defender' : 'Arbiter & Optimizer',
            agentRole: item.agent === 'Opposing Counsel' ? 'OPPOSING' : item.agent === 'User Defender' ? 'DEFENDER' : 'ARBITER',
            citation: item.citation || `[CUAD-${clauseNumber}]`,
            isRedFlag: item.agent === 'Opposing Counsel' || item.is_trap || false,
            text: item.message || item.text,
            audioSettings: item.agent === 'Opposing Counsel' 
              ? { pitch: 0.8, rate: 0.95 } 
              : item.agent === 'User Defender' 
              ? { pitch: 1.15, rate: 1.05 } 
              : { pitch: 1.0, rate: 1.0 },
          }));
        }
      } catch {}
    }

    // Default high-craft debate turns
    return [
      {
        id: 'turn-1',
        agentName: 'Opposing Counsel',
        agentRole: 'OPPOSING',
        citation: '[CUAD-TERM · Trap Detected]',
        isRedFlag: true,
        text: `Under Clause ${clauseNumber}, acceptance is tied exclusively to the Client's subjective discretion without a deemed acceptance window. Furthermore, Annex B.4 allows unlimited revision loops while Clause 14.2 assesses a 5% weekly delay liquidated damages penalty. The vendor is structurally exposed to infinite withholding without legal recourse.`,
        audioSettings: { pitch: 0.8, rate: 0.95 },
      },
      {
        id: 'turn-2',
        agentName: 'User Defender',
        agentRole: 'DEFENDER',
        citation: '[CUAD-LIAB · Statutory Shield]',
        isRedFlag: false,
        text: `Uncapped consequential damages combined with subjective sign-off violates bilateral commercial fairness. We must insert a strict 10-business-day deemed acceptance period and cap total delay liability at 1.0x total contract value. If minor bugs do not prevent production usage, payment cannot be withheld.`,
        audioSettings: { pitch: 1.15, rate: 1.05 },
      },
      {
        id: 'turn-3',
        agentName: 'Arbiter & Optimizer',
        agentRole: 'ARBITER',
        citation: '[Pareto Nash Equilibrium · Recommended]',
        isRedFlag: false,
        text: `Recommending Option B (Balanced Win-Win): Insert a 10-day deemed acceptance clause with formal dispute mediation and a 30-day cure period. Counterparty historical signing likelihood is 92.4%, successfully breaking the circular trap while maintaining enterprise client trust.`,
        audioSettings: { pitch: 1.0, rate: 1.0 },
      },
    ];
  }, [agentDebateJson, clauseNumber]);

  const speakCurrentTurn = (text: string, settings: { pitch: number; rate: number }) => {
    if (!isVoiceEnabled || typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return;
    }

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.pitch = settings.pitch;
    utterance.rate = settings.rate;

    const voices = window.speechSynthesis.getVoices();
    if (voices.length > 0) {
      if (settings.pitch < 0.9) {
        utterance.voice = voices.find((v) => v.name.includes('David') || v.name.includes('Male')) || voices[0];
      } else if (settings.pitch > 1.1) {
        utterance.voice = voices.find((v) => v.name.includes('Zira') || v.name.includes('Female')) || voices[0];
      }
    }

    utterance.onend = () => {
      if (currentTurnIdx < debateTurns.length - 1) {
        setCurrentTurnIdx((prev) => prev + 1);
      } else {
        setIsPlaying(false);
      }
    };

    window.speechSynthesis.speak(utterance);
  };

  useEffect(() => {
    const active = debateTurns[currentTurnIdx];
    if (!active) return;

    let wordIdx = 0;
    const words = active.text.split(' ');
    setStreamedText('');
    setIsTyping(true);

    if (isVoiceEnabled && isPlaying) {
      speakCurrentTurn(active.text, active.audioSettings);
    }

    const timer = setInterval(() => {
      if (wordIdx < words.length) {
        setStreamedText((prev) => (prev ? prev + ' ' + words[wordIdx] : words[wordIdx]));
        wordIdx++;
      } else {
        setIsTyping(false);
        clearInterval(timer);
        if (!isVoiceEnabled && isPlaying && currentTurnIdx < debateTurns.length - 1) {
          setTimeout(() => {
            setCurrentTurnIdx((prev) => prev + 1);
          }, 1800);
        } else if (!isVoiceEnabled && currentTurnIdx === debateTurns.length - 1) {
          setIsPlaying(false);
        }
      }
    }, 45);

    return () => clearInterval(timer);
  }, [currentTurnIdx, isPlaying, debateTurns]);

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const handleSaveToVault = (turn: AgentTurn) => {
    saveFinding({
      contractId,
      type: 'trap',
      title: `${turn.agentName} Red-Flag: Clause ${clauseNumber}`,
      category: clauseCategory,
      severity: 'CRITICAL',
      content: turn.text,
      recommendation: 'Incorporate Arbiter Pareto Balanced Redline with 10-day deemed acceptance.',
    });
    setSavedTurns((prev) => ({ ...prev, [turn.id]: true }));
  };

  return (
    <div className="glass-panel rounded-xl p-5 bracket-card border border-zinc-200 dark:border-zinc-700/60 shadow-xl flex flex-col h-full justify-between font-sans">
      {/* Top Header & Voice Controls */}
      <div>
        <div className="flex items-center justify-between pb-3.5 mb-4 border-b border-zinc-200 dark:border-zinc-800 flex-wrap gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse" />
            <div>
              <span className="text-[10px] font-mono tracking-wider text-zinc-500 uppercase block font-semibold">
                3-AGENT ADVERSARIAL ARENA
              </span>
              <h3 className="text-sm font-bold text-zinc-950 dark:text-zinc-100 flex items-center gap-2">
                Clause {clauseNumber} Interrogation
                <span className="text-[10px] px-2 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-300 font-mono border border-zinc-300 dark:border-zinc-700">
                  {clauseCategory}
                </span>
              </h3>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Play/Pause Debate */}
            <button
              onClick={() => {
                if (isPlaying) {
                  setIsPlaying(false);
                  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
                    window.speechSynthesis.cancel();
                  }
                } else {
                  setIsPlaying(true);
                }
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-black hover:bg-zinc-800 dark:bg-white dark:hover:bg-zinc-200 text-white dark:text-black font-bold text-xs transition-all shadow-sm"
            >
              {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>{isPlaying ? 'PAUSE' : 'DEBATE'}</span>
            </button>

            {/* Live Agent Voice Toggle - CRISP ACTIVE ADMIN THEME */}
            <button
              onClick={() => {
                const next = !isVoiceEnabled;
                setIsVoiceEnabled(next);
                if (!next && typeof window !== 'undefined' && 'speechSynthesis' in window) {
                  window.speechSynthesis.cancel();
                }
              }}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-bold transition-all shadow-sm ${
                isVoiceEnabled
                  ? 'bg-black text-white border-black dark:bg-white dark:text-black dark:border-white shadow-md'
                  : 'bg-white hover:bg-zinc-100 text-zinc-900 border-zinc-300 dark:bg-zinc-800 dark:hover:bg-zinc-700 dark:text-zinc-200 dark:border-zinc-700'
              }`}
              title="Toggle Live Web Speech Audio"
            >
              {isVoiceEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
              <span>VOICE: {isVoiceEnabled ? 'ON' : 'OFF'}</span>
            </button>

            {/* Restart Debate */}
            <button
              onClick={() => {
                if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
                  window.speechSynthesis.cancel();
                }
                setCurrentTurnIdx(0);
                setIsPlaying(true);
              }}
              className="p-1.5 rounded-lg bg-white hover:bg-zinc-100 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-900 dark:text-zinc-200 transition-colors border border-zinc-300 dark:border-zinc-700 shadow-sm"
              title="Restart Debate"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Live Transcript Stream - CRISP HIGH-CONTRAST CARDS */}
        <div className="space-y-3.5 max-h-[58vh] overflow-y-auto pr-1">
          {debateTurns.map((turn, idx) => {
            const isTurnActive = idx === currentTurnIdx;
            const isTurnRendered = idx <= currentTurnIdx;
            if (!isTurnRendered) return null;

            const textToDisplay = isTurnActive ? streamedText : turn.text;
            const isOpposing = turn.agentRole === 'OPPOSING';
            const isDefender = turn.agentRole === 'DEFENDER';
            const isArbiter = turn.agentRole === 'ARBITER';

            return (
              <div
                key={turn.id}
                className={`p-4 rounded-xl transition-all ${
                  isTurnActive
                    ? isArbiter
                      ? 'border-2 border-black dark:border-white bg-zinc-50 dark:bg-zinc-900 shadow-md'
                      : 'border-2 border-zinc-900 dark:border-zinc-300 bg-white dark:bg-zinc-900 shadow-md'
                    : 'border border-zinc-200 dark:border-zinc-800 bg-white/80 dark:bg-zinc-900/40 opacity-85'
                }`}
              >
                {/* Agent Header & Equalizer */}
                <div className="flex items-center justify-between pb-2 mb-2 border-b border-zinc-200 dark:border-zinc-800">
                  <div className="flex items-center gap-2">
                    {isOpposing && <ShieldAlert className="w-4 h-4 text-rose-600 dark:text-rose-400" />}
                    {isDefender && <UserCheck className="w-4 h-4 text-zinc-900 dark:text-zinc-100" />}
                    {isArbiter && <Scale className="w-4 h-4 text-zinc-950 dark:text-zinc-100" />}

                    <span className="text-xs font-bold text-zinc-950 dark:text-zinc-100">{turn.agentName}</span>
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-300 font-medium border border-zinc-200 dark:border-zinc-700">
                      {turn.citation}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    {/* 8-Bar Audio Equalizer Animation */}
                    {isTurnActive && isPlaying && (
                      <div className="flex items-end gap-0.5 h-3 px-1.5 py-0.5 bg-black/10 dark:bg-white/10 rounded border border-zinc-300 dark:border-zinc-700">
                        {Array.from({ length: 8 }).map((_, b) => (
                          <div
                            key={b}
                            className={`w-0.5 rounded-full ${
                              isOpposing ? 'bg-rose-500' : 'bg-black dark:bg-white'
                            }`}
                            style={{
                              height: `${Math.max(25, (Math.sin(b + Date.now() * 0.01) + 1) * 50)}%`,
                              animation: `pulse 0.4s infinite alternate ${b * 0.08}s`,
                            }}
                          />
                        ))}
                      </div>
                    )}

                    {/* Save to Document Vault Action */}
                    <button
                      onClick={() => handleSaveToVault(turn)}
                      disabled={savedTurns[turn.id]}
                      className={`flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded transition-colors shadow-sm ${
                        savedTurns[turn.id]
                          ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-black border border-zinc-900 dark:border-zinc-100'
                          : turn.isRedFlag
                          ? 'bg-rose-50 hover:bg-rose-100 text-rose-800 dark:bg-rose-950/80 dark:text-rose-200 border border-rose-300 dark:border-rose-700'
                          : 'bg-zinc-100 hover:bg-zinc-200 text-zinc-900 dark:bg-zinc-800 dark:hover:bg-zinc-700 dark:text-zinc-200 border border-zinc-300 dark:border-zinc-700'
                      }`}
                    >
                      {savedTurns[turn.id] ? (
                        <>
                          <Check className="w-3 h-3 text-white dark:text-black" />
                          <span>SAVED</span>
                        </>
                      ) : (
                        <>
                          <FolderLock className="w-3 h-3 text-rose-500" />
                          <span>SAVE FINDING</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Streamed Body Text */}
                <p className="text-xs text-zinc-850 dark:text-zinc-200 leading-relaxed font-sans font-medium">
                  {textToDisplay}
                  {isTurnActive && isTyping && (
                    <span className="inline-block w-1.5 h-3 bg-zinc-950 dark:bg-zinc-100 ml-1 animate-pulse" />
                  )}
                </p>
              </div>
            );
          })}
          <div ref={transcriptEndRef} />
        </div>
      </div>

      {/* Footer Status Bar */}
      <div className="pt-3 border-t border-zinc-200 dark:border-zinc-800 flex items-center justify-between text-[10px] font-mono text-zinc-500 mt-4">
        <span>STATUS: {isPlaying ? 'ADVERSARIAL STREAMING' : 'IDLE / READY'}</span>
        <span>AGENT DEBATE ENGINE ACTIVE</span>
      </div>
    </div>
  );
}
