'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { 
  ArrowRight, 
  ChevronLeft, 
  ChevronRight, 
  ShieldCheck, 
  X, 
  Terminal, 
  Layers, 
  TrendingDown, 
  GitCommit, 
  FolderLock,
  Cpu
} from 'lucide-react';
import ArbiterRobotCanvas from '@/components/ArbiterRobotCanvas';
import { useVault } from '@/context/VaultContext';

const AUTO_PROMPTS = [
  'DETECT 3-PAGE CIRCULAR PAYMENT DEADLOCKS IN US SAAS MSA.',
  'SIMULATE 500-RUN MONTE CARLO CASH-FLOW EXPOSURE UNDER 30D DELAY.',
  'VERIFY 4-HOUR SLA CLAUSE AGAINST TEAM P90 TELEMETRY VIA MCP.',
  'CONVENE 3-AGENT WAR-ROOM FOR PARETO-OPTIMAL REDLINING.',
];

const CAPABILITY_TABS = [
  { title: 'Document Integration Hub', href: '/hub' },
  { title: '3-Agent Voice War-Room', href: '/arena/demo-us-saas-msa' },
  { title: 'NetworkX Deadlock Graph', href: '/topology/demo-us-saas-msa' },
  { title: '60FPS Exposure Simulator', href: '/simulator/demo-us-saas-msa' },
  { title: 'Red-Flag Pop-Up Vault', href: '/hub' },
  { title: 'Live MCP Plugin Studio', href: '/obligations/demo-us-saas-msa' },
  { title: 'PII Anonymization Shield', href: '/hub' },
  { title: 'NRB Cross-Border Playbook', href: '/hub' },
  { title: 'RFC-5545 .ics Exporter', href: '/obligations/demo-us-saas-msa' },
  { title: '105-Rule Playbook Console', href: '/admin' },
];

const VERDICTS = [
  {
    code: 'CASE STUDY: SAAS VENDOR',
    quote: 'PactArena identified a 3-clause payment deadlock between Clause 3.1 and Annex B.4 that standard generative LLMs missed completely. Capped our exposure from infinite to 1.0x contract value.',
    author: 'Principal Counsel',
    org: 'Cross-Border SaaS Vendor (Austin / Dhaka)',
    riskReduction: 'USD 85,000 Saved',
  },
  {
    code: 'CASE STUDY: AGENCY SLA',
    quote: 'The MCP live telemetry checked our Jira P90 MTTR (9.5 hours) against the prospective contract promise (4.0 hours) and flagged the instant EUR 2,500/hr breach before signature.',
    author: 'VP of Engineering',
    org: 'Dedicated Agency Exporter (Berlin)',
    riskReduction: 'Zero Inadvertent Breach',
  },
  {
    code: 'CASE STUDY: CROSS-BORDER JV',
    quote: 'The 3-Agent War-Room gave us three Pareto redline choices with counterparty acceptance probabilities. We closed the JV in 48 hours without expensive external legal friction.',
    author: 'Managing Director',
    org: 'NRB Cross-Border Investment Fund (London)',
    riskReduction: '92% Acceptance Rate',
  },
];

