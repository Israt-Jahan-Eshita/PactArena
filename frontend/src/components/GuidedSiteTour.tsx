'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import {
  Compass,
  X,
  ArrowRight,
  ArrowLeft,
  Sparkles,
  FileText,
  Network,
  Swords,
  TrendingDown,
  SlidersHorizontal,
  CheckCircle2,
  Loader2,
  Play,
} from 'lucide-react';

const TOUR_STORAGE_KEY = 'pactarena_site_tour_v1_seen';
const SAMPLE_CONTRACT_ID = 'demo-us-saas-msa';

interface TourStep {
  id: string;
  route: string;
  requiresAuth: boolean;
  icon: React.ComponentType<{ className?: string }>;
  badgeEn: string;
  badgeBn: string;
  titleEn: string;
  titleBn: string;
  descEn: string;
  descBn: string;
  tipEn: string;
  tipBn: string;
}

const TOUR_STEPS: TourStep[] = [
  {
    id: 'welcome',
    route: '/',
    requiresAuth: false,
    icon: Sparkles,
    badgeEn: 'STEP 1 · START HERE',
    badgeBn: 'ধাপ ১ · পরিচিতি',
    titleEn: 'Welcome to PactArena AI',
    titleBn: 'PactArena AI-এ স্বাগতম',
    descEn:
      'Think of PactArena as a pre-signature safety radar for contracts. Before you sign a big SaaS, freelance, or cross-border agreement, it detects hidden clause traps, simulates financial loss, and drafts safer compromises.',
    descBn:
      'PactArena হলো বড় কোনো contract সাইন করার আগে সেটার লুকানো ফাঁদ ধরার একটি AI সিমুলেটর। এখানে PDF আপলোড করলে এটি ঝুঁকিপূর্ণ শর্ত খুঁজে বের করে, সম্ভাব্য আর্থিক ক্ষতি হিসাব করে এবং নিরাপদ redline সাজেশন দেয়।',
    tipEn: 'You can skip this tour anytime, or click "Next" and we will guide you through every page live.',
    tipBn: 'চাইলে যেকোনো সময় Skip করতে পারবেন, অথবা "পরবর্তী" ক্লিক করলে পুরো সাইট ঘুরে দেখানো হবে।',
  },
  {
    id: 'hub',
    route: '/hub',
    requiresAuth: true,
    icon: FileText,
    badgeEn: 'STEP 2 · DOCUMENT HUB',
    badgeBn: 'ধাপ ২ · ডকুমেন্ট হাব',
    titleEn: 'Upload PDFs or Open Sample Deals',
    titleBn: 'নতুন PDF আপলোড বা স্যাম্পল কন্ট্রাক্ট',
    descEn:
      'This is your central workspace. Upload any real PDF contract (automatic PII masking protects emails, phones & bank IBANs) or open one of the pre-loaded real-world contracts to explore immediately.',
    descBn:
      'এটি আপনার মূল ড্যাশবোর্ড। এখান থেকে যেকোনো আসল PDF আপলোড করতে পারবেন (ইমেইল/ফোন/ব্যাংক নম্বর অটো-মাস্ক হয়), অথবা আগে থেকে দেওয়া স্যাম্পল কন্ট্রাক্ট ১ ক্লিকে ওপেন করতে পারবেন।',
    tipEn: 'Look for the risk badge (0–100) and circular deadlock count on each contract card.',
    tipBn: 'প্রতিটি কন্ট্রাক্ট কার্ডে Risk Score (০–১০০) এবং কতগুলো লুকানো ফাঁদ (Cycles) আছে তা দেখা যায়।',
  },
  {
    id: 'topology',
    route: `/topology/${SAMPLE_CONTRACT_ID}`,
    requiresAuth: true,
    icon: Network,
    badgeEn: 'STEP 3 · TRAP TOPOLOGY',
    badgeBn: 'ধাপ ৩ · ট্র্যাপ টপোলজি গ্রাফ',
    titleEn: 'Spot Circular Deadlock Traps Visually',
    titleBn: 'লুকানো সার্কুলার ফাঁদ চোখে দেখুন',
    descEn:
      'Normal AI reads clauses one by one and misses traps spanning multiple pages. This interactive NetworkX graph connects clauses and highlights red circular deadlocks (e.g., Payment blocked by unlimited UAT revisions triggering delay fines).',
    descBn:
      'সাধারণ AI আলাদা আলাদা clause পড়ে, তাই একাধিক পেজের ফাঁদ ধরতে পারে না। এই ইন্টারেক্টিভ গ্রাফ লাল রঙে দেখায় কীভাবে একটি শর্ত আরেকটিকে লক করে সার্কুলার ফাঁদ তৈরি করেছে।',
    tipEn: 'Click any node in the graph to inspect the exact clause text and domino chain.',
    tipBn: 'গ্রাফের যেকোনো বক্সে ক্লিক করলে সেই শর্তের বিস্তারিত ও ডমিনো প্রভাব দেখতে পারবেন।',
  },
  {
    id: 'arena',
    route: `/arena/${SAMPLE_CONTRACT_ID}`,
    requiresAuth: true,
    icon: Swords,
    badgeEn: 'STEP 4 · 3-AGENT WAR-ROOM',
    badgeBn: 'ধাপ ৪ · ৩-এজেন্ট ওয়ার-রুম',
    titleEn: '3 AI Lawyers Debate & Draft Compromises',
    titleBn: '৩ জন AI আইনজীবীর লাইভ বিতর্ক ও সমাধান',
    descEn:
      'Watch Opposing Counsel, User Defender, and the Arbiter debate each risky clause. On the right panel, click Accept or Reject on any Pareto redline proposal to watch the risk score drop live, then click Export (.md).',
    descBn:
      'এখানে Opposing Counsel, User Defender আর Arbiter প্রতিটি ঝুঁকিপূর্ণ clause নিয়ে তর্ক করে ৩টি সমাধান দেয়। ডান পাশ থেকে Accept/Reject করলে লাইভ Risk Score কমে, আর ১ ক্লিকেই Redlined (.md) ফাইল ডাউনলোড করা যায়।',
    tipEn: 'You can select 1 PDF, 2 PDFs, or all PDFs at the top and click "Run" for on-demand analysis.',
    tipBn: 'উপরে ১টি বা একাধিক PDF সিলেক্ট করে "Run" ক্লিক করলেই লাইভ ডিবেট শুরু হবে।',
  },
  {
    id: 'simulator',
    route: `/simulator/${SAMPLE_CONTRACT_ID}`,
    requiresAuth: true,
    icon: TrendingDown,
    badgeEn: 'STEP 5 · FINANCIAL SIMULATOR',
    badgeBn: 'ধাপ ৫ · ফিন্যান্সিয়াল সিমুলেটর',
    titleEn: 'See Real Dollar ($) & Taka (৳) Loss Drop',
    titleBn: 'ডলার ($) ও টাকায় (৳) আসল ক্ষতির হিসাব',
    descEn:
      'Drag the Delay Days, Scope Creep, and SLA Breach sliders below. Our sub-millisecond math engine + 500-run Monte Carlo simulator shows your uncapped worst-case loss vs. protected loss in both USD and BDT (৳).',
    descBn:
      'নিচের Delay, Scope Creep বা SLA Breach স্লাইডার টানলেই রিয়েল-টাইমে দেখতে পাবেন চুক্তি না বদলালে কত ডলার বা টাকা (৳) লস হবে, আর PactArena-র সমাধান নিলে কতটুকু ঝুঁকি ও টাকা বাঁচবে।',
    tipEn: 'Notice the top green hero banner showing Before vs After Risk Score and total ৳ saved.',
    tipBn: 'উপরের সবুজ কার্ডে আগে ও পরের Risk Score এবং মোট কত টাকা (৳) বাঁচছে তা বড় করে দেখানো আছে।',
  },
  {
    id: 'admin',
    route: '/admin',
    requiresAuth: true,
    icon: SlidersHorizontal,
    badgeEn: 'STEP 6 · RULES & BENCHMARKS',
    badgeBn: 'ধাপ ৬ · রুলস ও বেঞ্চমার্ক',
    titleEn: '105 CUAD Rules & Verified 94.8% Macro F1',
    titleBn: '১০৫টি CUAD রুল ও ৯৪.৮% অ্যাকুরেসি প্রুফ',
    descEn:
      'Super Admins can tune all 105 canonical CUAD legal rules, weights, and regex patterns here—with every change logged in the audit trail. You can also inspect our reproducible CUAD Precision/Recall/F1 benchmark table.',
    descBn:
      'এখানে ১০৫টি CUAD লিগ্যাল রুল কাস্টমাইজ করা যায় এবং প্রতিটি পরিবর্তনের Audit Log সেভ থাকে। পাশাপাশি আমাদের ৯৪.৮% Macro F1 বেঞ্চমার্ক রেজাল্টও সরাসরি এখানে যাচাই করতে পারবেন।',
    tipEn: 'You can replay this guide anytime by clicking "Site Tour" in the top navigation bar.',
    tipBn: 'ভবিষ্যতে আবার গাইডটি দেখতে চাইলে উপরের বার থেকে "Site Tour" বাটনে ক্লিক করলেই হবে।',
  },
];

