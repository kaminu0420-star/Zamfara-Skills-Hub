import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Phone,
  User,
  UserCheck,
} from 'lucide-react';
import { api } from '../lib/api.ts';
import type { SkillCategory, UserProfile } from '../types.ts';
import { SKILL_CATEGORIES, ZAMFARA_LGAS } from '../data/catalog.ts';
import { HubLogo } from './BrandMark.tsx';

export function AuthScreen({
  initialMode = 'landing',
  passwordRecoveryMode = false,
  onPasswordRecovered,
  onBackToWebsite,
  onAuthenticated,
}: {
  initialMode?: 'landing' | 'login' | 'register' | 'forgot';
  passwordRecoveryMode?: boolean;
  onPasswordRecovered?: () => void;
  onBackToWebsite?: () => void;
  onAuthenticated: (token: string, user: UserProfile) => void;
}) {
  const [mode, setMode] = useState<'landing' | 'login' | 'register' | 'forgot'>(initialMode);

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);
  const [identifier, setIdentifier] = useState('');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Forgot password state
  const [resetStep, setResetStep] = useState<'request' | 'verify'>('request');
  const [resetCode, setResetCode] = useState('');
  const [resetCodePreview, setResetCodePreview] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMessage(null);
    setLoading(true);
    try {
      const res = await api.login({ identifier, password });
      onAuthenticated(res.token, res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMessage(null);
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setLoading(true);
    try {
      const res = await api.register({
        fullName,
        email,
        phone: phone.trim() || undefined,
        password,
        confirmPassword,
      });
      if (res.emailVerificationRequired || !res.token || !res.user) {
        setInfoMessage(
          res.message ||
            'Account created! Please check your email inbox to confirm your address before signing in.'
        );
        setIdentifier(email.trim());
        setPassword('');
        setConfirmPassword('');
        setMode('login');
        return;
      }
      onAuthenticated(res.token, res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create account.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError(null);
    setInfoMessage(null);
    setLoading(true);
    try {
      const res = await api.loginWithGoogle();
      onAuthenticated(res.token, res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in with Google.');
    } finally {
      setLoading(false);
    }
  };

  const handleForgotRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMessage(null);
    setLoading(true);
    try {
      const res = await api.forgotPassword(identifier);
      setInfoMessage(res.message);
      setResetCodePreview(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send password reset email.');
    } finally {
      setLoading(false);
    }
  };

  const handleResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await api.resetPassword({ identifier, code: resetCode, newPassword });
      setInfoMessage(res.message);
      setMode('login');
      setResetStep('request');
      setResetCodePreview(null);
      setPassword('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not reset password.');
    } finally {
      setLoading(false);
    }
  };

  const handleRecoveryUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMessage(null);
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setLoading(true);
    try {
      const res = await api.updatePasswordFromRecovery(newPassword);
      setInfoMessage(res.message);
      setNewPassword('');
      setConfirmPassword('');
      onPasswordRecovered?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update password.');
    } finally {
      setLoading(false);
    }
  };

  if (passwordRecoveryMode) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10">
        <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-col items-center text-center">
            <HubLogo size={58} />
            <h1 className="mt-4 font-display text-2xl font-bold text-[#05573C]">
              Set New Password
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Choose a new password for your Zamfara Skills Hub account.
            </p>
          </div>
          {error && (
            <div
              role="alert"
              className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
            >
              {error}
            </div>
          )}
          {infoMessage && (
            <div
              role="status"
              className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
            >
              {infoMessage}
            </div>
          )}
          <form onSubmit={handleRecoveryUpdate} className="mt-6 space-y-4">
            <input
              id="recovery-new-pw"
              type="password"
              required
              minLength={6}
              aria-label="New Password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="New password (min 6 chars)"
              className="min-h-[50px] w-full rounded-xl border border-[#05573C]/50 bg-[#EFF7F2] px-4 text-sm text-slate-900"
            />
            <input
              id="recovery-confirm-pw"
              type="password"
              required
              minLength={6}
              aria-label="Confirm New Password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Confirm new password"
              className="min-h-[50px] w-full rounded-xl border border-[#05573C]/50 bg-[#EFF7F2] px-4 text-sm text-slate-900"
            />
            <button
              type="submit"
              disabled={loading}
              className="min-h-[50px] w-full rounded-xl bg-[#05573C] px-4 text-sm font-bold text-white hover:bg-[#044731] disabled:opacity-60"
            >
              {loading ? 'Updating...' : 'Save New Password'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  // Frame_109: Auth Landing / Choice Screen
  if (mode === 'landing') {
    return (
      <div className="relative flex min-h-screen flex-col justify-between overflow-hidden bg-gradient-to-b from-slate-200 via-emerald-950/20 to-slate-800 px-4 py-10 xs:px-6 md:justify-center">
        {/* Architectural skyline & greenery atmosphere */}
        <svg
          viewBox="0 0 800 500"
          fill="none"
          preserveAspectRatio="xMidYMax slice"
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full opacity-35"
        >
          <rect x="470" y="180" width="70" height="320" fill="#064E3B" opacity="0.55" />
          <polygon points="620,70 675,160 675,500 595,500 595,140" fill="#065F46" opacity="0.7" />
          <rect x="690" y="220" width="90" height="280" fill="#047857" opacity="0.45" />
          <path d="M0 370 Q140 310 260 390 L260 500 L0 500 Z" fill="#065F46" opacity="0.6" />
          <circle cx="90" cy="120" r="85" fill="#047857" opacity="0.22" />
          <circle cx="155" cy="160" r="65" fill="#065F46" opacity="0.2" />
        </svg>

        <div className="relative z-10 mx-auto flex w-full max-w-5xl flex-1 flex-col justify-between md:flex-none md:grid md:grid-cols-12 md:items-center md:gap-10 md:rounded-3xl md:bg-white/85 md:p-10 md:shadow-xl md:backdrop-blur-md">
          <div className="mx-auto mt-8 flex max-w-md flex-col items-center text-center md:col-span-6 md:mt-0 md:items-start md:text-left">
            <HubLogo size={72} />
            <h1 className="mt-4 font-display text-3xl font-bold tracking-tight text-[#05573C] lg:text-4xl">
              Zamfara Skills Hub
            </h1>
            <p className="mt-1.5 text-base font-medium text-[#05573C]">
              Login to your account
            </p>
            <p className="mt-3 hidden text-sm leading-relaxed text-slate-600 md:block">
              Access guided courses across six digital disciplines, track every lesson milestone, and connect with career opportunities across Zamfara State.
            </p>
          </div>

          <div className="mx-auto w-full max-w-sm space-y-3.5 pb-4 md:col-span-6 md:pb-0">
            {error && (
              <div
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
              >
                {error}
              </div>
            )}

            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className="min-h-[54px] w-full rounded-xl bg-[#05573C] px-6 text-base font-bold text-white shadow-md hover:bg-[#044731] transition-colors"
            >
              Login
            </button>

            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError(null);
              }}
              className="min-h-[54px] w-full rounded-xl border border-slate-900/70 bg-slate-600/65 px-6 text-base font-bold text-white backdrop-blur-xs hover:bg-slate-700/80 transition-colors"
            >
              Sign Up
            </button>

            <button
              type="button"
              disabled={loading}
              onClick={handleGoogleSignIn}
              className="min-h-[44px] w-full text-center text-xs font-semibold text-white/95 underline-offset-2 hover:underline md:text-[#05573C]"
            >
              {loading ? 'Connecting to Google...' : 'Continue with Google'}
            </button>

            {onBackToWebsite && (
              <button
                type="button"
                onClick={onBackToWebsite}
                className="flex min-h-[44px] w-full items-center justify-center gap-1.5 text-xs font-semibold text-white/90 hover:underline md:text-slate-600"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Back to Website</span>
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-white md:grid md:grid-cols-12">
      {/* Tablet & Desktop Brand Context Panel */}
      <aside className="hidden flex-col justify-between bg-[#05573C] p-8 text-white md:col-span-5 md:flex lg:p-12">
        <div className="space-y-4">
          <button
            type="button"
            onClick={() => (onBackToWebsite ? onBackToWebsite() : setMode('landing'))}
            className="flex items-center gap-3 text-left"
          >
            <div className="rounded-xl bg-white p-1.5">
              <HubLogo size={34} />
            </div>
            <span className="font-display text-lg font-bold tracking-tight">
              Zamfara Skills Hub
            </span>
          </button>
          {onBackToWebsite && (
            <button
              type="button"
              onClick={onBackToWebsite}
              className="inline-flex min-h-[38px] items-center gap-1.5 text-xs font-medium text-emerald-100 hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to Website</span>
            </button>
          )}
        </div>

        <div className="max-w-md space-y-4">
          <h2 className="font-display text-2xl font-bold leading-tight text-white lg:text-3xl text-balance">
            Build practical digital skills and explore career pathways.
          </h2>
          <p className="text-sm leading-relaxed text-emerald-100">
            Designed for seamless learning across smartphones, tablets, and desktop browsers in Zamfara State and beyond.
          </p>
          <ul className="space-y-2.5 pt-2 text-sm text-emerald-50">
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-amber-300 shrink-0" />
              <span>6 structured digital skill tracks</span>
            </li>
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-amber-300 shrink-0" />
              <span>Rule-based completion certificates</span>
            </li>
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-amber-300 shrink-0" />
              <span>Verified internships, fellowships, and jobs</span>
            </li>
          </ul>
        </div>

        <p className="text-xs text-emerald-200/90">
          SDG 8 Decent Work & Economic Growth · SDG 4 Quality Education
        </p>
      </aside>

      <main className="flex flex-1 flex-col items-center justify-center px-4 py-8 xs:px-6 md:col-span-7 md:px-10">
        <div className="w-full max-w-sm">
        {onBackToWebsite && (
          <div className="mb-4 md:hidden">
            <button
              type="button"
              onClick={onBackToWebsite}
              className="inline-flex min-h-[40px] items-center gap-1.5 text-xs font-semibold text-[#05573C] hover:underline"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to Website</span>
            </button>
          </div>
        )}
        {/* Group_54: Welcome Back (Login) */}
        {mode === 'login' && (
          <div>
            <div className="flex flex-col items-center text-center">
              <HubLogo size={68} />
              <p className="mt-3 font-display text-xl font-bold text-[#05573C]">
                Zamfara Skills Hub
              </p>
              <h1 className="mt-5 font-display text-3xl font-bold tracking-tight text-[#05573C]">
                Welcome Back
              </h1>
              <p className="mt-1 text-sm font-medium text-[#05573C]">
                Login to your account
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
              >
                {error}
              </div>
            )}

            {infoMessage && (
              <div
                role="status"
                className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
              >
                {infoMessage}
              </div>
            )}

            <form onSubmit={handleLogin} className="mt-7 space-y-4">
              <div className="relative">
                <UserCheck className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-900" />
                <input
                  id="login-identifier"
                  type="email"
                  required
                  aria-label="Email address"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="Email address"
                  className="min-h-[52px] w-full rounded-xl border border-[#05573C]/50 bg-[#EFF7F2] pl-11 pr-3.5 text-sm text-slate-900 placeholder:text-slate-700 focus:border-[#05573C] focus:outline-none focus:ring-2 focus:ring-[#05573C]/20"
                />
              </div>

              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-900" />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  aria-label="Password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password"
                  className="min-h-[52px] w-full rounded-xl border border-[#05573C]/50 bg-[#EFF7F2] pl-11 pr-11 text-sm text-slate-900 placeholder:text-slate-700 focus:border-[#05573C] focus:outline-none focus:ring-2 focus:ring-[#05573C]/20"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-1 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center text-slate-600 hover:text-slate-900"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="min-h-[52px] w-full rounded-xl bg-[#05573C] px-4 text-base font-bold text-white hover:bg-[#044731] disabled:opacity-60 transition-colors"
              >
                {loading ? 'Signing in...' : 'Login'}
              </button>
            </form>

            <div className="mt-5 text-center">
              <button
                type="button"
                onClick={() => {
                  setMode('forgot');
                  setError(null);
                  setInfoMessage(null);
                }}
                className="min-h-[40px] text-base font-medium text-[#05573C] hover:underline"
              >
                Forgot password?
              </button>
            </div>

            <div className="mt-6 text-center text-sm text-[#05573C]">
              <span>Don&apos;t have an account? </span>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError(null);
                  setInfoMessage(null);
                }}
                className="font-bold text-[#05573C] hover:underline"
              >
                Sign Up
              </button>
            </div>

            <div className="mt-5 border-t border-slate-100 pt-4 text-center">
              <button
                type="button"
                disabled={loading}
                onClick={handleGoogleSignIn}
                className="flex min-h-[46px] w-full items-center justify-center gap-2.5 rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-60 transition-colors"
              >
                <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  />
                </svg>
                <span>{loading ? 'Signing in...' : 'Continue with Google'}</span>
              </button>
            </div>
          </div>
        )}

        {/* Group_96: Create Account (Sign Up) */}
        {mode === 'register' && (
          <div>
            <div className="flex flex-col items-center text-center">
              <HubLogo size={68} />
              <h1 className="mt-5 font-display text-3xl font-bold tracking-tight text-[#05573C]">
                Create Account
              </h1>
              <p className="mt-1 text-sm font-medium text-slate-800">
                Create your learner account
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
              >
                {error}
              </div>
            )}

            <form onSubmit={handleRegister} className="mt-6 space-y-3.5">
              <div className="relative">
                <User className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-900" />
                <input
                  id="reg-name"
                  type="text"
                  required
                  aria-label="Full Name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Full Name"
                  className="min-h-[50px] w-full rounded-xl border border-slate-800/75 bg-[#EFF7F2] pl-11 pr-3.5 text-sm text-slate-900 placeholder:text-slate-700 focus:border-[#05573C] focus:outline-none focus:ring-2 focus:ring-[#05573C]/20"
                />
              </div>

              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-900" />
                <input
                  id="reg-email"
                  type="email"
                  required
                  aria-label="Email address"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email address"
                  className="min-h-[50px] w-full rounded-xl border border-slate-800/75 bg-[#EFF7F2] pl-11 pr-3.5 text-sm text-slate-900 placeholder:text-slate-700 focus:border-[#05573C] focus:outline-none focus:ring-2 focus:ring-[#05573C]/20"
                />
              </div>

              <div className="relative">
                <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-900" />
                <input
                  id="reg-phone"
                  type="tel"
                  aria-label="Phone number optional"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Phone number (Optional)"
                  className="min-h-[50px] w-full rounded-xl border border-slate-800/75 bg-[#EFF7F2] pl-11 pr-3.5 text-sm text-slate-900 placeholder:text-slate-700 focus:border-[#05573C] focus:outline-none focus:ring-2 focus:ring-[#05573C]/20"
                />
              </div>

              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-900" />
                <input
                  id="reg-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  aria-label="Password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password"
                  className="min-h-[50px] w-full rounded-xl border border-slate-800/75 bg-[#EFF7F2] pl-11 pr-11 text-sm text-slate-900 placeholder:text-slate-700 focus:border-[#05573C] focus:outline-none focus:ring-2 focus:ring-[#05573C]/20"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-1 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center text-slate-600 hover:text-slate-900"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>

              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-900" />
                <input
                  id="reg-confirm"
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  aria-label="Confirm password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Confirm password"
                  className="min-h-[50px] w-full rounded-xl border border-slate-800/75 bg-[#EFF7F2] pl-11 pr-3.5 text-sm text-slate-900 placeholder:text-slate-700 focus:border-[#05573C] focus:outline-none focus:ring-2 focus:ring-[#05573C]/20"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="min-h-[52px] w-full rounded-xl bg-[#05573C] px-4 text-base font-bold text-white hover:bg-[#044731] disabled:opacity-60 transition-colors"
              >
                {loading ? 'Creating account...' : 'Sign Up'}
              </button>
            </form>

            <div className="mt-5 border-t border-slate-100 pt-4 text-center">
              <button
                type="button"
                disabled={loading}
                onClick={handleGoogleSignIn}
                className="flex min-h-[46px] w-full items-center justify-center gap-2.5 rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-60 transition-colors"
              >
                <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  />
                </svg>
                <span>{loading ? 'Connecting...' : 'Sign up with Google'}</span>
              </button>
            </div>

            <div className="mt-5 text-center text-sm text-[#05573C]">
              <span>Already have an account? </span>
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError(null);
                  setInfoMessage(null);
                }}
                className="font-bold text-[#05573C] hover:underline"
              >
                Login
              </button>
            </div>
          </div>
        )}

        {/* Group_107: Forgot Password */}
        {mode === 'forgot' && (
          <div className="text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center">
              <Lock className="h-14 w-14 stroke-[1.75] text-slate-900" />
            </div>

            <h1 className="mt-4 font-display text-3xl font-bold tracking-tight text-[#05573C]">
              Forgot Password
            </h1>
              <p className="mt-3 text-sm font-medium leading-relaxed text-slate-800">
                Enter your email address and we&apos;ll send you a password reset link
              </p>

              {error && (
                <div
                  role="alert"
                  className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-left text-sm text-red-800"
                >
                  {error}
                </div>
              )}

              {infoMessage && (
                <div
                  role="status"
                  className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-left text-sm text-emerald-900"
                >
                  <p>{infoMessage}</p>
                </div>
              )}

              {resetStep === 'request' ? (
                <form onSubmit={handleForgotRequest} className="mt-7 space-y-4">
                  <div className="relative">
                    <UserCheck className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-900" />
                    <input
                      id="forgot-id"
                      type="email"
                      required
                      aria-label="Email address"
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      placeholder="Email address"
                      className="min-h-[52px] w-full rounded-xl border border-[#05573C]/50 bg-[#EFF7F2] pl-11 pr-3.5 text-sm text-slate-900 placeholder:text-slate-700 focus:border-[#05573C] focus:outline-none focus:ring-2 focus:ring-[#05573C]/20"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={loading}
                    className="min-h-[52px] w-full rounded-xl bg-[#05573C] px-4 text-base font-bold text-white hover:bg-[#044731] disabled:opacity-60 transition-colors"
                  >
                    {loading ? 'Sending link...' : 'Send Reset Link'}
                  </button>
                </form>
            ) : (
              <form onSubmit={handleResetSubmit} className="mt-6 space-y-4 text-left">
                <input
                  id="reset-code"
                  type="text"
                  required
                  aria-label="6-Digit Reset Code"
                  value={resetCode}
                  onChange={(e) => setResetCode(e.target.value)}
                  placeholder="6-Digit Reset Code"
                  className="min-h-[50px] w-full rounded-xl border border-[#05573C]/50 bg-[#EFF7F2] px-4 font-mono text-sm text-slate-900"
                />
                <input
                  id="reset-new-pw"
                  type="password"
                  required
                  minLength={6}
                  aria-label="New Password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="New Password (min 6 chars)"
                  className="min-h-[50px] w-full rounded-xl border border-[#05573C]/50 bg-[#EFF7F2] px-4 text-sm text-slate-900"
                />
                <button
                  type="submit"
                  disabled={loading}
                  className="min-h-[52px] w-full rounded-xl bg-[#05573C] px-4 text-base font-bold text-white hover:bg-[#044731] disabled:opacity-60 transition-colors"
                >
                  {loading ? 'Updating...' : 'Reset Password'}
                </button>
              </form>
            )}

            <button
              type="button"
              onClick={() => {
                setMode('login');
                setResetStep('request');
                setError(null);
                setInfoMessage(null);
              }}
              className="mt-6 inline-flex min-h-[44px] items-center justify-center text-base font-bold text-slate-900 hover:text-[#05573C]"
            >
              Back to Login
            </button>
          </div>
        )}
        </div>
      </main>
    </div>
  );
}

