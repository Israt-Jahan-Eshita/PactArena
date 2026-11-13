'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { 
  Shield, 
  Lock, 
  Mail, 
  User, 
  Building2, 
  ArrowRight, 
  CheckCircle2, 
  AlertCircle,
  Loader2,
  KeyRound,
  ShieldCheck
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { login, register, demoSwitch, user } = useAuth();

  const [activeTab, setActiveTab] = useState<'LOGIN' | 'REGISTER'>('LOGIN');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [orgType, setOrgType] = useState('AGENCY');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const redirectTarget = searchParams.get('redirect');
  const safeRedirect = redirectTarget && redirectTarget.startsWith('/') ? redirectTarget : null;

  useEffect(() => {
    const tab = searchParams.get('tab');
    if (tab === 'register') {
      setActiveTab('REGISTER');
    }
  }, [searchParams]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    if (activeTab === 'REGISTER' && password !== confirmPassword) {
      setErrorMsg('Passwords do not match. Please re-enter.');
      setSubmitting(false);
      return;
    }

    try {
      if (activeTab === 'REGISTER') {
        await register(fullName, email, password, orgType);
        setSuccessMsg('Account created successfully! Redirecting...');
      } else {
        await login(email, password);
        setSuccessMsg('Authentication successful! Redirecting...');
      }
      setTimeout(() => {
        router.push(safeRedirect || '/hub');
      }, 400);
    } catch (err: any) {
      setErrorMsg(err.response?.data?.detail || 'Authentication failed. Please verify credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickDemo = async (role: 'USER' | 'SUPER_ADMIN') => {
    setSubmitting(true);
    setErrorMsg(null);
    try {
      await demoSwitch(role);
      setSuccessMsg(`Signed in as ${role === 'SUPER_ADMIN' ? 'Super Admin' : 'Demo User'}! Redirecting...`);
      setTimeout(() => {
        router.push(safeRedirect || (role === 'SUPER_ADMIN' ? '/admin' : '/hub'));
      }, 400);
    } catch (err: any) {
      setErrorMsg('Demo sign-in failed. Please verify the backend service is running.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[85vh] flex items-center justify-center p-4 font-sans">
      <div className="w-full max-w-md glass-panel rounded-2xl p-6 sm:p-8 bracket-card border border-zinc-200 dark:border-zinc-700/60 shadow-2xl space-y-6">
        {/* Brand Header */}
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-xl bg-zinc-950 dark:bg-zinc-100 flex items-center justify-center mx-auto text-white dark:text-black font-extrabold shadow-md">
            <Shield className="w-6 h-6 text-white dark:text-black" />
          </div>
          <div>
            <h1 className="text-xl font-black text-zinc-950 dark:text-zinc-100 tracking-tight uppercase">
              PACTARENA
            </h1>
            <p className="text-xs text-zinc-600 dark:text-zinc-400 font-medium mt-0.5">
              Neuro-Symbolic Contract Risk &amp; Financial Exposure War-Room
            </p>
          </div>
        </div>

        {/* Segmented Tab Switcher */}
        <div className="grid grid-cols-2 p-1 rounded-xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-xs font-bold font-mono">
          <button
            type="button"
            onClick={() => {
              setActiveTab('LOGIN');
              setErrorMsg(null);
            }}
            className={`py-2 rounded-lg transition-all ${
              activeTab === 'LOGIN'
                ? 'bg-white dark:bg-zinc-800 text-zinc-950 dark:text-zinc-100 shadow-sm'
                : 'text-zinc-600 dark:text-zinc-400 hover:text-black dark:hover:text-white'
            }`}
          >
            SIGN IN
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('REGISTER');
              setErrorMsg(null);
            }}
            className={`py-2 rounded-lg transition-all ${
              activeTab === 'REGISTER'
                ? 'bg-white dark:bg-zinc-800 text-zinc-950 dark:text-zinc-100 shadow-sm'
                : 'text-zinc-600 dark:text-zinc-400 hover:text-black dark:hover:text-white'
            }`}
          >
            CREATE ACCOUNT
          </button>
        </div>

        {/* Pre-Configured Test Accounts Bar */}
        <div className="p-3.5 rounded-xl bg-zinc-50 dark:bg-zinc-900/60 border border-zinc-200 dark:border-zinc-800 text-center space-y-2">
          <span className="text-[10px] font-mono text-zinc-600 dark:text-zinc-400 font-bold block uppercase tracking-wider">
            PRE-CONFIGURED TEST ACCOUNTS
          </span>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <button
              type="button"
              onClick={() => handleQuickDemo('USER')}
              disabled={submitting}
              className="py-2 px-3 rounded-lg bg-white dark:bg-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-700 text-zinc-900 dark:text-zinc-200 border border-zinc-300 dark:border-zinc-700 font-semibold transition-all shadow-sm"
            >
              Demo User
            </button>
            <button
              type="button"
              onClick={() => handleQuickDemo('SUPER_ADMIN')}
              disabled={submitting}
              className="py-2 px-3 rounded-lg bg-zinc-900 hover:bg-black dark:bg-zinc-100 dark:hover:bg-white text-white dark:text-black font-bold transition-all shadow-sm"
            >
              Super Admin
            </button>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {activeTab === 'REGISTER' && (
            <div>
              <label className="text-[10px] uppercase font-mono font-bold text-zinc-600 dark:text-zinc-400 block mb-1">
                Full Name
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-zinc-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Israt Jahan Eshita"
                  className="w-full bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-lg pl-9 pr-3 py-2 text-zinc-950 dark:text-zinc-100 text-xs focus:outline-none focus:border-black dark:focus:border-white shadow-sm font-sans"
                />
              </div>
            </div>
          )}

          <div>
            <label className="text-[10px] uppercase font-mono font-bold text-zinc-600 dark:text-zinc-400 block mb-1">
              Work Email
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-zinc-400 absolute left-3 top-2.5" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="counsel@enterprise.com"
                className="w-full bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-lg pl-9 pr-3 py-2 text-zinc-950 dark:text-zinc-100 text-xs focus:outline-none focus:border-black dark:focus:border-white shadow-sm font-sans"
              />
            </div>
          </div>

          <div>
            <label className="text-[10px] uppercase font-mono font-bold text-zinc-600 dark:text-zinc-400 block mb-1">
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-zinc-400 absolute left-3 top-2.5" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-lg pl-9 pr-3 py-2 text-zinc-950 dark:text-zinc-100 text-xs focus:outline-none focus:border-black dark:focus:border-white shadow-sm font-sans"
              />
            </div>
          </div>

          {activeTab === 'REGISTER' && (
            <>
              <div>
                <label className="text-[10px] uppercase font-mono font-bold text-zinc-600 dark:text-zinc-400 block mb-1">
                  Confirm Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-zinc-400 absolute left-3 top-2.5" />
                  <input
                    type="password"
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-lg pl-9 pr-3 py-2 text-zinc-950 dark:text-zinc-100 text-xs focus:outline-none focus:border-black dark:focus:border-white shadow-sm font-sans"
                  />
                </div>
              </div>

              <div>
                <label className="text-[10px] uppercase font-mono font-bold text-zinc-600 dark:text-zinc-400 block mb-1">
                  Organization Type
                </label>
                <div className="relative">
                  <Building2 className="w-4 h-4 text-zinc-400 absolute left-3 top-2.5" />
                  <select
                    value={orgType}
                    onChange={(e) => setOrgType(e.target.value)}
                    className="w-full bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-lg pl-9 pr-3 py-2 text-zinc-950 dark:text-zinc-100 text-xs focus:outline-none focus:border-black dark:focus:border-white shadow-sm font-sans"
                  >
                    <option value="AGENCY">Software Development Agency</option>
                    <option value="FREELANCER">Independent Contractor / Freelancer</option>
                    <option value="NRB_INVESTOR">NRB Investor / SME Founder</option>
                    <option value="ENTERPRISE">Enterprise Legal Counsel</option>
                  </select>
                </div>
              </div>
            </>
          )}

          {errorMsg && (
            <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/80 border border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/80 border border-emerald-300 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 rounded-lg bg-zinc-900 hover:bg-black dark:bg-zinc-100 dark:hover:bg-white text-white dark:text-black font-bold text-xs flex items-center justify-center gap-2 shadow-lg hover:scale-[1.01] transition-all disabled:opacity-50"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Processing Request...</span>
              </>
            ) : (
              <>
                <span>{activeTab === 'REGISTER' ? 'Create Account & Sign In' : 'Sign In with Credentials'}</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        <div className="text-center text-[11px] text-zinc-500 dark:text-zinc-400 pt-3 border-t border-zinc-200 dark:border-zinc-800">
          {activeTab === 'REGISTER' ? (
            <span>
              Already registered?{' '}
              <button
                type="button"
                onClick={() => {
                  setActiveTab('LOGIN');
                  setErrorMsg(null);
                }}
                className="text-zinc-950 dark:text-zinc-100 hover:underline font-bold ml-1"
              >
                Sign In here
              </button>
            </span>
          ) : (
            <span>
              Need a new enterprise account?{' '}
              <button
                type="button"
                onClick={() => {
                  setActiveTab('REGISTER');
                  setErrorMsg(null);
                }}
                className="text-zinc-950 dark:text-zinc-100 hover:underline font-bold ml-1"
              >
                Register now
              </button>
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={
      <div className="min-h-[85vh] flex items-center justify-center text-xs text-zinc-500 font-mono">
        Loading Authentication Portal...
      </div>
    }>
      <LoginContent />
    </Suspense>
  );
}
