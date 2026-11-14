'use client';

import React, { useState, useEffect, useRef } from 'react';
import { 
  Volume2, 
  VolumeX, 
  Play, 
  Pause, 
  RotateCcw, 
  ShieldAlert, 
  Check, 
  UserCheck, 
  Scale, 
  Loader2,
  Bookmark
} from 'lucide-react';
import { api } from '@/lib/api';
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
  clauseId?: string;
  clauseNumber?: string;
  clauseCategory?: string;
  clauseText?: string;
  riskLevel?: string;
  agentDebate?: any;
  agentDebateJson?: any;
  isSaved?: boolean;
  onDebateGenerated?: (newDebate: any, newOptions: any) => void;
  onSaveDebate?: () => void;
  isSaving?: boolean;
  isAutoGenerating?: boolean;
  currentLanguage?: string;
  onLanguageChange?: (lang: string) => void;
  onRunLiveGroqDebate?: () => void;
  sourceDoc?: string;
}

const SUPPORTED_LANGUAGES = [
  { code: 'en', label: 'EN', name: 'English', langCode: 'en-US' },
  { code: 'bn', label: 'বাংলা', name: 'Bengali', langCode: 'bn-BD' },
  { code: 'es', label: 'ES', name: 'Español', langCode: 'es-ES' },
  { code: 'fr', label: 'FR', name: 'Français', langCode: 'fr-FR' },
  { code: 'de', label: 'DE', name: 'Deutsch', langCode: 'de-DE' },
];

