import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  Save,
  Smartphone,
  Undo2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import SacredMandala from '../components/ambient/SacredMandala';
import PageTransition from '../components/layout/PageTransition';
import MalaCompletionOverlay from '../components/mala/MalaCompletionOverlay';
import RudrakshaMala from '../components/mala/RudrakshaMala';
import ConfirmModal from '../components/ui/ConfirmModal';
import { MANTRAS } from '../constants/mantras';
import { getThemeMeta } from '../constants/themes';
import { usePractice } from '../context/PracticeContext';
import { useFullscreen } from '../hooks/useFullscreen';
import { useKeyboardShortcuts } from '../hooks/useKeyboardShortcuts';
import { formatTimerClock } from '../utils/formatUtils';
import { isVibrationSupported } from '../utils/haptics';

export default function CounterPage() {
  const {
    settings,
    activeSession,
    activeMantra,
    liveElapsedMs,
    dashboardStats,
    malaEventKey,
    lastCountEvent,
    incrementBead,
    undoBead,
    togglePause,
    resetCurrentMala,
    startAnotherMala,
    finishSession,
    setSessionMantra,
    updateSettings,
  } = usePractice();

  const { isFullscreen, toggleFullscreen } = useFullscreen();
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [finishModalOpen, setFinishModalOpen] = useState(false);
  const [noteDraft, setNoteDraft] = useState('');

  const isRunning = activeSession.status === 'running';
  const isPaused = activeSession.status === 'paused';
  const isMalaComplete = activeSession.status === 'completed_mala';
  const hasActiveProgress =
    activeSession.currentBeadCount > 0 || activeSession.totalRepetitions > 0;
  const vibrationAvailable = isVibrationSupported();

  const shortcuts = useMemo(
    () => ({
      onCount: incrementBead,
      onUndo: undoBead,
      onTogglePause: togglePause,
      onToggleFullscreen: toggleFullscreen,
      onRequestReset: () => {
        if (hasActiveProgress) setConfirmResetOpen(true);
      },
    }),
    [incrementBead, undoBead, togglePause, toggleFullscreen, hasActiveProgress]
  );

  useKeyboardShortcuts(shortcuts, !confirmResetOpen && !finishModalOpen && !isMalaComplete);

  const handleSaveSession = () => {
    finishSession(noteDraft);
    setNoteDraft('');
    setFinishModalOpen(false);
  };

  return (
    <PageTransition>
      <div
        className={`sanctuary-atmosphere relative flex flex-col ${
          isFullscreen
            ? 'fixed inset-0 z-40 h-svh w-screen overflow-y-auto px-4 py-4'
            : 'min-h-[calc(100svh-4rem)] px-4 pb-10 pt-5 sm:px-6 lg:px-8'
        }`}
        style={isFullscreen ? { backgroundColor: 'var(--bg)' } : undefined}
      >
        {/* Top focused toolbar */}
        <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <label htmlFor="counter-mantra-select" className="sr-only">
              Select mantra
            </label>
            <select
              id="counter-mantra-select"
              value={activeSession.mantraId}
              onChange={(e) => setSessionMantra(e.target.value, activeSession.customMantraName)}
              className="h-9 rounded-xl border px-3 text-sm outline-none transition-colors focus:border-[var(--gold)]"
              style={{
                backgroundColor: 'var(--surface-soft)',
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

            {activeSession.mantraId === 'custom' && (
              <input
                type="text"
                value={activeSession.customMantraName}
                onChange={(e) => setSessionMantra('custom', e.target.value)}
                placeholder="Enter custom mantra"
                className="h-9 w-48 rounded-xl border px-3 text-sm outline-none focus:border-[var(--gold)]"
                style={{
                  backgroundColor: 'var(--surface-soft)',
                  borderColor: 'var(--border-strong)',
                  color: 'var(--text)',
                }}
              />
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => updateSettings({ soundEnabled: !settings.soundEnabled })}
              aria-label={settings.soundEnabled ? 'Mute sound' : 'Enable sound'}
              title={settings.soundEnabled ? 'Sound on' : 'Sound muted'}
              className="flex h-9 w-9 items-center justify-center rounded-xl border transition-colors hover:bg-[var(--surface-hover)]"
              style={{
                borderColor: 'var(--border-strong)',
                backgroundColor: 'var(--surface-soft)',
                color: settings.soundEnabled ? 'var(--gold)' : 'var(--text-muted)',
              }}
            >
              {settings.soundEnabled ? (
                <Volume2 className="h-4 w-4" strokeWidth={1.6} />
              ) : (
                <VolumeX className="h-4 w-4" strokeWidth={1.6} />
              )}
            </button>

            <button
              type="button"
              onClick={() => updateSettings({ hapticsEnabled: !settings.hapticsEnabled })}
              aria-label={settings.hapticsEnabled ? 'Disable vibration feedback' : 'Enable vibration feedback'}
              title={
                vibrationAvailable
                  ? settings.hapticsEnabled
                    ? 'Haptics on'
                    : 'Haptics off'
                  : 'Vibration not supported on this device'
              }
              className="flex h-9 w-9 items-center justify-center rounded-xl border transition-colors hover:bg-[var(--surface-hover)]"
              style={{
                borderColor: 'var(--border-strong)',
                backgroundColor: 'var(--surface-soft)',
                color: settings.hapticsEnabled && vibrationAvailable ? 'var(--gold)' : 'var(--text-muted)',
              }}
            >
              <Smartphone className="h-4 w-4" strokeWidth={1.6} />
            </button>

            <button
              type="button"
              onClick={toggleFullscreen}
              aria-label={isFullscreen ? 'Exit fullscreen meditation mode' : 'Enter fullscreen meditation mode'}
              title="Fullscreen mode (F)"
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border px-3 text-xs font-medium transition-colors hover:bg-[var(--surface-hover)]"
              style={{
                borderColor: isFullscreen ? 'var(--border-gold)' : 'var(--border-strong)',
                backgroundColor: isFullscreen ? 'var(--gold-soft)' : 'var(--surface-soft)',
                color: isFullscreen ? 'var(--gold)' : 'var(--text-secondary)',
              }}
            >
              {isFullscreen ? (
                <>
                  <Minimize2 className="h-3.5 w-3.5" strokeWidth={1.6} />
                  <span className="hidden sm:inline">Exit focus</span>
                </>
              ) : (
                <>
                  <Maximize2 className="h-3.5 w-3.5" strokeWidth={1.6} />
                  <span className="hidden sm:inline">Fullscreen</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Center immersive Rudraksha mala */}
        <div className="relative mx-auto flex w-full max-w-4xl flex-1 flex-col items-center justify-center py-6">
          <div className="pointer-events-none absolute left-1/2 top-1/2 w-[560px] max-w-[96vw] -translate-x-1/2 -translate-y-1/2 sm:w-[700px]">
            <SacredMandala opacity={getThemeMeta(settings.theme).isDark ? 0.09 : 0.1} />
          </div>

          {/* Live session status ribbon */}
          <div className="relative z-10 mb-5 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs tabular-nums">
            <span style={{ color: 'var(--text-muted)' }}>
              Session total:{' '}
              <strong className="font-mono font-medium" style={{ color: 'var(--text)' }}>
                {activeSession.totalRepetitions.toLocaleString()}
              </strong>
            </span>
            <span style={{ color: 'var(--text-muted)' }}>
              Malas:{' '}
              <strong className="font-mono font-medium" style={{ color: 'var(--gold)' }}>
                {activeSession.completedMalas}
              </strong>
            </span>
            <span style={{ color: 'var(--text-muted)' }}>
              Timer:{' '}
              <strong className="font-mono font-medium" style={{ color: 'var(--text)' }}>
                {formatTimerClock(liveElapsedMs)}
              </strong>
            </span>
            <span style={{ color: 'var(--text-muted)' }}>
              Today:{' '}
              <strong className="font-mono font-medium" style={{ color: 'var(--text)' }}>
                {dashboardStats.todayReps.toLocaleString()} / {dashboardStats.dailyGoalReps.toLocaleString()}
              </strong>
            </span>
          </div>

          <div className="relative z-10 w-full">
            <RudrakshaMala
              count={activeSession.currentBeadCount}
              status={activeSession.status}
              completedMalas={activeSession.completedMalas}
              elapsedMs={liveElapsedMs}
              mantraName={activeMantra.displayName}
              mantraScript={activeMantra.script}
              showTransliteration={settings.showTransliteration}
              lastCountSeq={lastCountEvent.seq}
              malaEventKey={malaEventKey}
              onCount={incrementBead}
              theme={settings.theme}
            />
          </div>

          {/* Action Controls */}
          <div className="relative z-10 mt-7 flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={undoBead}
              disabled={activeSession.currentBeadCount <= 0}
              className="inline-flex h-11 items-center gap-2 rounded-xl border px-4 text-sm transition-colors hover:bg-[var(--surface-hover)] disabled:cursor-not-allowed disabled:opacity-40"
              style={{
                borderColor: 'var(--border-strong)',
                backgroundColor: 'var(--surface-soft)',
                color: 'var(--text-secondary)',
              }}
            >
              <Undo2 className="h-4 w-4" strokeWidth={1.6} />
              Undo
            </button>

            <button
              type="button"
              onClick={togglePause}
              disabled={activeSession.status === 'idle' || isMalaComplete}
              className="inline-flex h-11 items-center gap-2 rounded-xl border px-5 text-sm font-medium transition-colors hover:bg-[var(--surface-hover)] disabled:cursor-not-allowed disabled:opacity-40"
              style={{
                borderColor: isPaused ? 'var(--border-gold)' : 'var(--border-strong)',
                backgroundColor: isPaused ? 'var(--gold-soft)' : 'var(--surface-soft)',
                color: isPaused ? 'var(--gold)' : 'var(--text)',
              }}
            >
              {isRunning ? (
                <>
                  <Pause className="h-4 w-4" strokeWidth={1.6} />
                  Pause
                </>
              ) : (
                <>
                  <Play className="h-4 w-4" strokeWidth={1.6} />
                  {isPaused ? 'Resume' : 'Pause'}
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setConfirmResetOpen(true)}
              disabled={!hasActiveProgress}
              className="inline-flex h-11 items-center gap-2 rounded-xl border px-4 text-sm transition-colors hover:bg-[var(--surface-hover)] disabled:cursor-not-allowed disabled:opacity-40"
              style={{
                borderColor: 'var(--border-strong)',
                backgroundColor: 'var(--surface-soft)',
                color: 'var(--text-secondary)',
              }}
            >
              <RotateCcw className="h-4 w-4" strokeWidth={1.6} />
              Reset
            </button>

            <button
              type="button"
              onClick={() => setFinishModalOpen(true)}
              disabled={activeSession.totalRepetitions <= 0}
              className="inline-flex h-11 items-center gap-2 rounded-xl px-5 text-sm font-medium transition-[opacity,transform] hover:opacity-90 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-35"
              style={{ backgroundColor: 'var(--gold)', color: 'var(--on-gold)' }}
            >
              <Save className="h-4 w-4" strokeWidth={1.7} />
              Finish session
            </button>
          </div>

          {/* Subtle keyboard hints on desktop */}
          <div
            className="relative z-10 mt-7 hidden flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[11px] sm:flex"
            style={{ color: 'var(--text-muted)' }}
          >
            <span className="inline-flex items-center gap-1.5">
              <span className="keycap">Space</span> Count
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="keycap">Z</span> Undo
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="keycap">P</span> Pause
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="keycap">F</span> Fullscreen
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="keycap">R</span> Reset
            </span>
          </div>
        </div>
      </div>

      {/* 108/108 Completion Celebration */}
      <MalaCompletionOverlay
        open={isMalaComplete}
        completedMalas={activeSession.completedMalas}
        sessionReps={activeSession.totalRepetitions}
        elapsedMs={liveElapsedMs}
        mantraName={activeMantra.displayName}
        onStartAnother={startAnotherMala}
        onFinishSession={() => setFinishModalOpen(true)}
        onUndoLast={undoBead}
      />

      {/* Reset confirmation modal */}
      <ConfirmModal
        open={confirmResetOpen}
        title="Reset current mala?"
        description={
          activeSession.completedMalas > 0
            ? `Your ${activeSession.completedMalas} completed ${
                activeSession.completedMalas === 1 ? 'mala' : 'malas'
              } in this session remain saved. Only the current ring (${
                activeSession.currentBeadCount
              } / 108) resets to 0.`
            : `Clear the current count of ${activeSession.currentBeadCount} / 108 without adding it to history?`
        }
        confirmLabel="Reset count"
        danger
        onCancel={() => setConfirmResetOpen(false)}
        onConfirm={() => {
          resetCurrentMala();
          setConfirmResetOpen(false);
        }}
      />

      {/* Finish session modal with optional reflection note */}
      <AnimatePresence>
        {finishModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
            onClick={() => setFinishModalOpen(false)}
            role="dialog"
            aria-modal="true"
          >
            <motion.div
              initial={{ opacity: 0, y: 12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.98 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-2xl border p-6"
              style={{
                backgroundColor: 'var(--surface)',
                borderColor: 'var(--border-strong)',
                boxShadow: 'var(--shadow-modal)',
              }}
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="font-display text-2xl font-medium" style={{ color: 'var(--text)' }}>
                    Save session
                  </h2>
                  <p className="mt-1 text-xs tabular-nums" style={{ color: 'var(--text-muted)' }}>
                    {activeSession.totalRepetitions.toLocaleString()} repetitions ·{' '}
                    {activeSession.completedMalas}{' '}
                    {activeSession.completedMalas === 1 ? 'mala' : 'malas'} ·{' '}
                    {formatTimerClock(liveElapsedMs)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setFinishModalOpen(false)}
                  aria-label="Close"
                  className="rounded-lg p-1.5 hover:bg-[var(--surface-hover)]"
                  style={{ color: 'var(--text-muted)' }}
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-5">
                <label
                  htmlFor="finish-session-note"
                  className="block text-xs font-medium"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  Optional reflection note
                </label>
                <textarea
                  id="finish-session-note"
                  rows={3}
                  value={noteDraft}
                  onChange={(e) => setNoteDraft(e.target.value)}
                  placeholder="How did this sitting feel?"
                  className="mt-2 w-full resize-none rounded-xl border px-3.5 py-2.5 text-sm outline-none focus:border-[var(--gold)]"
                  style={{
                    backgroundColor: 'var(--bg-elevated)',
                    borderColor: 'var(--border-strong)',
                    color: 'var(--text)',
                  }}
                />
              </div>

              <div className="mt-6 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setFinishModalOpen(false)}
                  className="rounded-xl border px-4 py-2 text-sm font-medium hover:bg-[var(--surface-hover)]"
                  style={{
                    borderColor: 'var(--border-strong)',
                    color: 'var(--text-secondary)',
                  }}
                >
                  Keep chanting
                </button>
                <button
                  type="button"
                  onClick={handleSaveSession}
                  className="rounded-xl px-4 py-2 text-sm font-medium transition-opacity hover:opacity-90"
                  style={{ backgroundColor: 'var(--gold)', color: 'var(--on-gold)' }}
                >
                  Save to history
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </PageTransition>
  );
}
