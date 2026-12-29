import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Cloud,
  CloudOff,
  Eye,
  EyeOff,
  Lock,
  Mail,
  User,
} from 'lucide-react';
import SacredMandala from '../components/ambient/SacredMandala';
import PageTransition from '../components/layout/PageTransition';
import GlassCard from '../components/ui/GlassCard';
import { useAuth } from '../context/AuthContext';
import { usePractice } from '../context/PracticeContext';

export default function LoginPage() {
  const navigate = useNavigate();
  const {
    isAuthenticated,
    user,
    serverOnline,
    checkServerHealth,
    login,
    register,
  } = useAuth();
  const { pendingGuestSessionsCount, requestGuestImportOnSignIn } = usePractice();

  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [importGuest, setImportGuest] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    checkServerHealth();
  }, [checkServerHealth]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }
    if (mode === 'register') {
      if (name.trim().length < 2) {
        setError('Please enter your name (at least 2 characters).');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
    }

    setSubmitting(true);
    try {
      requestGuestImportOnSignIn(importGuest && pendingGuestSessionsCount > 0);
      if (mode === 'register') {
        await register({ name: name.trim(), email: trimmedEmail, password });
      } else {
        await login({ email: trimmedEmail, password });
      }
      navigate('/counter', { replace: true });
    } catch (err) {
      requestGuestImportOnSignIn(false);
      setError(err?.message || 'Authentication failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (isAuthenticated && user) {
    return (
      <PageTransition>
        <div className="mx-auto flex min-h-[calc(100svh-6rem)] max-w-md flex-col items-center justify-center px-4 py-10">
          <GlassCard className="w-full p-8 text-center" gold>
            <h1 className="font-display text-3xl font-medium" style={{ color: 'var(--text)' }}>
              Already signed in
            </h1>
            <p className="mt-2 text-sm" style={{ color: 'var(--text-muted)' }}>
              Signed in as <span style={{ color: 'var(--text)' }}>{user.email}</span>. Your mala progress and analytics are syncing automatically.
            </p>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <Link
                to="/counter"
                className="flex-1 rounded-xl px-4 py-2.5 text-sm font-medium transition-opacity hover:opacity-90"
                style={{ backgroundColor: 'var(--gold)', color: 'var(--on-gold)' }}
              >
                Open counter
              </Link>
              <Link
                to="/account"
                className="flex-1 rounded-xl border px-4 py-2.5 text-sm font-medium transition-colors hover:bg-[var(--surface-hover)]"
                style={{
                  borderColor: 'var(--border-strong)',
                  color: 'var(--text-secondary)',
                }}
              >
                Login analytics
              </Link>
            </div>
          </GlassCard>
        </div>
      </PageTransition>
    );
  }

  return (
    <PageTransition>
      <div className="sanctuary-atmosphere relative flex min-h-[calc(100svh-4rem)] items-center justify-center overflow-x-clip px-4 py-10 sm:px-6">
        <div className="pointer-events-none absolute left-1/2 top-1/2 w-[560px] max-w-[96vw] -translate-x-1/2 -translate-y-1/2">
          <SacredMandala opacity={0.07} />
        </div>

        <GlassCard className="relative z-10 w-full max-w-md p-7 sm:p-9" gold>
          <div className="text-center">
            <img
              src="/mokshamala-logo.jpg"
              alt="MokshaMala — Chant, Count, Awaken"
              className="mx-auto mb-4 h-36 w-36 rounded-2xl border object-cover shadow-lg sm:h-40 sm:w-40"
              style={{ borderColor: 'var(--border-gold)' }}
            />
            <h1
              className="font-display text-4xl font-medium tracking-tight"
              style={{ color: 'var(--text)' }}
            >
              {mode === 'login' ? 'Sign in to MokshaMala' : 'Create account'}
            </h1>
            <p className="mt-2 text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>
              Enter your email and password from any browser to continue your mala, history, and analytics seamlessly.
            </p>
          </div>

          {/* Live backend connection status */}
          <div className="mt-5 flex justify-center">
            <span
              className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px]"
              style={{
                borderColor:
                  serverOnline === true
                    ? 'var(--border-gold)'
                    : serverOnline === false
                      ? 'var(--danger)'
                      : 'var(--border)',
                backgroundColor:
                  serverOnline === true
                    ? 'var(--gold-soft)'
                    : serverOnline === false
                      ? 'var(--danger-soft)'
                      : 'transparent',
                color:
                  serverOnline === true
                    ? 'var(--gold)'
                    : serverOnline === false
                      ? 'var(--danger)'
                      : 'var(--text-muted)',
              }}
            >
              {serverOnline === false ? (
                <CloudOff className="h-3 w-3" />
              ) : (
                <Cloud className="h-3 w-3" />
              )}
              {serverOnline === true
                ? 'Sync server connected'
                : serverOnline === false
                  ? 'Backend offline (start Spring Boot on :8080)'
                  : 'Checking server status'}
            </span>
          </div>

          {/* Mode switcher */}
          <div
            className="mt-6 grid grid-cols-2 rounded-xl border p-1"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              borderColor: 'var(--border)',
            }}
          >
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
              }}
              className="rounded-lg py-2 text-xs font-medium transition-colors"
              style={{
                backgroundColor: mode === 'login' ? 'var(--gold)' : 'transparent',
                color: mode === 'login' ? 'var(--on-gold)' : 'var(--text-muted)',
              }}
            >
              Sign in
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError('');
              }}
              className="rounded-lg py-2 text-xs font-medium transition-colors"
              style={{
                backgroundColor: mode === 'register' ? 'var(--gold)' : 'transparent',
                color: mode === 'register' ? 'var(--on-gold)' : 'var(--text-muted)',
              }}
            >
              Create account
            </button>
          </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {mode === 'register' && (
              <div>
                <label
                  htmlFor="auth-name"
                  className="block text-xs font-medium"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  Full name
                </label>
                <div className="relative mt-1.5">
                  <User
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2"
                    strokeWidth={1.6}
                    style={{ color: 'var(--text-muted)' }}
                  />
                  <input
                    id="auth-name"
                    type="text"
                    autoComplete="name"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your name"
                    className="h-11 w-full rounded-xl border pl-9 pr-3 text-sm outline-none transition-colors focus:border-[var(--gold)]"
                    style={{
                      backgroundColor: 'var(--bg-elevated)',
                      borderColor: 'var(--border-strong)',
                      color: 'var(--text)',
                    }}
                  />
                </div>
              </div>
            )}

            <div>
              <label
                htmlFor="auth-email"
                className="block text-xs font-medium"
                style={{ color: 'var(--text-secondary)' }}
              >
                Email address
              </label>
              <div className="relative mt-1.5">
                <Mail
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2"
                  strokeWidth={1.6}
                  style={{ color: 'var(--text-muted)' }}
                />
                <input
                  id="auth-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="h-11 w-full rounded-xl border pl-9 pr-3 text-sm outline-none transition-colors focus:border-[var(--gold)]"
                  style={{
                    backgroundColor: 'var(--bg-elevated)',
                    borderColor: 'var(--border-strong)',
                    color: 'var(--text)',
                  }}
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="auth-password"
                className="block text-xs font-medium"
                style={{ color: 'var(--text-secondary)' }}
              >
                Password
              </label>
              <div className="relative mt-1.5">
                <Lock
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2"
                  strokeWidth={1.6}
                  style={{ color: 'var(--text-muted)' }}
                />
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="h-11 w-full rounded-xl border pl-9 pr-10 text-sm outline-none transition-colors focus:border-[var(--gold)]"
                  style={{
                    backgroundColor: 'var(--bg-elevated)',
                    borderColor: 'var(--border-strong)',
                    color: 'var(--text)',
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1"
                  style={{ color: 'var(--text-muted)' }}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {mode === 'register' && (
              <div>
                <label
                  htmlFor="auth-confirm"
                  className="block text-xs font-medium"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  Confirm password
                </label>
                <div className="relative mt-1.5">
                  <Lock
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2"
                    strokeWidth={1.6}
                    style={{ color: 'var(--text-muted)' }}
                  />
                  <input
                    id="auth-confirm"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter password"
                    className="h-11 w-full rounded-xl border pl-9 pr-3 text-sm outline-none transition-colors focus:border-[var(--gold)]"
                    style={{
                      backgroundColor: 'var(--bg-elevated)',
                      borderColor: 'var(--border-strong)',
                      color: 'var(--text)',
                    }}
                  />
                </div>
              </div>
            )}

            {pendingGuestSessionsCount > 0 && (
              <label
                className="flex cursor-pointer items-start gap-2.5 rounded-xl border p-3 text-xs"
                style={{
                  borderColor: 'var(--border-gold)',
                  backgroundColor: 'var(--gold-soft)',
                  color: 'var(--text-secondary)',
                }}
              >
                <input
                  type="checkbox"
                  checked={importGuest}
                  onChange={(e) => setImportGuest(e.target.checked)}
                  className="mt-0.5 accent-[#D4AF37]"
                />
                <span>
                  Also sync <strong>{pendingGuestSessionsCount}</strong> existing guest{' '}
                  {pendingGuestSessionsCount === 1 ? 'session' : 'sessions'} from this browser into my account.
                </span>
              </label>
            )}

            {error && (
              <div
                role="alert"
                className="rounded-xl border px-3.5 py-2.5 text-xs"
                style={{
                  borderColor: 'var(--danger)',
                  backgroundColor: 'var(--danger-soft)',
                  color: 'var(--danger)',
                }}
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="h-11 w-full rounded-xl text-sm font-medium transition-[opacity,transform] hover:opacity-90 active:scale-[0.99] disabled:opacity-50"
              style={{ backgroundColor: 'var(--gold)', color: 'var(--on-gold)' }}
            >
              {submitting
                ? mode === 'login'
                  ? 'Signing in…'
                  : 'Creating account…'
                : mode === 'login'
                  ? 'Sign in'
                  : 'Create account'}
            </button>
          </form>

          <div className="mt-5 text-center text-xs" style={{ color: 'var(--text-muted)' }}>
            Prefer to practice without an account?{' '}
            <Link to="/counter" className="underline underline-offset-2" style={{ color: 'var(--gold)' }}>
              Continue as guest
            </Link>
          </div>
        </GlassCard>
      </div>
    </PageTransition>
  );
}
