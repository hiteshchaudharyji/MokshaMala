import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Check,
  Cloud,
  Download,
  FileJson,
  FileSpreadsheet,
  ShieldCheck,
  Trash2,
  Upload,
  Volume2,
} from 'lucide-react';
import PageTransition from '../components/layout/PageTransition';
import ConfirmModal from '../components/ui/ConfirmModal';
import GlassCard from '../components/ui/GlassCard';
import { BEADS_PER_MALA, MANTRAS, PRESET_GOALS } from '../constants/mantras';
import { THEMES } from '../constants/themes';
import { useAuth } from '../context/AuthContext';
import { usePractice } from '../context/PracticeContext';
import { exportBackupJson, exportSessionsCsv } from '../services/exportService';
import { storageService } from '../services/storageService';
import { audioEngine } from '../utils/audioEngine';
import { isVibrationSupported } from '../utils/haptics';

function ToggleRow({ label, description, checked, onChange, disabled = false, action }) {
  return (
    <div className="flex items-center justify-between gap-4 py-4">
      <div className="min-w-0">
        <div className="text-sm font-medium" style={{ color: 'var(--text)' }}>
          {label}
        </div>
        <div className="mt-0.5 text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>
          {description}
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-3">
        {action}
        <button
          type="button"
          role="switch"
          aria-checked={checked}
          disabled={disabled}
          onClick={() => onChange(!checked)}
          className="relative h-6 w-11 rounded-full border transition-colors disabled:opacity-40"
          style={{
            backgroundColor: checked ? 'var(--gold)' : 'var(--bg-elevated)',
            borderColor: checked ? 'var(--gold)' : 'var(--border-strong)',
          }}
        >
          <span
            className="absolute top-0.5 h-[18px] w-[18px] rounded-full transition-transform duration-200"
            style={{
              backgroundColor: checked ? 'var(--on-gold)' : 'var(--text-muted)',
              left: checked ? 'calc(100% - 21px)' : '2px',
            }}
          />
        </button>
      </div>
    </div>
  );
}

