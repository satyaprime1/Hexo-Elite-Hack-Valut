import React, { useState } from 'react';
import {
  Mail,
  Lock,
  User,
  Eye,
  EyeOff,
  Loader2,
  FolderGit2,
  Users,
  Presentation,
  ShieldCheck,
} from 'lucide-react';
import { BACKEND_MODE, loginUser, registerUser } from '../api';

export default function AuthPage({ onAuthenticated }) {
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const isRegister = mode === 'register';

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (isRegister && !name.trim()) {
      setError('Please enter your name.');
      return;
    }
    if (!email.trim()) {
      setError('Please enter your email.');
      return;
    }
    if (isRegister && password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setSubmitting(true);
    try {
      const user = isRegister
        ? await registerUser({ name: name.trim(), email: email.trim(), password })
        : await loginUser({ email: email.trim(), password });
      onAuthenticated(user);
    } catch (err) {
      setError(err.message || 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const inputCls =
    'w-full rounded-xl border border-slate-700/80 bg-slate-950/70 py-2.5 pl-10 pr-4 text-sm text-slate-100 placeholder-slate-500 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500';

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4">
      {/* Subtle background glow */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-32 left-1/2 h-96 w-96 -translate-x-1/2 rounded-full bg-indigo-600/15 blur-3xl" />
        <div className="absolute bottom-0 right-1/4 h-72 w-72 rounded-full bg-purple-600/10 blur-3xl" />
      </div>

      <div className="relative z-10 w-full max-w-4xl grid grid-cols-1 md:grid-cols-2 gap-0 overflow-hidden rounded-3xl border border-slate-800 bg-slate-900/80 shadow-2xl backdrop-blur-sm">
        {/* Left Feature Panel */}
        <div className="hidden md:flex flex-col justify-between border-r border-slate-800 bg-gradient-to-br from-indigo-950/60 via-slate-900 to-slate-950 p-9">
          <div>
            <div className="flex items-center gap-3.5">
              <div className="flex h-14 w-14 items-center justify-center overflow-hidden rounded-2xl border border-slate-700/80 bg-black shadow-lg shadow-black/50 shrink-0">
                <img
                  src="/hexo-elite-logo.jpg"
                  alt="Hexo Elite Logo"
                  className="h-full w-full object-contain scale-110"
                />
              </div>
              <div>
                <h1 className="text-lg font-bold tracking-tight text-white">
                  Hexo Elite Hack Vault
                </h1>
                <p className="text-xs text-indigo-300/80">
                  Team Hackathon Tracker
                </p>
              </div>
            </div>

            <h2 className="mt-8 text-2xl font-bold leading-snug text-slate-100">
              Never forget a hackathon, project, team, or PPT again.
            </h2>
            <p className="mt-3 text-sm text-slate-400 leading-relaxed">
              Every user gets their own private workspace with isolated hackathons, project links, team details, and pitch decks.
            </p>

            <div className="mt-8 space-y-4">
              <div className="flex items-start gap-3">
                <div className="rounded-xl bg-indigo-500/15 border border-indigo-500/30 p-2 text-indigo-300">
                  <FolderGit2 className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-sm font-medium text-slate-200">Projects & Links</p>
                  <p className="text-xs text-slate-400">GitHub repos, demos, videos, and tech stacks.</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="rounded-xl bg-sky-500/15 border border-sky-500/30 p-2 text-sky-300">
                  <Users className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-sm font-medium text-slate-200">Team Rosters</p>
                  <p className="text-xs text-slate-400">Roles, invite codes, and one-click contact copy.</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="rounded-xl bg-emerald-500/15 border border-emerald-500/30 p-2 text-emerald-300">
                  <Presentation className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-sm font-medium text-slate-200">PPT & PDF Vault</p>
                  <p className="text-xs text-slate-400">Upload decks, download anytime, and preview PDFs.</p>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-10 flex items-center gap-2 text-xs text-slate-500">
            <ShieldCheck className="h-4 w-4 text-emerald-400/80" />
            <span>
              {BACKEND_MODE === 'supabase'
                ? 'Powered by Supabase Auth • Private RLS storage'
                : 'Local mode • Set Supabase env vars to connect cloud DB'}
            </span>
          </div>
        </div>

        {/* Right Auth Form Panel */}
        <div className="p-7 sm:p-9 flex flex-col justify-center">
          {/* Mobile Brand Header */}
          <div className="flex md:hidden items-center gap-3 mb-6">
            <div className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-xl border border-slate-700/80 bg-black shrink-0">
              <img
                src="/hexo-elite-logo.jpg"
                alt="Hexo Elite Logo"
                className="h-full w-full object-contain scale-110"
              />
            </div>
            <span className="text-base font-bold text-white">Hexo Elite Hack Vault</span>
          </div>

          {/* Mode Toggle */}
          <div className="grid grid-cols-2 rounded-xl border border-slate-800 bg-slate-950/70 p-1 mb-6">
            <button
              type="button"
              onClick={() => switchMode('login')}
              className={`rounded-lg py-2 text-sm font-medium transition-colors ${
                !isRegister
                  ? 'bg-indigo-600 text-white shadow'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => switchMode('register')}
              className={`rounded-lg py-2 text-sm font-medium transition-colors ${
                isRegister
                  ? 'bg-indigo-600 text-white shadow'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Create Account
            </button>
          </div>

          <div className="mb-5">
            <h3 className="text-xl font-semibold text-slate-100">
              {isRegister ? 'Create your Hexo Elite Hack Vault account' : 'Welcome back'}
            </h3>
            <p className="mt-1 text-xs text-slate-400">
              {isRegister
                ? 'Your hackathons, teams, and PPTs stay private to your account.'
                : 'Sign in to access your saved hackathons and uploaded decks.'}
            </p>
          </div>

          {error && (
            <div className="mb-4 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-300">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {isRegister && (
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Full Name
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                  <input
                    type="text"
                    required
                    placeholder="e.g., Aryan Yadav"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    autoComplete="name"
                    className={inputCls}
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                <input
                  type="email"
                  required
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                  className={inputCls}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  placeholder={isRegister ? 'At least 6 characters' : 'Enter your password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete={isRegister ? 'new-password' : 'current-password'}
                  className={`${inputCls} pr-10`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
                  tabIndex={-1}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-600/20 hover:bg-indigo-500 disabled:opacity-60 transition-colors"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {isRegister ? 'Create Account' : 'Sign In'}
            </button>
          </form>

          <p className="mt-5 text-center text-xs text-slate-500">
            {isRegister ? 'Already have an account? ' : "Don't have an account yet? "}
            <button
              type="button"
              onClick={() => switchMode(isRegister ? 'login' : 'register')}
              className="font-medium text-indigo-400 hover:text-indigo-300"
            >
              {isRegister ? 'Sign in' : 'Create one'}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}