export function ProfileSetupStep({
  user,
  token,
  onCompleted,
}: {
  user: UserProfile;
  token: string;
  onCompleted: (updated: UserProfile) => void;
}) {
  const [lga, setLga] = useState(user.lga || 'Gusau');
  const [interests, setInterests] = useState<SkillCategory[]>(
    user.interests.length > 0 ? user.interests : ['UI/UX Design', 'Web Development']
  );
  const [bio, setBio] = useState(user.bio || '');
  const [saving, setSaving] = useState(false);

  const toggleInterest = (cat: SkillCategory) => {
    setInterests((prev) =>
      prev.includes(cat) ? prev.filter((item) => item !== cat) : [...prev, cat]
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.updateProfile(token, {
        lga,
        interests,
        bio,
        onboardingCompleted: true,
      });
      onCompleted(res.user);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-5 py-8">
      <div className="w-full max-w-xl rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
        <p className="text-xs font-medium text-[#05573C]">Welcome, {user.fullName}</p>
        <h1 className="mt-1 font-display text-2xl font-bold text-slate-900">
          Personalize your learning path
        </h1>
        <p className="mt-1.5 text-sm text-slate-600">
          Choose your Local Government Area and the digital skills you want to focus on first.
        </p>

        <form onSubmit={handleSave} className="mt-6 space-y-5">
          <div>
            <label htmlFor="setup-lga" className="mb-1.5 block text-sm font-medium text-slate-800">
              Location in Zamfara State
            </label>
            <select
              id="setup-lga"
              value={lga}
              onChange={(e) => setLga(e.target.value)}
              className="min-h-[46px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 focus:border-[#05573C] focus:outline-none focus:ring-2 focus:ring-[#05573C]/20"
            >
              {ZAMFARA_LGAS.map((area) => (
                <option key={area} value={area}>
                  {area}
                </option>
              ))}
            </select>
          </div>

          <div>
            <span className="mb-2 block text-sm font-medium text-slate-800">
              Select Learning Interests
            </span>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {SKILL_CATEGORIES.map((cat) => {
                const selected = interests.includes(cat.name);
                return (
                  <button
                    key={cat.name}
                    type="button"
                    onClick={() => toggleInterest(cat.name)}
                    className={`flex min-h-[48px] items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-sm font-medium transition-colors ${
                      selected
                        ? 'border-[#05573C] bg-[#EFF7F2] text-[#05573C]'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span>{cat.name}</span>
                    {selected && <CheckCircle2 className="h-4 w-4 text-[#05573C] shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label htmlFor="setup-bio" className="mb-1.5 block text-sm font-medium text-slate-800">
              Short Learning Goal <span className="font-normal text-slate-500">(Optional)</span>
            </label>
            <textarea
              id="setup-bio"
              rows={2}
              maxLength={200}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="e.g. Looking to build mobile apps and land a junior design internship."
              className="w-full rounded-xl border border-slate-300 bg-white p-3 text-sm text-slate-900 focus:border-[#05573C] focus:outline-none focus:ring-2 focus:ring-[#05573C]/20"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="min-h-[48px] w-full rounded-xl bg-[#05573C] px-5 text-sm font-semibold text-white hover:bg-[#044731] disabled:opacity-60 transition-colors"
          >
            {saving ? 'Saving profile...' : 'Go to Home Dashboard'}
          </button>
        </form>
      </div>
    </div>
  );
}