export default function IntroPage() {
  const router = useRouter();
  const { openVaultForContract } = useVault();

  // Top announcement banner visibility on scroll
  const [showTopBar, setShowTopBar] = useState(true);
  const [scrollY, setScrollY] = useState(0);

  // Auto-typing prompt state
  const [promptIdx, setPromptIdx] = useState(0);
  const [displayText, setDisplayText] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);

  // Capability carousel state
  const [carouselIdx, setCarouselIdx] = useState(0);

  // Verdict state
  const [verdictIdx, setVerdictIdx] = useState(0);

  // Scroll tracking for right rail and top bar
  useEffect(() => {
    const handleScroll = () => {
      const y = window.scrollY;
      setScrollY(y);
      if (y > 40) {
        setShowTopBar(false);
      } else {
        setShowTopBar(true);
      }
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Auto-typing effect
  useEffect(() => {
    const target = AUTO_PROMPTS[promptIdx];
    let timer: NodeJS.Timeout;

    if (!isDeleting && displayText.length < target.length) {
      timer = setTimeout(() => {
        setDisplayText(target.substring(0, displayText.length + 1));
      }, 38);
    } else if (!isDeleting && displayText.length === target.length) {
      timer = setTimeout(() => {
        setIsDeleting(true);
      }, 2600);
    } else if (isDeleting && displayText.length > 0) {
      timer = setTimeout(() => {
        setDisplayText(target.substring(0, displayText.length - 1));
      }, 14);
    } else if (isDeleting && displayText.length === 0) {
      setIsDeleting(false);
      setPromptIdx((prev) => (prev + 1) % AUTO_PROMPTS.length);
    }

    return () => clearTimeout(timer);
  }, [displayText, isDeleting, promptIdx]);

  // Carousel auto-advance
  useEffect(() => {
    const interval = setInterval(() => {
      setCarouselIdx((prev) => (prev + 1) % CAPABILITY_TABS.length);
    }, 2400);
    return () => clearInterval(interval);
  }, []);

  // Determine current active section for rail
  const viewportH = typeof window !== 'undefined' ? window.innerHeight : 900;
  const currentSection = scrollY < viewportH * 0.75 
    ? 'INTRO' 
    : scrollY < viewportH * 1.75 
    ? 'CAPABILITIES' 
    : 'VERDICTS';

  return (
    <div className="relative min-h-[300vh] text-zinc-900 dark:text-zinc-100 selection:bg-rose-500 selection:text-white font-sans">
      {/* 3D Ceramic & Obsidian Arbiter Robot WebGL Canvas */}
      <ArbiterRobotCanvas />

      {/* Top Announcement Bar */}
      <div
        className={`fixed top-0 left-0 right-0 z-40 h-[32px] px-4 flex items-center justify-between text-xs tracking-wide transition-transform duration-500 ease-out border-b border-zinc-200 dark:border-zinc-800/80 ${
          showTopBar ? 'translate-y-0' : '-translate-y-full'
        }`}
        style={{ background: 'var(--bg-elevated)', backdropFilter: 'blur(16px)' }}
      >
        <div className="flex items-center gap-2">
          <span className="font-bold text-rose-500 font-mono text-[11px]">[NEW]</span>
          <span className="text-zinc-800 dark:text-zinc-300 font-medium">
            PactArena Arbiter V1 Is Here -- Neuro-Symbolic Contract Intelligence &amp; MCP Guardrails
          </span>
        </div>

        <div className="flex items-center gap-3">
          <span className="hidden sm:inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-zinc-100 text-zinc-800 border border-zinc-300 dark:bg-zinc-800/90 dark:text-zinc-300 dark:border-zinc-700 text-[10px] font-mono">
            <ShieldCheck className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
            PRE-SIGNATURE DECISION-SUPPORT · PII AUTO-MASKED
          </span>
          <button
            onClick={() => setShowTopBar(false)}
            className="text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200 transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Right Section Rail (Fixed at right: 32px, vertically centered) */}
      <div className="fixed right-6 top-1/2 -translate-y-1/2 z-30 hidden md:flex flex-col items-center gap-2">
        <div className="px-2.5 py-1 rounded glass-panel text-[10px] font-mono tracking-widest text-zinc-600 dark:text-zinc-400 uppercase border border-zinc-300 dark:border-zinc-700/60 shadow-lg">
          {currentSection}
        </div>
        <div className="flex flex-col items-center gap-1.5 py-2">
          {Array.from({ length: 14 }).map((_, i) => (
            <div
              key={i}
              className={`w-1 rounded-full transition-all duration-300 ${
                (currentSection === 'INTRO' && i < 4) ||
                (currentSection === 'CAPABILITIES' && i >= 4 && i < 9) ||
                (currentSection === 'VERDICTS' && i >= 9)
                  ? 'h-3 bg-zinc-900 dark:bg-zinc-200'
                  : 'h-1 bg-zinc-300 dark:bg-zinc-700'
              }`}
            />
          ))}
        </div>
      </div>

      {/* SECTION 1: INTRO (100vh) */}
      <section className="relative h-[100vh] w-full flex flex-col justify-between px-6 md:px-16 pt-20 pb-16 z-20 pointer-events-none">
        {/* Auto-Typing Prompt Box */}
        <div className="pointer-events-auto max-w-sm mt-8">
          <div className="glass-panel p-4 rounded-lg bracket-card border border-zinc-300 dark:border-zinc-700/60 shadow-xl">
            <div className="flex items-center justify-between mb-2 pb-1.5 border-b border-zinc-200 dark:border-zinc-800 text-[10px] font-mono text-zinc-600 dark:text-zinc-400">
              <span className="flex items-center gap-1.5">
                <Cpu className="w-3.5 h-3.5 text-rose-500" />
                ARBITER REASONING PROMPT
              </span>
              <span className="text-zinc-500">[{promptIdx + 1}/4]</span>
            </div>
            <p className="font-mono text-xs text-zinc-900 dark:text-zinc-200 tracking-wide leading-relaxed min-h-[48px]">
              &ldquo;{displayText}
              <span className="inline-block w-1.5 h-3.5 bg-rose-500 ml-1 animate-pulse" />
              &rdquo;
            </p>
          </div>
        </div>

        {/* Right Feature List */}
        <div className="hidden lg:block absolute right-16 top-32 pointer-events-auto">
          <div className="glass-panel p-4 rounded-lg border border-zinc-300 dark:border-zinc-800 text-xs text-zinc-800 dark:text-zinc-300 space-y-2.5 font-medium">
            <div className="flex items-center gap-2">
              <div className="w-1.5 h-1.5 rounded-full bg-rose-500" />
              <span>GRAPH DEADLOCK DETECTION</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-1.5 h-1.5 rounded-full bg-amber-500" />
              <span>MONTE CARLO VAR MATH</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-1.5 h-1.5 rounded-full bg-cyan-500" />
              <span>3-AGENT VOICE DEBATE</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              <span>105 CUAD V1 RULES</span>
            </div>
          </div>
        </div>

        {/* Bottom Headline & Call To Action */}
        <div className="pointer-events-auto max-w-2xl mb-8">
          <span className="text-xs font-mono tracking-widest text-zinc-500 dark:text-zinc-400 uppercase block mb-1">
            UNLEASH THE POWER OF
          </span>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight text-zinc-950 dark:text-zinc-100 uppercase leading-none mb-6 font-sans">
            Neuro-Symbolic <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-zinc-900 via-zinc-600 to-rose-600 dark:from-zinc-100 dark:via-zinc-400 dark:to-rose-500">
              Legal Machines
            </span>
          </h1>

          <div className="flex flex-wrap items-center gap-4">
            <Link
              href="/hub"
              className="px-6 py-3 rounded-lg bg-zinc-900 hover:bg-black text-white dark:bg-zinc-100 dark:hover:bg-white dark:text-black text-xs font-bold tracking-wide hover:scale-105 transition-all shadow-xl flex items-center gap-2"
            >
              <span>ENTER CONTRACT HUB</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/arena/demo-us-saas-msa"
              className="px-5 py-3 rounded-lg glass-panel text-zinc-900 dark:text-zinc-200 text-xs font-semibold tracking-wide hover:text-black dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800/80 transition-all border border-zinc-300 dark:border-zinc-700 flex items-center gap-2 shadow-sm"
            >
              <span>INSPECT TRAP DEMO (US SAAS)</span>
            </Link>
          </div>
        </div>
      </section>

      {/* SECTION 2: CAPABILITIES (100vh) */}
      <section className="relative h-[100vh] w-full flex flex-col justify-between px-6 md:px-16 py-20 z-20 pointer-events-none">
        {/* Top Tab Sliding Carousel without numbers */}
        <div className="pointer-events-auto w-full overflow-hidden mt-6">
          <div className="flex items-center gap-2 pb-2 text-[10px] font-mono text-zinc-500 dark:text-zinc-400 uppercase tracking-widest">
            <span>[SYSTEM CAPABILITIES]</span>
          </div>

          <div className="flex items-center gap-3 overflow-x-auto pb-4 pt-1">
            {CAPABILITY_TABS.map((tab, idx) => (
              <Link
                key={tab.title}
                href={tab.href}
                className={`px-4 py-2.5 rounded-lg border text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-2 ${
                  carouselIdx === idx
                    ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-black border-zinc-900 dark:border-white shadow-lg scale-105'
                    : 'glass-panel text-zinc-800 dark:text-zinc-300 border-zinc-300 dark:border-zinc-800 hover:border-zinc-500'
                }`}
              >
                <span>{tab.title}</span>
                <ArrowRight className="w-3 h-3 opacity-60" />
              </Link>
            ))}
          </div>
        </div>

        {/* Bottom Headline */}
        <div className="pointer-events-auto max-w-xl mb-12">
          <span className="text-xs font-mono tracking-widest text-zinc-500 dark:text-zinc-400 uppercase block mb-1">
            YOUR GATEWAY
          </span>
          <h2 className="text-3xl sm:text-4xl font-black uppercase text-zinc-950 dark:text-zinc-100 leading-tight">
            To Autonomous <br />
            <span className="text-rose-600 dark:text-rose-500">Deal Safety</span>
          </h2>
          <p className="text-xs text-zinc-700 dark:text-zinc-400 mt-3 leading-relaxed font-medium">
            Standard legal tools review clauses in isolation. PactArena maps multi-page dependency deadlocks, runs 500-iteration Monte Carlo cash-flow simulations, and conducts 3-agent adversarial negotiations.
          </p>
        </div>
      </section>

      {/* SECTION 3: VERDICTS & TESTIMONIALS (100vh) */}
      <section className="relative h-[100vh] w-full flex flex-col justify-between px-6 md:px-16 py-20 z-20 pointer-events-none">
        {/* Verdict Box */}
        <div className="pointer-events-auto max-w-xl mt-12">
          <div className="glass-panel p-6 rounded-lg bracket-card border border-zinc-300 dark:border-zinc-700/60 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-zinc-200 dark:border-zinc-800 text-xs font-medium">
              <span className="text-rose-600 dark:text-rose-400 font-bold font-mono">{VERDICTS[verdictIdx].code}</span>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() =>
                    setVerdictIdx((prev) => (prev - 1 + VERDICTS.length) % VERDICTS.length)
                  }
                  className="p-1 rounded bg-zinc-100 hover:bg-zinc-200 text-zinc-800 dark:bg-zinc-800 dark:hover:bg-zinc-700 dark:text-zinc-300 transition-colors"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <span className="text-zinc-500 font-mono text-[11px]">
                  {verdictIdx + 1}/{VERDICTS.length}
                </span>
                <button
                  onClick={() => setVerdictIdx((prev) => (prev + 1) % VERDICTS.length)}
                  className="p-1 rounded bg-zinc-100 hover:bg-zinc-200 text-zinc-800 dark:bg-zinc-800 dark:hover:bg-zinc-700 dark:text-zinc-300 transition-colors"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <p className="mt-4 text-sm text-zinc-900 dark:text-zinc-200 leading-relaxed italic font-normal">
              &ldquo;{VERDICTS[verdictIdx].quote}&rdquo;
            </p>

            <div className="mt-5 pt-3 border-t border-zinc-200 dark:border-zinc-800/80 flex items-center justify-between text-xs">
              <div>
                <p className="font-bold text-zinc-950 dark:text-zinc-100">{VERDICTS[verdictIdx].author}</p>
                <p className="text-[11px] text-zinc-600 dark:text-zinc-400">{VERDICTS[verdictIdx].org}</p>
              </div>
              <span className="px-2.5 py-1 rounded bg-emerald-100 text-emerald-800 border border-emerald-300 dark:bg-emerald-950/80 dark:text-emerald-400 dark:border-emerald-800 text-[10px] font-bold font-mono">
                {VERDICTS[verdictIdx].riskReduction}
              </span>
            </div>
          </div>
        </div>

        {/* Bottom CTA to Hub */}
        <div className="pointer-events-auto max-w-xl mb-14">
          <Link
            href="/hub"
            className="inline-flex items-center gap-3 px-6 py-3.5 rounded-lg bg-zinc-900 hover:bg-black text-white dark:bg-zinc-100 dark:hover:bg-white dark:text-black text-xs font-bold tracking-wide transition-all shadow-2xl hover:scale-105"
          >
            <span>LAUNCH LIVE DEMO CONTRACTS (CLICK HERE)</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>
    </div>
  );
}