export default function LiveAgentVoiceChat({
  contractId,
  clauseId,
  clauseNumber = '3.1',
  clauseCategory = 'Limitation of Liability & UAT',
  clauseText = '',
  riskLevel = 'HIGH',
  agentDebate,
  agentDebateJson,
  isSaved = false,
  onDebateGenerated,
  onSaveDebate,
  isSaving = false,
  isAutoGenerating = false,
  currentLanguage = 'en',
  onLanguageChange,
  onRunLiveGroqDebate,
  sourceDoc,
}: LiveAgentVoiceChatProps) {
  const { saveFinding } = useVault();

  const [selectedLang, setSelectedLang] = useState<string>(currentLanguage);
  const [isSwitchingLang, setIsSwitchingLang] = useState(false);

  // Voice toggle state
  const [isVoiceEnabled, setIsVoiceEnabled] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTurnIdx, setCurrentTurnIdx] = useState(0);
  const [streamedText, setStreamedText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [savedTurns, setSavedTurns] = useState<Record<string, boolean>>({});

  const isBusy = isAutoGenerating || isSwitchingLang;

  // Immediately cancel speech on clauseId change
  useEffect(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setCurrentTurnIdx(0);
    if (isVoiceEnabled) {
      setIsPlaying(true);
    } else {
      setIsPlaying(false);
    }
  }, [clauseId]);

  // Sync external language if parent changes
  useEffect(() => {
    if (currentLanguage && currentLanguage !== selectedLang) {
      setSelectedLang(currentLanguage);
    }
  }, [currentLanguage]);

  // Parse debate from JSON object, string, or array from Groq backend
  const debateTurns: AgentTurn[] = React.useMemo(() => {
    const rawData = agentDebate || agentDebateJson;
    if (rawData) {
      try {
        const parsed = typeof rawData === 'string' ? JSON.parse(rawData) : rawData;
        if (parsed) {
          if (parsed.opposing_counsel || parsed.user_defender || parsed.arbiter_summary) {
            return [
              {
                id: 'turn-1',
                agentName: 'Opposing Counsel',
                agentRole: 'OPPOSING',
                citation: `[CUAD-${clauseNumber || 'TRAP'} · Counterparty Position]`,
                isRedFlag: true,
                text: parsed.opposing_counsel || 'The counterparty demands unilateral discretion and leverage.',
                audioSettings: { pitch: 0.8, rate: 0.95 },
              },
              {
                id: 'turn-2',
                agentName: 'User Defender',
                agentRole: 'DEFENDER',
                citation: `[CUAD-${clauseNumber || 'SHIELD'} · Legal Defense]`,
                isRedFlag: false,
                text: parsed.user_defender || 'This clause creates an unhedged operational risk exposure without reciprocity.',
                audioSettings: { pitch: 1.15, rate: 1.05 },
              },
              {
                id: 'turn-3',
                agentName: 'Arbiter & Optimizer',
                agentRole: 'ARBITER',
                citation: '[Pareto Nash Equilibrium · Recommended]',
                isRedFlag: false,
                text: parsed.arbiter_summary || 'Recommend transitioning to a bilateral commercially balanced standard.',
                audioSettings: { pitch: 1.0, rate: 1.0 },
              },
            ];
          }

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
        }
      } catch (e) {
        console.warn('Failed to parse agent debate:', e);
      }
    }

    return [
      {
        id: 'turn-1',
        agentName: 'Opposing Counsel',
        agentRole: 'OPPOSING',
        citation: '[CUAD-TERM · Trap Detected]',
        isRedFlag: true,
        text: `• Under Clause ${clauseNumber}, acceptance is tied exclusively to the Client's subjective discretion without deemed acceptance.\n• Annex B.4 allows unlimited revision loops while delay penalties assess 5% weekly liquidated damages.\n• The vendor is structurally exposed to infinite withholding without legal recourse.`,
        audioSettings: { pitch: 0.8, rate: 0.95 },
      },
      {
        id: 'turn-2',
        agentName: 'User Defender',
        agentRole: 'DEFENDER',
        citation: '[CUAD-LIAB · Statutory Shield]',
        isRedFlag: false,
        text: `• Uncapped consequential damages combined with subjective sign-off violates bilateral commercial fairness.\n• Insert a strict 10-business-day deemed acceptance period and cap delay liability at 1.0x contract value.\n• Payment cannot be withheld if non-blocking bugs do not impede production usage.`,
        audioSettings: { pitch: 1.15, rate: 1.05 },
      },
      {
        id: 'turn-3',
        agentName: 'Arbiter & Optimizer',
        agentRole: 'ARBITER',
        citation: '[Pareto Nash Equilibrium · Recommended]',
        isRedFlag: false,
        text: `• Recommending Option B (Balanced Win-Win): 10-day deemed acceptance with 30-day cure period.\n• Historical counterparty signing likelihood is 92.4%, breaking circular traps.\n• Maintains enterprise client trust while protecting baseline economics.`,
        audioSettings: { pitch: 1.0, rate: 1.0 },
      },
    ];
  }, [agentDebate, agentDebateJson, clauseNumber]);

  // Handle switching language
  const handleLangSelect = async (langCode: string) => {
    if (langCode === selectedLang || isBusy) return;
    setSelectedLang(langCode);
    onLanguageChange?.(langCode);
    setIsSwitchingLang(true);

    try {
      let res;
      try {
        res = await api.post('/api/groq/debate', {
          clauseNumber,
          clauseText: clauseText || '',
          category: clauseCategory,
          riskLevel: riskLevel || 'HIGH',
          language: langCode,
        });
      } catch {
        res = await fetch('/api/groq/debate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            clauseNumber,
            clauseText: clauseText || '',
            category: clauseCategory,
            riskLevel: riskLevel || 'HIGH',
            language: langCode,
          }),
        }).then(r => r.json());
      }

      if (res?.data?.debate || res?.debate) {
        const debate = res.data?.debate || res.debate;
        const options = res.data?.options || res.options;
        onDebateGenerated?.(debate, options);
        setCurrentTurnIdx(0);
      }
    } catch (err) {
      console.warn('Failed to translate debate:', err);
    } finally {
      setIsSwitchingLang(false);
    }
  };

  // Multilingual Speech Synthesis
  const speakCurrentTurn = (text: string, settings: { pitch: number; rate: number }) => {
    if (!isVoiceEnabled || typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return;
    }

    window.speechSynthesis.cancel();
    // Strip bullet chars for voice synthesis
    const cleanSpeech = text.replace(/^[•*-]\s*/gm, '').replace(/\n+/g, '. ');
    const utterance = new SpeechSynthesisUtterance(cleanSpeech);
    utterance.pitch = settings.pitch;
    utterance.rate = settings.rate;

    const matchedLang = SUPPORTED_LANGUAGES.find(l => l.code === selectedLang);
    utterance.lang = matchedLang ? matchedLang.langCode : 'en-US';

    const voices = window.speechSynthesis.getVoices();
    if (voices.length > 0) {
      const langVoices = voices.filter(v => 
        v.lang.toLowerCase().startsWith(selectedLang) || 
        v.lang.toLowerCase().replace('_', '-').startsWith(selectedLang)
      );
      const voicePool = langVoices.length > 0 ? langVoices : voices;

      if (settings.pitch < 0.9) {
        utterance.voice = voicePool.find((v) => v.name.includes('David') || v.name.includes('Male')) || voicePool[0];
      } else if (settings.pitch > 1.1) {
        utterance.voice = voicePool.find((v) => v.name.includes('Zira') || v.name.includes('Female')) || voicePool[0];
      } else {
        utterance.voice = voicePool[0];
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
    }, 35);

    return () => clearInterval(timer);
  }, [currentTurnIdx, isPlaying, debateTurns, isVoiceEnabled]);

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  // Save finding to Vault AND commit to PostgreSQL Database
  const handleSaveToVaultAndDb = (turn: AgentTurn) => {
    saveFinding({
      contractId,
      type: 'trap',
      title: `${turn.agentName} Red-Flag: Clause ${clauseNumber}`,
      category: clauseCategory,
      severity: 'CRITICAL',
      content: turn.text,
      recommendation: 'Incorporate Arbiter Pareto Balanced Redline with 10-day deemed acceptance.',
    });

    // Also commit to PostgreSQL Database immediately
    onSaveDebate?.();
    setSavedTurns((prev) => ({ ...prev, [turn.id]: true }));
  };

  // Helper to render easily scannable bullet points
  const renderBulletPoints = (text: string) => {
    if (!text) return null;

    let points = text
      .split(/\n|•/)
      .map((p) => p.trim())
      .filter((p) => p.length > 0 && p !== '-' && p !== '*');

    if (points.length <= 1) {
      const sentences = text.match(/[^.!?]+[.!?]+(\s|$)/g);
      if (sentences && sentences.length > 1) {
        points = sentences.map((s) => s.trim()).filter((s) => s.length > 0);
      }
    }

    return (
      <ul className="space-y-1.5 mt-2">
        {points.map((pt, i) => (
          <li key={i} className="flex items-start gap-2 text-xs leading-relaxed text-zinc-800 dark:text-zinc-200">
            <span className="w-1.5 h-1.5 rounded-full bg-zinc-400 dark:bg-zinc-500 mt-1.5 shrink-0" />
            <span className="break-words font-sans">{pt.replace(/^[-•*]\s*/, '')}</span>
          </li>
        ))}
      </ul>
    );
  };

  return (
    <div className="glass-panel rounded-xl p-4 sm:p-5 bracket-card border border-zinc-200 dark:border-zinc-700/60 shadow-xl flex flex-col h-full max-h-[82vh] overflow-hidden font-sans">
      {/* Top Header Bar */}
      <div className="shrink-0 pb-3 mb-3 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-2">
          <div className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse" />
          <div>
            <span className="text-[10px] font-mono tracking-wider text-zinc-500 uppercase block font-semibold">
              3-AGENT ADVERSARIAL ARENA
            </span>
            <h3 className="text-sm font-bold text-zinc-950 dark:text-zinc-100 flex items-center gap-2 flex-wrap">
              Clause {clauseNumber}
              <span className="text-[10px] px-2 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-300 font-mono border border-zinc-300 dark:border-zinc-700">
                {clauseCategory}
              </span>
              {sourceDoc && (
                <span className="text-[9px] px-1.5 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 font-mono border border-emerald-200 dark:border-emerald-800/80">
                  {sourceDoc}
                </span>
              )}
            </h3>
          </div>
        </div>

        {/* Global Controls: Language Selector & Strict Voice Readout Toggle */}
        <div className="flex items-center gap-2 flex-wrap">
          {onRunLiveGroqDebate && (
            <button
              onClick={onRunLiveGroqDebate}
              disabled={isBusy}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-[11px] font-bold transition-all shadow-sm"
              title="Convene live 3-Agent Groq LLM debate for this clause on-demand"
            >
              {isBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <span>⚡</span>}
              <span>{isBusy ? 'Groq Debating...' : 'Run Groq Debate'}</span>
            </button>
          )}
          {/* Language Selector */}
          <div className="flex items-center bg-zinc-100 dark:bg-zinc-800/80 rounded-lg p-0.5 border border-zinc-300 dark:border-zinc-700">
            {SUPPORTED_LANGUAGES.map((l) => (
              <button
                key={l.code}
                onClick={() => handleLangSelect(l.code)}
                disabled={isBusy}
                className={`px-2 py-1 rounded text-[11px] font-bold transition-all ${
                  selectedLang === l.code
                    ? 'bg-black text-white dark:bg-white dark:text-black shadow-sm'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-black dark:hover:text-white'
                }`}
                title={`Switch language to ${l.name}`}
              >
                {l.label}
              </button>
            ))}
          </div>

          {/* Strict Voice-On Control Toggle Button */}
          <button
            onClick={() => {
              const next = !isVoiceEnabled;
              setIsVoiceEnabled(next);
              if (!next) {
                if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
                  window.speechSynthesis.cancel();
                }
                setIsPlaying(false);
              } else {
                setCurrentTurnIdx(0);
                setIsPlaying(true);
              }
            }}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-bold transition-all shadow-sm ${
              isVoiceEnabled
                ? 'bg-black text-white border-black dark:bg-white dark:text-black dark:border-white shadow-md'
                : 'bg-white hover:bg-zinc-100 text-zinc-900 border-zinc-300 dark:bg-zinc-800 dark:hover:bg-zinc-700 dark:text-zinc-200 dark:border-zinc-700'
            }`}
            title="Toggle Web Speech Voice Readout aloud"
          >
            {isVoiceEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            <span>VOICE READOUT: {isVoiceEnabled ? 'ON' : 'OFF'}</span>
          </button>

          {/* Restart Debate Speech (Active when Voice is ON) */}
          {isVoiceEnabled && (
            <button
              onClick={() => {
                if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
                  window.speechSynthesis.cancel();
                }
                setCurrentTurnIdx(0);
                setIsPlaying(true);
              }}
              className="p-1.5 rounded-lg bg-white hover:bg-zinc-100 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-900 dark:text-zinc-200 transition-colors border border-zinc-300 dark:border-zinc-700 shadow-sm"
              title="Restart Debate Speech from Beginning"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Progress banner during Groq live generation */}
      {isBusy && (
        <div className="shrink-0 p-2.5 mb-2.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-100/90 dark:bg-zinc-800/90 flex items-center justify-between text-xs animate-pulse">
          <div className="flex items-center gap-2">
            <Loader2 className="w-3.5 h-3.5 animate-spin text-zinc-900 dark:text-zinc-100" />
            <span className="font-bold text-zinc-900 dark:text-zinc-100">
              GROQ LIVE REASONING ({selectedLang.toUpperCase()})...
            </span>
          </div>
          <span className="font-mono text-[10px] text-zinc-500">DYNAMIC MULTI-AGENT</span>
        </div>
      )}

      {/* Scrollable Agent Transcript Cards Area */}
      <div className="flex-1 min-h-0 overflow-y-auto space-y-3 pr-1.5 scrollbar-thin">
        {debateTurns.map((turn, idx) => {
          const isTurnActive = isPlaying && idx === currentTurnIdx;
          const textToDisplay = (isTurnActive && isTyping) ? streamedText : turn.text;
          const isOpposing = turn.agentRole === 'OPPOSING';
          const isDefender = turn.agentRole === 'DEFENDER';
          const isArbiter = turn.agentRole === 'ARBITER';

          return (
            <div
              key={turn.id}
              className={`p-3.5 sm:p-4 rounded-xl transition-all break-words overflow-hidden ${
                isTurnActive
                  ? isArbiter
                    ? 'border-2 border-black dark:border-white bg-zinc-50 dark:bg-zinc-900 shadow-md ring-2 ring-black/10 dark:ring-white/10'
                    : 'border-2 border-zinc-900 dark:border-zinc-300 bg-white dark:bg-zinc-900 shadow-md'
                  : 'border border-zinc-200 dark:border-zinc-800 bg-white/80 dark:bg-zinc-900/40 hover:border-zinc-300 dark:hover:border-zinc-700'
              }`}
            >
              {/* Agent Header & Equalizer */}
              <div className="flex items-center justify-between pb-2 mb-1.5 border-b border-zinc-200 dark:border-zinc-800">
                <div className="flex items-center gap-2">
                  {isOpposing && <ShieldAlert className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />}
                  {isDefender && <UserCheck className="w-4 h-4 text-zinc-900 dark:text-zinc-100 shrink-0" />}
                  {isArbiter && <Scale className="w-4 h-4 text-zinc-950 dark:text-zinc-100 shrink-0" />}

                  <span className="text-xs font-bold text-zinc-950 dark:text-zinc-100">{turn.agentName}</span>
                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-300 font-medium border border-zinc-200 dark:border-zinc-700 truncate max-w-[170px]">
                    {turn.citation}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  {/* Audio Equalizer */}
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

                  {/* Save to Document Vault & Database */}
                  <button
                    onClick={() => handleSaveToVaultAndDb(turn)}
                    disabled={savedTurns[turn.id]}
                    className={`flex items-center gap-1 text-[10px] font-bold px-2.5 py-1 rounded transition-colors shadow-sm ${
                      savedTurns[turn.id]
                        ? 'bg-emerald-600 text-white border border-emerald-600 cursor-default'
                        : turn.isRedFlag
                        ? 'bg-rose-50 hover:bg-rose-100 text-rose-800 dark:bg-rose-950/80 dark:text-rose-200 border border-rose-300 dark:border-rose-700'
                        : 'bg-zinc-100 hover:bg-zinc-200 text-zinc-900 dark:bg-zinc-800 dark:hover:bg-zinc-700 dark:text-zinc-200 border border-zinc-300 dark:border-zinc-700'
                    }`}
                    title="Save this finding to Vault and commit debate to Database"
                  >
                    {savedTurns[turn.id] ? (
                      <>
                        <Check className="w-3 h-3 text-white" />
                        <span>SAVED TO VAULT & DB</span>
                      </>
                    ) : (
                      <>
                        <Bookmark className="w-3 h-3" />
                        <span>SAVE FINDING</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Render Structured Bullet Points */}
              <div className="pt-0.5">
                {renderBulletPoints(textToDisplay)}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
