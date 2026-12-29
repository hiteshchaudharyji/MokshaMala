import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Cloud,
  CloudOff,
  Laptop,
  LogOut,
  RefreshCw,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import PageTransition from '../components/layout/PageTransition';
import ConfirmModal from '../components/ui/ConfirmModal';
import EmptyState from '../components/ui/EmptyState';
import GlassCard from '../components/ui/GlassCard';
import { useAuth } from '../context/AuthContext';
import { usePractice } from '../context/PracticeContext';
import { formatFullDate, formatTimeWithSeconds } from '../utils/dateUtils';

function formatDateTime(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return `${formatFullDate(d)} · ${formatTimeWithSeconds(d)}`;
}

function getDeviceIcon(os = '') {
  const lower = os.toLowerCase();
  if (lower.includes('android') || lower.includes('ios')) return Smartphone;
  return Laptop;
}

export default function AccountPage() {
  const navigate = useNavigate();
  const {
    isAuthenticated,
    user,
    loginAnalytics,
    refreshLoginAnalytics,
    updateProfile,
    changePassword,
    logout,
    logoutOtherDevices,
  } = useAuth();
  const {
    syncState,
    lastSyncedAt,
    pendingGuestSessionsCount,
    syncFromCloud,
    dashboardStats,
  } = usePractice();

  const [nameDraft, setNameDraft] = useState('');
  const [profileMsg, setProfileMsg] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordMsg, setPasswordMsg] = useState({ tone: '', text: '' });
  const [logoutOthersConfirm, setLogoutOthersConfirm] = useState(false);

  useEffect(() => {
    if (isAuthenticated) {
      refreshLoginAnalytics();
    }
  }, [isAuthenticated, refreshLoginAnalytics]);

  useEffect(() => {
    if (user?.name) setNameDraft(user.name);
  }, [user?.name]);

  if (!isAuthenticated || !user) {
    return (
      <PageTransition>
        <div className="mx-auto max-w-2xl px-4 py-16">
          <GlassCard className="p-6 sm:p-10">
            <EmptyState
              icon={ShieldCheck}
              title="Sign in to view account & login analytics"
              description="Create an account or sign in with your email and password to sync your mala progress, track login history across browsers, and access your stats anywhere."
              actionLabel="Sign in or register"
              actionTo="/login"
            />
          </GlassCard>
        </div>
      </PageTransition>
    );
  }

  const handleSaveName = async (e) => {
    e.preventDefault();
    setProfileMsg('');
    try {
      await updateProfile({ name: nameDraft.trim() });
      setProfileMsg('Profile name updated.');
      setTimeout(() => setProfileMsg(''), 3000);
    } catch (err) {
      setProfileMsg(err?.message || 'Unable to update name.');
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPasswordMsg({ tone: '', text: '' });
    if (newPassword.length < 6) {
      setPasswordMsg({ tone: 'error', text: 'New password must be at least 6 characters.' });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordMsg({ tone: 'error', text: 'New passwords do not match.' });
      return;
    }
    try {
      await changePassword({ currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPasswordMsg({
        tone: 'success',
        text: 'Password updated and other browser sessions signed out.',
      });
    } catch (err) {
      setPasswordMsg({
        tone: 'error',
        text: err?.message || 'Failed to update password.',
      });
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/', { replace: true });
  };

  return (
    <PageTransition>
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
        {/* Header */}
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1
              className="font-display text-4xl font-medium tracking-tight sm:text-5xl"
              style={{ color: 'var(--text)' }}
            >
              Account & login analytics
            </h1>
            <p className="mt-2 text-sm" style={{ color: 'var(--text-muted)' }}>
              {user.email} · Real-time MySQL sync & browser sign-in history
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                syncFromCloud();
                refreshLoginAnalytics();
              }}
              className="inline-flex h-10 items-center gap-2 rounded-xl border px-3.5 text-xs font-medium transition-colors hover:bg-[var(--surface-hover)]"
              style={{
                borderColor: 'var(--border-gold)',
                backgroundColor: 'var(--gold-soft)',
                color: 'var(--gold)',
              }}
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${syncState === 'syncing' ? 'animate-spin' : ''}`}
              />
              {syncState === 'syncing'
                ? 'Syncing…'
                : syncState === 'error'
                  ? 'Retry sync'
                  : 'Sync now'}
            </button>

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex h-10 items-center gap-2 rounded-xl border px-4 text-xs font-medium transition-colors hover:bg-[var(--danger-soft)] hover:text-[var(--danger)]"
              style={{
                borderColor: 'var(--border-strong)',
                color: 'var(--text-secondary)',
              }}
            >
              <LogOut className="h-3.5 w-3.5" strokeWidth={1.6} />
              Sign out
            </button>
          </div>
        </div>

        {/* Optional banner if guest sessions remain on this browser */}
        {pendingGuestSessionsCount > 0 && (
          <GlassCard className="mb-6 flex flex-wrap items-center justify-between gap-4 p-5" gold>
            <div className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              Found <strong style={{ color: 'var(--gold)' }}>{pendingGuestSessionsCount}</strong> local guest{' '}
              {pendingGuestSessionsCount === 1 ? 'session' : 'sessions'} on this browser not yet merged into{' '}
              <strong>{user.email}</strong>.
            </div>
            <button
              type="button"
              onClick={() => syncFromCloud({ mergeGuest: true })}
              className="rounded-xl px-4 py-2 text-xs font-medium transition-opacity hover:opacity-90"
              style={{ backgroundColor: 'var(--gold)', color: 'var(--on-gold)' }}
            >
              Merge into my account
            </button>
          </GlassCard>
        )}

        {/* Login Analytics KPI Cards */}
        <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <GlassCard className="p-5">
            <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Total successful logins
            </div>
            <div className="mt-2 font-display text-4xl font-medium tabular-nums" style={{ color: 'var(--gold)' }}>
              {(loginAnalytics?.totalSuccessfulLogins ?? user.loginCount ?? 1).toLocaleString()}
            </div>
            <div className="mt-1 text-[11px]" style={{ color: 'var(--text-muted)' }}>
              Member since {formatFullDate(user.createdAt)}
            </div>
          </GlassCard>

          <GlassCard className="p-5">
            <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Active browsers / devices
            </div>
            <div className="mt-2 font-display text-4xl font-medium tabular-nums" style={{ color: 'var(--text)' }}>
              {loginAnalytics?.activeDevicesCount ?? 1}
            </div>
            <div className="mt-1 text-[11px]" style={{ color: 'var(--text-muted)' }}>
              Signed in with token protection
            </div>
          </GlassCard>

          <GlassCard className="p-5">
            <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Failed login attempts
            </div>
            <div
              className="mt-2 font-display text-4xl font-medium tabular-nums"
              style={{
                color:
                  (loginAnalytics?.failedLoginAttempts || 0) > 0
                    ? 'var(--danger)'
                    : 'var(--text)',
              }}
            >
              {loginAnalytics?.failedLoginAttempts ?? 0}
            </div>
            <div className="mt-1 text-[11px]" style={{ color: 'var(--text-muted)' }}>
              Tracked for account security
            </div>
          </GlassCard>

          <GlassCard className="p-5">
            <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Cloud practice sync
            </div>
            <div className="mt-2 flex items-center gap-2 text-lg font-medium" style={{ color: syncState === 'error' ? 'var(--danger)' : 'var(--text)' }}>
              {syncState === 'error' ? (
                <CloudOff className="h-5 w-5" />
              ) : (
                <Cloud className="h-5 w-5" style={{ color: 'var(--gold)' }} />
              )}
              <span>
                {syncState === 'syncing'
                  ? 'Syncing'
                  : syncState === 'error'
                    ? 'Offline'
                    : 'Synced'}
              </span>
            </div>
            <div className="mt-1 text-[11px] tabular-nums" style={{ color: 'var(--text-muted)' }}>
              {dashboardStats.totalRepetitions.toLocaleString()} reps ·{' '}
              {lastSyncedAt ? formatTimeWithSeconds(lastSyncedAt) : 'Waiting'}
            </div>
          </GlassCard>
        </div>

        {/* Active Devices + Recent Login History */}
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Active Browsers */}
          <GlassCard className="p-6 lg:col-span-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-2xl font-medium" style={{ color: 'var(--text)' }}>
                Active browsers
              </h2>
              {(loginAnalytics?.activeDevices?.length || 0) > 1 && (
                <button
                  type="button"
                  onClick={() => setLogoutOthersConfirm(true)}
                  className="text-xs font-medium transition-opacity hover:opacity-80"
                  style={{ color: 'var(--danger)' }}
                >
                  Sign out others
                </button>
              )}
            </div>
            <p className="mt-1 text-xs" style={{ color: 'var(--text-muted)' }}>
              Sessions currently authorized for {user.email}
            </p>

            <div className="mt-5 divide-y divide-[var(--border)]">
              {(loginAnalytics?.activeDevices || []).map((dev) => {
                const Icon = getDeviceIcon(dev.os);
                return (
                  <div key={dev.deviceId} className="flex items-start gap-3 py-3.5">
                    <div
                      className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border"
                      style={{
                        borderColor: dev.current ? 'var(--border-gold)' : 'var(--border)',
                        backgroundColor: dev.current ? 'var(--gold-soft)' : 'var(--bg-elevated)',
                        color: dev.current ? 'var(--gold)' : 'var(--text-muted)',
                      }}
                    >
                      <Icon className="h-4 w-4" strokeWidth={1.6} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 text-sm font-medium" style={{ color: 'var(--text)' }}>
                        <span>
                          {dev.browser} on {dev.os}
                        </span>
                        {dev.current && (
                          <span
                            className="rounded-full px-2 py-0.5 text-[10px] font-medium"
                            style={{
                              backgroundColor: 'var(--gold-soft)',
                              color: 'var(--gold)',
                            }}
                          >
                            This browser
                          </span>
                        )}
                      </div>
                      <div className="mt-1 text-[11px] tabular-nums" style={{ color: 'var(--text-muted)' }}>
                        Last active: {formatDateTime(dev.lastActiveAt)}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </GlassCard>

          {/* Recent Login History */}
          <GlassCard className="p-6 lg:col-span-7">
            <h2 className="font-display text-2xl font-medium" style={{ color: 'var(--text)' }}>
              Recent login activity
            </h2>
            <p className="mt-1 text-xs" style={{ color: 'var(--text-muted)' }}>
              Latest 25 sign-in events recorded for your account
            </p>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[460px] text-left text-xs">
                <thead>
                  <tr
                    className="border-b"
                    style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}
                  >
                    <th className="pb-2.5 font-normal">Time</th>
                    <th className="pb-2.5 font-normal">Browser & OS</th>
                    <th className="pb-2.5 font-normal">IP</th>
                    <th className="pb-2.5 text-right font-normal">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)] tabular-nums">
                  {(loginAnalytics?.recentLogins || []).map((ev) => (
                    <tr key={ev.id}>
                      <td className="py-3" style={{ color: 'var(--text-secondary)' }}>
                        {formatDateTime(ev.loggedInAt)}
                      </td>
                      <td className="py-3" style={{ color: 'var(--text)' }}>
                        {ev.browser} · {ev.os}
                      </td>
                      <td className="py-3 font-mono" style={{ color: 'var(--text-muted)' }}>
                        {ev.ipAddress || '—'}
                      </td>
                      <td className="py-3 text-right">
                        <span
                          className="inline-flex items-center gap-1.5 font-medium"
                          style={{
                            color:
                              ev.status === 'FAILED'
                                ? 'var(--danger)'
                                : ev.status === 'REGISTER'
                                  ? 'var(--gold)'
                                  : 'var(--success)',
                          }}
                        >
                          <span
                            className="h-1.5 w-1.5 rounded-full"
                            style={{
                              backgroundColor:
                                ev.status === 'FAILED'
                                  ? 'var(--danger)'
                                  : ev.status === 'REGISTER'
                                    ? 'var(--gold)'
                                    : 'var(--success)',
                            }}
                          />
                          {ev.status === 'FAILED'
                            ? 'Failed'
                            : ev.status === 'REGISTER'
                              ? 'Created'
                              : 'Signed in'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </GlassCard>
        </div>

        {/* Profile & Change Password */}
        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <GlassCard className="p-6">
            <h2 className="font-display text-2xl font-medium" style={{ color: 'var(--text)' }}>
              Profile details
            </h2>
            <form onSubmit={handleSaveName} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                  Display name
                </label>
                <input
                  type="text"
                  value={nameDraft}
                  onChange={(e) => setNameDraft(e.target.value)}
                  className="mt-1.5 h-10 w-full rounded-xl border px-3.5 text-sm outline-none focus:border-[var(--gold)]"
                  style={{
                    backgroundColor: 'var(--bg-elevated)',
                    borderColor: 'var(--border-strong)',
                    color: 'var(--text)',
                  }}
                />
              </div>
              <div>
                <label className="block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                  Email address
                </label>
                <input
                  type="email"
                  disabled
                  value={user.email}
                  className="mt-1.5 h-10 w-full rounded-xl border px-3.5 text-sm opacity-70"
                  style={{
                    backgroundColor: 'var(--bg-elevated)',
                    borderColor: 'var(--border)',
                    color: 'var(--text-muted)',
                  }}
                />
              </div>
              {profileMsg && (
                <p className="text-xs" style={{ color: 'var(--gold)' }}>
                  {profileMsg}
                </p>
              )}
              <div className="flex items-center justify-between gap-3">
                <button
                  type="submit"
                  className="h-10 rounded-xl px-5 text-sm font-medium transition-opacity hover:opacity-90"
                  style={{ backgroundColor: 'var(--gold)', color: 'var(--on-gold)' }}
                >
                  Save name
                </button>
                <Link
                  to="/analytics"
                  className="text-xs font-medium transition-colors hover:text-[var(--gold)]"
                  style={{ color: 'var(--text-muted)' }}
                >
                  Open chanting analytics
                </Link>
              </div>
            </form>
          </GlassCard>

          <GlassCard className="p-6">
            <h2 className="font-display text-2xl font-medium" style={{ color: 'var(--text)' }}>
              Change password
            </h2>
            <form onSubmit={handleChangePassword} className="mt-4 space-y-3.5">
              <input
                type="password"
                required
                placeholder="Current password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="h-10 w-full rounded-xl border px-3.5 text-sm outline-none focus:border-[var(--gold)]"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  borderColor: 'var(--border-strong)',
                  color: 'var(--text)',
                }}
              />
              <input
                type="password"
                required
                placeholder="New password (min 6 characters)"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="h-10 w-full rounded-xl border px-3.5 text-sm outline-none focus:border-[var(--gold)]"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  borderColor: 'var(--border-strong)',
                  color: 'var(--text)',
                }}
              />
              <input
                type="password"
                required
                placeholder="Confirm new password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="h-10 w-full rounded-xl border px-3.5 text-sm outline-none focus:border-[var(--gold)]"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  borderColor: 'var(--border-strong)',
                  color: 'var(--text)',
                }}
              />
              {passwordMsg.text && (
                <p
                  className="text-xs"
                  style={{
                    color: passwordMsg.tone === 'error' ? 'var(--danger)' : 'var(--gold)',
                  }}
                >
                  {passwordMsg.text}
                </p>
              )}
              <button
                type="submit"
                className="h-10 rounded-xl border px-5 text-sm font-medium transition-colors hover:bg-[var(--surface-hover)]"
                style={{
                  borderColor: 'var(--border-gold)',
                  backgroundColor: 'var(--gold-soft)',
                  color: 'var(--gold)',
                }}
              >
                Update password
              </button>
            </form>
          </GlassCard>
        </div>
      </div>

      <ConfirmModal
        open={logoutOthersConfirm}
        title="Sign out other browsers?"
        description="Every other active browser or phone signed into this account will be logged out immediately. This browser stays signed in."
        confirmLabel="Sign out others"
        danger
        onCancel={() => setLogoutOthersConfirm(false)}
        onConfirm={async () => {
          await logoutOtherDevices();
          setLogoutOthersConfirm(false);
        }}
      />
    </PageTransition>
  );
}