interface GuidedSiteTourProps {
  isOpen: boolean;
  onOpen: () => void;
  onClose: () => void;
}

export default function GuidedSiteTour({ isOpen, onOpen, onClose }: GuidedSiteTourProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, demoSwitch } = useAuth();

  const [stepIndex, setStepIndex] = useState(0);
  const [lang, setLang] = useState<'en' | 'bn'>('en');
  const [navigating, setNavigating] = useState(false);
  const hasAutoPromptedRef = useRef(false);
  const wasOpenRef = useRef(false);

  // Auto-open gently once on first-ever visit (respects Skip / Finish forever via localStorage)
  useEffect(() => {
    if (typeof window === 'undefined' || hasAutoPromptedRef.current) return;
    hasAutoPromptedRef.current = true;
    const seen = localStorage.getItem(TOUR_STORAGE_KEY);
    if (!seen) {
      const timer = setTimeout(() => {
        setStepIndex(0);
        onOpen();
      }, 650);
      return () => clearTimeout(timer);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Reset to Step 1 only when transitioning from closed -> open (manual replay from Navbar)
  useEffect(() => {
    if (isOpen && !wasOpenRef.current) {
      setStepIndex(0);
    }
    wasOpenRef.current = isOpen;
  }, [isOpen]);

  // Close cleanly on Escape key
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleDismiss();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen]);

  const markSeen = () => {
    if (typeof window !== 'undefined') {
      localStorage.setItem(TOUR_STORAGE_KEY, 'true');
    }
  };

  const handleDismiss = () => {
    markSeen();
    onClose();
  };

  const goToStep = async (targetIdx: number) => {
    const clamped = Math.max(0, Math.min(TOUR_STEPS.length - 1, targetIdx));
    const targetStep = TOUR_STEPS[clamped];
    setStepIndex(clamped);

    // Navigate live to the step's page so the user sees the real UI behind the guide
    if (targetStep.route && pathname !== targetStep.route) {
      setNavigating(true);
      try {
        if (targetStep.requiresAuth && !user) {
          // 1-click seamless demo Super Admin entry so first-time visitors don't hit a login wall during tour
          await demoSwitch('SUPER_ADMIN');
        }
        router.push(targetStep.route);
      } catch (err) {
        console.warn('Tour navigation fallback:', err);
      } finally {
        setTimeout(() => setNavigating(false), 350);
      }
    }
  };

  const handleNext = () => {
    if (stepIndex >= TOUR_STEPS.length - 1) {
      markSeen();
      onClose();
    } else {
      goToStep(stepIndex + 1);
    }
  };

  const handleBack = () => {
    if (stepIndex > 0) {
      goToStep(stepIndex - 1);
    }
  };

  if (!isOpen) return null;

  const step = TOUR_STEPS[stepIndex];
  const Icon = step.icon;
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === TOUR_STEPS.length - 1;
  const isCenteredWelcome = isFirst && pathname === '/';
  const progressPct = Math.round(((stepIndex + 1) / TOUR_STEPS.length) * 100);

  return (
    <>
      {/* Subtle Backdrop only on Welcome Step 1 (on live pages 2-6, keep page fully visible & interactive!) */}
      {isCenteredWelcome && (
        <div
          onClick={handleDismiss}
          className="fixed inset-0 z-[70] bg-black/55 backdrop-blur-[2px] transition-opacity"
          aria-hidden="true"
        />
      )}

      {/* Guided Tour Coachmark Card */}
      <div
        role="dialog"
        aria-label="Interactive Site Tour"
        className={`fixed z-[80] transition-all duration-300 font-sans ${
          isCenteredWelcome
            ? 'inset-0 flex items-center justify-center p-4 pointer-events-none'
            : 'bottom-20 right-4 left-4 sm:left-auto sm:w-[410px] pointer-events-auto'
        }`}
      >
        <div
          className={`w-full ${
            isCenteredWelcome ? 'max-w-lg pointer-events-auto' : ''
          } rounded-2xl border-2 border-zinc-900 dark:border-zinc-100/80 bg-white/95 dark:bg-zinc-950/95 backdrop-blur-xl shadow-2xl overflow-hidden`}
        >
          {/* Top Progress Bar */}
          <div className="h-1 w-full bg-zinc-200 dark:bg-zinc-800">
            <div
              className="h-full bg-emerald-500 transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>

          {/* Header Bar */}
          <div className="px-4 pt-3.5 pb-2.5 flex items-center justify-between gap-2 border-b border-zinc-200 dark:border-zinc-800">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-7 h-7 rounded-lg bg-zinc-950 dark:bg-zinc-100 text-white dark:text-black flex items-center justify-center shrink-0">
                <Icon className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <span className="text-[10px] font-mono font-bold tracking-wider text-emerald-700 dark:text-emerald-400 uppercase block truncate">
                  {lang === 'en' ? step.badgeEn : step.badgeBn}
                </span>
                <span className="text-[10px] font-mono text-zinc-500 block">
                  {stepIndex + 1} / {TOUR_STEPS.length} · Interactive Guide
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {/* Language Switcher (EN / বাংলা) */}
              <div className="flex items-center rounded-lg border border-zinc-300 dark:border-zinc-700 overflow-hidden text-[10px] font-mono font-bold">
                <button
                  type="button"
                  onClick={() => setLang('en')}
                  className={`px-2 py-1 transition-colors ${
                    lang === 'en'
                      ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-black'
                      : 'bg-transparent text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                  }`}
                >
                  EN
                </button>
                <button
                  type="button"
                  onClick={() => setLang('bn')}
                  className={`px-2 py-1 transition-colors ${
                    lang === 'bn'
                      ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-black'
                      : 'bg-transparent text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                  }`}
                >
                  বাংলা
                </button>
              </div>

              {/* Close / Skip X */}
              <button
                type="button"
                onClick={handleDismiss}
                className="p-1.5 rounded-lg text-zinc-500 hover:text-zinc-950 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                title="Skip Tour (Esc)"
                aria-label="Close site tour"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Body Content */}
          <div className="p-4 space-y-3">
            <h3 className="text-base font-black text-zinc-950 dark:text-zinc-100 leading-snug">
              {lang === 'en' ? step.titleEn : step.titleBn}
            </h3>

            <p className="text-xs text-zinc-700 dark:text-zinc-300 leading-relaxed">
              {lang === 'en' ? step.descEn : step.descBn}
            </p>

            {/* Helpful Callout Tip */}
            <div className="p-2.5 rounded-xl bg-emerald-50/80 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/60 text-[11px] text-emerald-900 dark:text-emerald-200 flex items-start gap-2">
              <Compass className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
              <span>{lang === 'en' ? step.tipEn : step.tipBn}</span>
            </div>

            {/* Interactive Step Dots (Jump to any module) */}
            <div className="flex items-center justify-center gap-1.5 pt-1">
              {TOUR_STEPS.map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => goToStep(idx)}
                  disabled={navigating}
                  title={`${idx + 1}. ${s.titleEn}`}
                  className={`h-2 rounded-full transition-all ${
                    idx === stepIndex
                      ? 'w-6 bg-emerald-600 dark:bg-emerald-400'
                      : idx < stepIndex
                      ? 'w-2 bg-zinc-700 dark:bg-zinc-300'
                      : 'w-2 bg-zinc-300 dark:bg-zinc-700 hover:bg-zinc-400'
                  }`}
                />
              ))}
            </div>
          </div>

          {/* Footer Controls */}
          <div className="px-4 py-3 bg-zinc-50 dark:bg-zinc-900/80 border-t border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={handleDismiss}
              className="text-xs font-semibold text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white transition-colors px-2 py-1 rounded-lg hover:bg-zinc-200/60 dark:hover:bg-zinc-800"
            >
              {lang === 'en' ? 'Skip Tour' : 'স্কিপ করুন'}
            </button>

            <div className="flex items-center gap-2">
              {!isFirst && (
                <button
                  type="button"
                  onClick={handleBack}
                  disabled={navigating}
                  className="px-3 py-1.5 rounded-lg text-xs font-bold border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors flex items-center gap-1"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>{lang === 'en' ? 'Back' : 'পিছনে'}</span>
                </button>
              )}

              <button
                type="button"
                onClick={handleNext}
                disabled={navigating}
                className="px-3.5 py-1.5 rounded-lg text-xs font-bold bg-zinc-950 hover:bg-black dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-zinc-950 transition-all shadow-sm flex items-center gap-1.5 disabled:opacity-60"
              >
                {navigating ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>{lang === 'en' ? 'Opening...' : 'খুলছে...'}</span>
                  </>
                ) : isFirst ? (
                  <>
                    <Play className="w-3.5 h-3.5" />
                    <span>{lang === 'en' ? 'Start Live Tour' : 'ট্যুর শুরু করুন'}</span>
                  </>
                ) : isLast ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>{lang === 'en' ? 'Finish Tour' : 'শেষ করুন'}</span>
                  </>
                ) : (
                  <>
                    <span>{lang === 'en' ? 'Next Page' : 'পরবর্তী পেজ'}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