export default function SettingsPage() {
  const {
    settings,
    sessions,
    syncState,
    updateSettings,
    setSessionMantra,
    restoreBackup,
    clearAllData,
  } = usePractice();
  const { isAuthenticated, user } = useAuth();

  const [customUnit, setCustomUnit] = useState('reps');
  const [customGoalInput, setCustomGoalInput] = useState(String(settings.dailyGoalReps));
  const [goalFeedback, setGoalFeedback] = useState('');
  const [importPreview, setImportPreview] = useState(null);
  const [importError, setImportError] = useState('');
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const fileInputRef = useRef(null);

  const vibrationSupported = isVibrationSupported();

  const handleUnitChange = (nextUnit) => {
    if (nextUnit === customUnit) return;
    const numeric = Number(customGoalInput);
    if (Number.isFinite(numeric) && numeric > 0) {
      const converted =
        nextUnit === 'malas'
          ? Math.max(1, Math.round(numeric / BEADS_PER_MALA))
          : Math.round(numeric * BEADS_PER_MALA);
      setCustomGoalInput(String(converted));
    }
    setCustomUnit(nextUnit);
  };

  const previewGoalReps = (() => {
    const num = Math.floor(Number(customGoalInput));
    if (!Number.isFinite(num) || num <= 0) return null;
    return customUnit === 'malas' ? num * BEADS_PER_MALA : num;
  })();

  const applyCustomGoal = (e) => {
    e.preventDefault();
    const num = Math.floor(Number(customGoalInput));
    if (!Number.isFinite(num) || num <= 0) {
      setGoalFeedback('Enter a positive whole number.');
      return;
    }
    const targetReps = customUnit === 'malas' ? num * BEADS_PER_MALA : num;
    if (targetReps > 108000) {
      setGoalFeedback('Maximum daily goal is 108,000 repetitions.');
      return;
    }
    updateSettings({ dailyGoalReps: targetReps });
    setGoalFeedback(`Daily goal saved: ${targetReps.toLocaleString()} repetitions`);
    setTimeout(() => setGoalFeedback(''), 3000);
  };

  const handleFileChange = async (e) => {
    setImportError('');
    setImportPreview(null);
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = storageService.parseBackupJson(text);
      setImportPreview({ ...parsed, fileName: file.name });
    } catch (err) {
      setImportError(err?.message || 'Unable to parse the selected JSON backup.');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <PageTransition>
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
        <div className="mb-8">
          <h1
            className="font-display text-4xl font-medium tracking-tight sm:text-5xl"
            style={{ color: 'var(--text)' }}
          >
            Settings
          </h1>
          <p className="mt-2 text-sm" style={{ color: 'var(--text-muted)' }}>
            Personalize your chanting profile, daily target, sensory feedback, and local backups
          </p>
        </div>

        <div className="space-y-6">
          {/* Cross-Browser Account Sync */}
          <GlassCard className="flex flex-wrap items-center justify-between gap-4 p-6 sm:p-7" gold={isAuthenticated}>
            <div className="flex items-start gap-3.5">
              <div
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border"
                style={{
                  borderColor: 'var(--border-gold)',
                  backgroundColor: 'var(--gold-soft)',
                  color: 'var(--gold)',
                }}
              >
                {isAuthenticated ? (
                  <Cloud className="h-4 w-4" strokeWidth={1.6} />
                ) : (
                  <ShieldCheck className="h-4 w-4" strokeWidth={1.6} />
                )}
              </div>
              <div>
                <h2 className="font-display text-2xl font-medium" style={{ color: 'var(--text)' }}>
                  {isAuthenticated ? 'Cloud account connected' : 'Sync across any browser'}
                </h2>
                <p className="mt-0.5 text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                  {isAuthenticated && user
                    ? `Signed in as ${user.email} (${syncState === 'error' ? 'server offline' : 'auto-syncing to MySQL'}). View browser sessions and login analytics.`
                    : 'Sign in with your email and password to access your mala count, history, and analytics from any browser or device.'}
                </p>
              </div>
            </div>
            <Link
              to={isAuthenticated ? '/account' : '/login'}
              className="rounded-xl px-4 py-2 text-xs font-medium transition-opacity hover:opacity-90"
              style={{ backgroundColor: 'var(--gold)', color: 'var(--on-gold)' }}
            >
              {isAuthenticated ? 'Login analytics' : 'Sign in / Register'}
            </Link>
          </GlassCard>

          {/* Profile & Default Mantra */}
          <GlassCard className="p-6 sm:p-7">
            <h2 className="font-display text-2xl font-medium" style={{ color: 'var(--text)' }}>
              Profile & mantra
            </h2>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="profile-name"
                  className="block text-xs font-medium"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  Display name
                </label>
                <input
                  id="profile-name"
                  type="text"
                  value={settings.displayName}
                  onChange={(e) => updateSettings({ displayName: e.target.value })}
                  className="mt-2 h-10 w-full rounded-xl border px-3.5 text-sm outline-none focus:border-[var(--gold)]"
                  style={{
                    backgroundColor: 'var(--bg-elevated)',
                    borderColor: 'var(--border-strong)',
                    color: 'var(--text)',
                  }}
                />
              </div>

              <div>
                <label
                  htmlFor="default-mantra"
                  className="block text-xs font-medium"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  Default mantra
                </label>
                <select
                  id="default-mantra"
                  value={settings.defaultMantraId}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    updateSettings({ defaultMantraId: nextId });
                    setSessionMantra(nextId, settings.customMantraName);
                  }}
                  className="mt-2 h-10 w-full rounded-xl border px-3.5 text-sm outline-none focus:border-[var(--gold)]"
                  style={{
                    backgroundColor: 'var(--bg-elevated)',
                    borderColor: 'var(--border-strong)',
                    color: 'var(--text)',
                  }}
                >
                  {MANTRAS.map((m) => (
                    <option key={m.id} value={m.id} style={{ backgroundColor: 'var(--surface)', color: 'var(--text)' }}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {settings.defaultMantraId === 'custom' && (
              <div className="mt-4">
                <label
                  htmlFor="custom-mantra-name"
                  className="block text-xs font-medium"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  Custom mantra text
                </label>
                <input
                  id="custom-mantra-name"
                  type="text"
                  value={settings.customMantraName}
                  onChange={(e) => {
                    updateSettings({ customMantraName: e.target.value });
                    setSessionMantra('custom', e.target.value);
                  }}
                  placeholder="Enter your mantra"
                  className="mt-2 h-10 w-full rounded-xl border px-3.5 text-sm outline-none focus:border-[var(--gold)]"
                  style={{
                    backgroundColor: 'var(--bg-elevated)',
                    borderColor: 'var(--border-strong)',
                    color: 'var(--text)',
                  }}
                />
              </div>
            )}
          </GlassCard>

          {/* Daily Goal System */}
          <GlassCard className="p-6 sm:p-7">
            <h2 className="font-display text-2xl font-medium" style={{ color: 'var(--text)' }}>
              Daily chanting goal
            </h2>
            <p className="mt-1 text-xs" style={{ color: 'var(--text-muted)' }}>
              Current target:{' '}
              <span className="font-mono font-medium tabular-nums" style={{ color: 'var(--gold)' }}>
                {settings.dailyGoalReps.toLocaleString()} repetitions
              </span>{' '}
              ({(settings.dailyGoalReps / BEADS_PER_MALA).toFixed(settings.dailyGoalReps % 108 === 0 ? 0 : 1)} malas)
            </p>

            <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
              {PRESET_GOALS.map((g) => {
                const active = settings.dailyGoalReps === g.reps;
                return (
                  <button
                    key={g.reps}
                    type="button"
                    onClick={() => {
                      updateSettings({ dailyGoalReps: g.reps });
                      setCustomGoalInput(String(customUnit === 'malas' ? g.malas : g.reps));
                      setGoalFeedback(`Daily goal saved: ${g.reps.toLocaleString()} repetitions`);
                      setTimeout(() => setGoalFeedback(''), 2500);
                    }}
                    className="rounded-xl border p-3.5 text-left transition-colors"
                    style={{
                      borderColor: active ? 'var(--gold)' : 'var(--border)',
                      backgroundColor: active ? 'var(--gold-soft)' : 'var(--bg-elevated)',
                    }}
                  >
                    <div className="text-sm font-medium" style={{ color: active ? 'var(--gold)' : 'var(--text)' }}>
                      {g.label}
                    </div>
                    <div className="mt-0.5 font-mono text-xs tabular-nums" style={{ color: 'var(--text-muted)' }}>
                      {g.reps} reps
                    </div>
                  </button>
                );
              })}
            </div>

            <form onSubmit={applyCustomGoal} className="mt-5 flex flex-wrap items-end gap-3">
              <div className="min-w-[140px] flex-1">
                <label
                  htmlFor="custom-goal-input"
                  className="block text-xs font-medium"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  Custom target
                </label>
                <input
                  id="custom-goal-input"
                  type="number"
                  min={1}
                  max={108000}
                  value={customGoalInput}
                  onChange={(e) => setCustomGoalInput(e.target.value)}
                  className="mt-2 h-10 w-full rounded-xl border px-3.5 font-mono text-sm tabular-nums outline-none focus:border-[var(--gold)]"
                  style={{
                    backgroundColor: 'var(--bg-elevated)',
                    borderColor: 'var(--border-strong)',
                    color: 'var(--text)',
                  }}
                />
              </div>

              <select
                aria-label="Custom goal unit"
                value={customUnit}
                onChange={(e) => handleUnitChange(e.target.value)}
                className="h-10 rounded-xl border px-3 text-sm outline-none focus:border-[var(--gold)]"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  borderColor: 'var(--border-strong)',
                  color: 'var(--text)',
                }}
              >
                <option value="reps" style={{ backgroundColor: 'var(--surface)', color: 'var(--text)' }}>Repetitions</option>
                <option value="malas" style={{ backgroundColor: 'var(--surface)', color: 'var(--text)' }}>Malas (×108)</option>
              </select>

              <button
                type="submit"
                className="h-10 rounded-xl px-5 text-sm font-medium transition-opacity hover:opacity-90"
                style={{ backgroundColor: 'var(--gold)', color: 'var(--on-gold)' }}
              >
                Apply goal
              </button>
            </form>
            {previewGoalReps !== null && !goalFeedback && (
              <p className="mt-2 text-xs tabular-nums" style={{ color: 'var(--text-muted)' }}>
                Preview: {previewGoalReps.toLocaleString()} repetitions ({(previewGoalReps / BEADS_PER_MALA).toFixed(previewGoalReps % BEADS_PER_MALA === 0 ? 0 : 1)} malas)
              </p>
            )}
            {goalFeedback && (
              <p className="mt-2.5 text-xs" style={{ color: 'var(--gold)' }}>
                {goalFeedback}
              </p>
            )}
          </GlassCard>

          {/* Background & Color Theme Gallery */}
          <GlassCard className="p-6 sm:p-7">
            <h2 className="font-display text-2xl font-medium" style={{ color: 'var(--text)' }}>
              Background & color themes
            </h2>
            <p className="mt-1 text-xs" style={{ color: 'var(--text-muted)' }}>
              Choose the sanctuary palette that matches your mood. Syncs automatically when signed in.
            </p>
            <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {THEMES.map((theme) => {
                const active = settings.theme === theme.id;
                return (
                  <button
                    key={theme.id}
                    type="button"
                    onClick={() => updateSettings({ theme: theme.id })}
                    className="group relative flex flex-col gap-3 rounded-2xl border p-4 text-left transition-[border-color,background-color] duration-200 hover:border-[var(--border-gold)]"
                    style={{
                      borderColor: active ? 'var(--gold)' : 'var(--border)',
                      backgroundColor: active ? 'var(--gold-soft)' : 'var(--bg-elevated)',
                    }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="flex h-7 w-full max-w-[140px] overflow-hidden rounded-lg border"
                        style={{ borderColor: 'var(--border-strong)' }}
                      >
                        {theme.swatches.map((hex) => (
                          <span
                            key={hex}
                            className="h-full flex-1"
                            style={{ backgroundColor: hex }}
                          />
                        ))}
                      </span>
                      {active && (
                        <span
                          className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full"
                          style={{
                            backgroundColor: 'var(--gold)',
                            color: 'var(--on-gold)',
                          }}
                        >
                          <Check className="h-3 w-3" strokeWidth={2.2} />
                        </span>
                      )}
                    </div>
                    <div>
                      <div
                        className="text-sm font-medium"
                        style={{ color: active ? 'var(--gold)' : 'var(--text)' }}
                      >
                        {theme.name}
                      </div>
                      <div className="mt-0.5 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                        {theme.subtitle}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </GlassCard>

          {/* Preferences */}
          <GlassCard className="p-6 sm:p-7">
            <h2 className="font-display text-2xl font-medium" style={{ color: 'var(--text)' }}>
              Experience & sensory feedback
            </h2>
            <div className="mt-3 divide-y divide-[var(--border)]">

              <ToggleRow
                label="Sound effects"
                description="Gentle synthesized Rudraksha bead click and singing-bowl chord at 108"
                checked={settings.soundEnabled}
                onChange={(checked) => updateSettings({ soundEnabled: checked })}
                action={
                  <button
                    type="button"
                    onClick={() => audioEngine.playMalaComplete()}
                    className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs transition-colors hover:bg-[var(--surface-hover)]"
                    style={{
                      borderColor: 'var(--border-strong)',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    <Volume2 className="h-3.5 w-3.5" strokeWidth={1.6} />
                    Preview
                  </button>
                }
              />

              <ToggleRow
                label="Haptic feedback"
                description={
                  vibrationSupported
                    ? 'Subtle vibration pulse on supported mobile devices with every bead counted'
                    : 'This browser does not expose the Vibration API; preference is saved for mobile use'
                }
                checked={settings.hapticsEnabled}
                onChange={(checked) => updateSettings({ hapticsEnabled: checked })}
              />

              <ToggleRow
                label="Ambient golden particles"
                description="Slow floating dust motes and soft spark bursts when advancing beads"
                checked={settings.particlesEnabled}
                onChange={(checked) => updateSettings({ particlesEnabled: checked })}
              />

              <ToggleRow
                label="Display Sanskrit script"
                description="Show Devanagari script beneath the live count inside the mala ring"
                checked={settings.showTransliteration}
                onChange={(checked) => updateSettings({ showTransliteration: checked })}
              />
            </div>
          </GlassCard>

          {/* Keyboard Shortcuts */}
          <GlassCard className="p-6 sm:p-7">
            <h2 className="font-display text-2xl font-medium" style={{ color: 'var(--text)' }}>
              Keyboard shortcuts
            </h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {[
                { key: 'Space / Enter', desc: 'Advance one bead' },
                { key: 'Z / Backspace', desc: 'Undo last bead' },
                { key: 'P', desc: 'Pause or resume timer' },
                { key: 'F', desc: 'Toggle fullscreen mode (Counter page)' },
                { key: 'R', desc: 'Request reset for current mala' },
              ].map((s) => (
                <div
                  key={s.key}
                  className="flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs"
                  style={{
                    borderColor: 'var(--border)',
                    backgroundColor: 'var(--bg-elevated)',
                  }}
                >
                  <span style={{ color: 'var(--text-secondary)' }}>{s.desc}</span>
                  <span className="keycap">{s.key}</span>
                </div>
              ))}
            </div>
          </GlassCard>

          {/* Data Management & Backup */}
          <GlassCard className="p-6 sm:p-7">
            <h2 className="font-display text-2xl font-medium" style={{ color: 'var(--text)' }}>
              Data backup & restore
            </h2>
            <p className="mt-1 text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>
              {sessions.length} saved {sessions.length === 1 ? 'session' : 'sessions'} currently stored in your browser. Export regularly for safekeeping.
            </p>

            <div className="mt-5 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => exportBackupJson({ settings, sessions })}
                className="inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-medium transition-colors hover:bg-[var(--surface-hover)]"
                style={{
                  borderColor: 'var(--border-gold)',
                  backgroundColor: 'var(--gold-soft)',
                  color: 'var(--gold)',
                }}
              >
                <FileJson className="h-4 w-4" strokeWidth={1.6} />
                Export JSON backup
              </button>

              <button
                type="button"
                onClick={() => exportSessionsCsv(sessions)}
                disabled={sessions.length === 0}
                className="inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-medium transition-colors hover:bg-[var(--surface-hover)] disabled:cursor-not-allowed disabled:opacity-40"
                style={{
                  borderColor: 'var(--border-strong)',
                  color: 'var(--text-secondary)',
                }}
              >
                <FileSpreadsheet className="h-4 w-4" strokeWidth={1.6} />
                Export CSV
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-medium transition-colors hover:bg-[var(--surface-hover)]"
                style={{
                  borderColor: 'var(--border-strong)',
                  color: 'var(--text-secondary)',
                }}
              >
                <Upload className="h-4 w-4" strokeWidth={1.6} />
                Restore JSON
              </button>

              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                className="hidden"
                onChange={handleFileChange}
              />
            </div>

            {importError && (
              <p className="mt-3 text-xs" style={{ color: 'var(--danger)' }}>
                {importError}
              </p>
            )}

            {importPreview && (
              <div
                className="mt-4 rounded-xl border p-4"
                style={{
                  borderColor: 'var(--border-gold)',
                  backgroundColor: 'var(--bg-elevated)',
                }}
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="text-sm font-medium" style={{ color: 'var(--text)' }}>
                      Ready to restore: {importPreview.fileName}
                    </div>
                    <p className="mt-1 text-xs tabular-nums" style={{ color: 'var(--text-muted)' }}>
                      {importPreview.sessions.length} sessions ·{' '}
                      {importPreview.totalRepetitions.toLocaleString()} repetitions ·{' '}
                      {importPreview.totalMalas} malas
                    </p>
                  </div>
                  <Download className="h-4 w-4 shrink-0" style={{ color: 'var(--gold)' }} />
                </div>
                <div className="mt-4 flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      restoreBackup(importPreview, 'merge');
                      setImportPreview(null);
                    }}
                    className="rounded-xl px-4 py-2 text-xs font-medium transition-opacity hover:opacity-90"
                    style={{ backgroundColor: 'var(--gold)', color: 'var(--on-gold)' }}
                  >
                    Merge with existing
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      restoreBackup(importPreview, 'replace');
                      setImportPreview(null);
                    }}
                    className="rounded-xl border px-4 py-2 text-xs font-medium transition-colors hover:bg-[var(--surface-hover)]"
                    style={{
                      borderColor: 'var(--border-strong)',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    Replace all data
                  </button>
                  <button
                    type="button"
                    onClick={() => setImportPreview(null)}
                    className="px-3 py-2 text-xs"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}

            <div className="mt-6 border-t pt-5" style={{ borderColor: 'var(--border)' }}>
              <button
                type="button"
                onClick={() => setConfirmClearOpen(true)}
                className="inline-flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium transition-colors hover:bg-[var(--danger-soft)]"
                style={{ color: 'var(--danger)' }}
              >
                <Trash2 className="h-3.5 w-3.5" strokeWidth={1.6} />
                Clear all saved data
              </button>
            </div>
          </GlassCard>
        </div>
      </div>

      <ConfirmModal
        open={confirmClearOpen}
        title="Clear all saved data?"
        description="This will permanently erase every session record, active count, streak, and preference stored in this browser. Export a JSON backup first if you want to keep your history."
        confirmLabel="Erase everything"
        danger
        onCancel={() => setConfirmClearOpen(false)}
        onConfirm={() => {
          clearAllData();
          setConfirmClearOpen(false);
        }}
      />
    </PageTransition>
  );
}
