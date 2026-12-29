import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  Clock,
  LayoutGrid,
  Maximize2,
  Pause,
  Play,
  RotateCcw,
  Save,
  Undo2,
} from 'lucide-react';
import SacredMandala from '../components/ambient/SacredMandala';
import PageTransition from '../components/layout/PageTransition';
import MalaCompletionOverlay from '../components/mala/MalaCompletionOverlay';
import RudrakshaMala from '../components/mala/RudrakshaMala';
import AnimatedNumber from '../components/ui/AnimatedNumber';
import ConfirmModal from '../components/ui/ConfirmModal';
import GlassCard from '../components/ui/GlassCard';
import ProgressRing from '../components/ui/ProgressRing';
import { BEADS_PER_MALA, PRESET_GOALS } from '../constants/mantras';
import { getThemeMeta } from '../constants/themes';
import { usePractice } from '../context/PracticeContext';
import { useKeyboardShortcuts } from '../hooks/useKeyboardShortcuts';
import { animateEntrance, gsap, registerScrollReveals } from '../utils/animations';
import { formatFullDate, formatTime } from '../utils/dateUtils';
import { formatDuration, formatHoursCompact } from '../utils/formatUtils';

export default function HomePage() {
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
    updateSettings,
  } = usePractice();

  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [confirmFinishOpen, setConfirmFinishOpen] = useState(false);
  const containerRef = useRef(null);

  const isRunning = activeSession.status === 'running';
  const isPaused = activeSession.status === 'paused';
  const isMalaComplete = activeSession.status === 'completed_mala';
  const hasActiveProgress =
    activeSession.currentBeadCount > 0 || activeSession.totalRepetitions > 0;

  const shortcuts = useMemo(
    () => ({
      onCount: incrementBead,
      onUndo: undoBead,
      onTogglePause: togglePause,
      onRequestReset: () => {
        if (hasActiveProgress) setConfirmResetOpen(true);
      },
    }),
    [incrementBead, undoBead, togglePause, hasActiveProgress]
  );

  useKeyboardShortcuts(shortcuts, !confirmResetOpen && !confirmFinishOpen && !isMalaComplete);

  // Scoped GSAP hero entrance & scroll-triggered section reveals
  useEffect(() => {
    const ctx = gsap.context(() => {
      animateEntrance('[data-hero-enter]', { y: 16, duration: 0.72, stagger: 0.08 });
      if (containerRef.current) {
        registerScrollReveals(containerRef.current);
      }
    }, containerRef);
    return () => ctx.revert();
  }, []);

  return (
    <PageTransition>
      <div ref={containerRef} className="sanctuary-atmosphere relative overflow-x-clip">
        {/* HERO: Interactive 108-Bead Rudraksha Mala Sanctuary */}
        <section className="relative mx-auto flex min-h-[calc(100svh-4rem)] max-w-7xl flex-col items-center justify-center px-4 pb-12 pt-6 sm:px-6 lg:px-8">
          {/* Subtle rotating sacred mandala behind the mala */}
          <div className="pointer-events-none absolute left-1/2 top-[46%] w-[520px] max-w-[96vw] -translate-x-1/2 -translate-y-1/2 sm:w-[680px]">
            <SacredMandala opacity={getThemeMeta(settings.theme).isDark ? 0.08 : 0.095} />
          </div>

          {/* Quiet mantra heading above mala */}
          <div data-hero-enter className="relative z-10 mb-5 text-center">
            <h1
              className="font-display text-3xl font-medium tracking-tight sm:text-4xl"
              style={{ color: 'var(--text)' }}
            >
              {activeMantra.displayName}
            </h1>
            <p className="mt-1 text-xs sm:text-sm" style={{ color: 'var(--text-muted)' }}>
              {activeMantra.meaning}
            </p>
          </div>

          {/* Centerpiece Interactive 108-Bead Rudraksha Mala */}
          <div data-hero-enter className="relative z-10 w-full">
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
              compact
              theme={settings.theme}
            />
          </div>

          {/* Calm single-row interactive control dock */}
          <div
            data-hero-enter
            className="relative z-10 mt-6 flex flex-wrap items-center justify-center gap-2.5"
          >
            <button
              type="button"
              onClick={undoBead}
              disabled={activeSession.currentBeadCount <= 0}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border px-3.5 text-sm transition-colors hover:bg-[var(--surface-hover)] disabled:cursor-not-allowed disabled:opacity-40"
              style={{
                borderColor: 'var(--border-strong)',
                backgroundColor: 'var(--surface-soft)',
                color: 'var(--text-secondary)',
              }}
              title="Undo last bead (Z)"
            >
              <Undo2 className="h-4 w-4" strokeWidth={1.6} />
              <span>Undo</span>
            </button>

            <button
              type="button"
              onClick={togglePause}
              disabled={activeSession.status === 'idle' || isMalaComplete}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border px-4 text-sm font-medium transition-colors hover:bg-[var(--surface-hover)] disabled:cursor-not-allowed disabled:opacity-40"
              style={{
                borderColor: isPaused ? 'var(--border-gold)' : 'var(--border-strong)',
                backgroundColor: isPaused ? 'var(--gold-soft)' : 'var(--surface-soft)',
                color: isPaused ? 'var(--gold)' : 'var(--text)',
              }}
              title="Pause or resume timer (P)"
            >
              {isRunning ? (
                <>
                  <Pause className="h-4 w-4" strokeWidth={1.6} />
                  <span>Pause</span>
                </>
              ) : (
                <>
                  <Play className="h-4 w-4" strokeWidth={1.6} />
                  <span>{isPaused ? 'Resume' : 'Pause'}</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setConfirmResetOpen(true)}
              disabled={!hasActiveProgress}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border px-3.5 text-sm transition-colors hover:bg-[var(--surface-hover)] disabled:cursor-not-allowed disabled:opacity-40"
              style={{
                borderColor: 'var(--border-strong)',
                backgroundColor: 'var(--surface-soft)',
                color: 'var(--text-secondary)',
              }}
              title="Reset current mala (R)"
            >
              <RotateCcw className="h-4 w-4" strokeWidth={1.6} />
              <span>Reset</span>
            </button>

            {activeSession.totalRepetitions > 0 && (
              <button
                type="button"
                onClick={() => setConfirmFinishOpen(true)}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl px-4 text-sm font-medium transition-[opacity,transform] hover:opacity-90 active:scale-[0.98]"
                style={{
                  backgroundColor: 'var(--gold)',
                  color: 'var(--on-gold)',
                }}
              >
                <Save className="h-4 w-4" strokeWidth={1.7} />
                <span>Finish & save</span>
              </button>
            )}

            <Link
              to="/counter"
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border px-3.5 text-sm transition-colors hover:border-[var(--border-gold)] hover:text-[var(--text)]"
              style={{
                borderColor: 'var(--border)',
                color: 'var(--text-muted)',
              }}
            >
              <Maximize2 className="h-3.5 w-3.5" strokeWidth={1.6} />
              <span>Focus room</span>
            </Link>
          </div>

          {/* Hairline daily goal progress indicator */}
          <div data-hero-enter className="relative z-10 mt-6 w-full max-w-md">
            <div className="mb-2 flex items-center justify-between text-xs tabular-nums">
              <span style={{ color: 'var(--text-muted)' }}>
                Today&apos;s goal
              </span>
              <span style={{ color: 'var(--text-secondary)' }}>
                {dashboardStats.todayReps.toLocaleString()} /{' '}
                {dashboardStats.dailyGoalReps.toLocaleString()} ({dashboardStats.dailyGoalPercent}%)
              </span>
            </div>
            <div
              className="h-1.5 w-full overflow-hidden rounded-full"
              style={{ backgroundColor: 'var(--border-strong)' }}
            >
              <div
                className="h-full rounded-full transition-[width] duration-500 ease-out"
                style={{
                  width: `${dashboardStats.dailyGoalPercent}%`,
                  backgroundColor: 'var(--gold)',
                }}
              />
            </div>
            <div className="mt-2.5 flex items-center justify-center gap-4 text-[11px]" style={{ color: 'var(--text-muted)' }}>
              <span className="hidden items-center gap-1.5 sm:inline-flex">
                <span className="keycap">Space</span> Count
              </span>
              <span className="hidden items-center gap-1.5 sm:inline-flex">
                <span className="keycap">Z</span> Undo
              </span>
              <span className="hidden items-center gap-1.5 sm:inline-flex">
                <span className="keycap">P</span> Pause
              </span>
              <span className="tabular-nums sm:hidden">
                {dashboardStats.dailyGoalRemaining > 0
                  ? `${dashboardStats.dailyGoalRemaining.toLocaleString()} remaining today`
                  : 'Daily goal reached'}
              </span>
            </div>
          </div>
        </section>

        {/* SECTION 2: Live Practice Snapshot (Real saved data) */}
        <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <div data-reveal className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2
                className="font-display text-3xl font-medium tracking-tight sm:text-4xl"
                style={{ color: 'var(--text)' }}
              >
                Your practice at a glance
              </h2>
              <p className="mt-1.5 text-sm" style={{ color: 'var(--text-muted)' }}>
                Calculated live from your saved chanting sessions on this device
              </p>
            </div>
            <Link
              to="/dashboard"
              className="inline-flex items-center gap-1.5 text-sm font-medium transition-opacity hover:opacity-80"
              style={{ color: 'var(--gold)' }}
            >
              Open full scoreboard
              <ArrowRight className="h-4 w-4" strokeWidth={1.6} />
            </Link>
          </div>

          <div data-reveal data-reveal-delay="0.06" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                label: 'Total repetitions',
                value: dashboardStats.totalRepetitions,
                sub: `${dashboardStats.totalSessionsCount} recorded ${
                  dashboardStats.totalSessionsCount === 1 ? 'session' : 'sessions'
                }`,
              },
              {
                label: 'Completed malas',
                value: dashboardStats.totalMalas,
                sub: `${BEADS_PER_MALA} beads each`,
              },
              {
                label: 'Current streak',
                value: dashboardStats.currentStreak,
                suffix: dashboardStats.currentStreak === 1 ? ' day' : ' days',
                sub: `Longest ${dashboardStats.longestStreak} ${
                  dashboardStats.longestStreak === 1 ? 'day' : 'days'
                }`,
              },
              {
                label: 'Time in stillness',
                display: formatHoursCompact(dashboardStats.totalDurationMs),
                sub: `${dashboardStats.activeDaysCount} active ${
                  dashboardStats.activeDaysCount === 1 ? 'day' : 'days'
                }`,
              },
            ].map((stat) => (
              <GlassCard key={stat.label} className="p-6">
                <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  {stat.label}
                </div>
                <div
                  className="mt-3 font-display text-4xl font-medium tracking-tight tabular-nums"
                  style={{ color: 'var(--text)' }}
                >
                  {stat.display ? (
                    stat.display
                  ) : (
                    <AnimatedNumber value={stat.value} suffix={stat.suffix || ''} />
                  )}
                </div>
                <div className="mt-2 text-xs tabular-nums" style={{ color: 'var(--text-muted)' }}>
                  {stat.sub}
                </div>
              </GlassCard>
            ))}
          </div>
        </section>

        {/* SECTION 3: Daily Goal & Recent Sessions */}
        <section className="mx-auto max-w-7xl px-4 pb-16 pt-4 sm:px-6 lg:px-8">
          <div className="grid gap-6 lg:grid-cols-12">
            <GlassCard data-reveal className="p-6 sm:p-8 lg:col-span-5" gold={dashboardStats.isDailyGoalMet}>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3 className="font-display text-2xl font-medium" style={{ color: 'var(--text)' }}>
                    Daily chanting target
                  </h3>
                  <p className="mt-1 text-xs" style={{ color: 'var(--text-muted)' }}>
                    Adjust your daily rhythm in one tap
                  </p>
                </div>
                <ProgressRing percent={dashboardStats.dailyGoalPercent} size={92} strokeWidth={5}>
                  <span className="font-mono text-base font-medium tabular-nums" style={{ color: 'var(--gold)' }}>
                    {dashboardStats.dailyGoalPercent}%
                  </span>
                </ProgressRing>
              </div>

              <div className="mt-5 flex items-baseline gap-2 tabular-nums">
                <span className="font-mono text-2xl font-medium" style={{ color: 'var(--text)' }}>
                  {dashboardStats.todayReps.toLocaleString()}
                </span>
                <span className="text-sm" style={{ color: 'var(--text-muted)' }}>
                  of {dashboardStats.dailyGoalReps.toLocaleString()} repetitions
                </span>
              </div>
              <p className="mt-1 text-xs tabular-nums" style={{ color: 'var(--text-muted)' }}>
                {dashboardStats.dailyGoalRemaining > 0
                  ? `${dashboardStats.dailyGoalRemaining.toLocaleString()} repetitions remaining today`
                  : 'Daily chanting goal fulfilled'}
              </p>

              <div className="mt-6 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                {PRESET_GOALS.map((preset) => {
                  const active = settings.dailyGoalReps === preset.reps;
                  return (
                    <button
                      key={preset.reps}
                      type="button"
                      onClick={() => updateSettings({ dailyGoalReps: preset.reps })}
                      className="rounded-xl border px-3 py-2.5 text-left transition-colors"
                      style={{
                        borderColor: active ? 'var(--gold)' : 'var(--border)',
                        backgroundColor: active ? 'var(--gold-soft)' : 'transparent',
                      }}
                    >
                      <div
                        className="text-xs font-medium"
                        style={{ color: active ? 'var(--gold)' : 'var(--text)' }}
                      >
                        {preset.label}
                      </div>
                      <div
                        className="mt-0.5 font-mono text-[11px] tabular-nums"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        {preset.reps}
                      </div>
                    </button>
                  );
                })}
              </div>
            </GlassCard>

            <GlassCard data-reveal data-reveal-delay="0.08" className="p-6 sm:p-8 lg:col-span-7">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h3 className="font-display text-2xl font-medium" style={{ color: 'var(--text)' }}>
                    Recent sessions
                  </h3>
                  <p className="mt-1 text-xs" style={{ color: 'var(--text-muted)' }}>
                    Every saved sitting is preserved locally with exact timestamps
                  </p>
                </div>
                <Link
                  to="/history"
                  className="text-xs font-medium transition-colors hover:text-[var(--gold)]"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  View all
                </Link>
              </div>

              {dashboardStats.recentSessions.length === 0 ? (
                <div className="mt-8 rounded-xl border border-dashed px-6 py-10 text-center" style={{ borderColor: 'var(--border-strong)' }}>
                  <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                    No saved sessions yet
                  </p>
                  <p className="mt-1.5 text-xs" style={{ color: 'var(--text-muted)' }}>
                    Tap the Rudraksha mala above and finish your sitting to record your first entry
                  </p>
                </div>
              ) : (
                <div className="mt-5 divide-y divide-[var(--border)]">
                  {dashboardStats.recentSessions.slice(0, 4).map((s) => (
                    <div
                      key={s.id}
                      className="flex flex-wrap items-center justify-between gap-3 py-3.5"
                      style={{ borderColor: 'var(--border)' }}
                    >
                      <div className="min-w-0">
                        <div className="truncate text-sm font-medium" style={{ color: 'var(--text)' }}>
                          {s.mantraName || 'Om Namah Shivaya'}
                        </div>
                        <div className="mt-0.5 text-xs tabular-nums" style={{ color: 'var(--text-muted)' }}>
                          {formatFullDate(s.dateKey)} · {formatTime(s.startedAt)}
                        </div>
                      </div>
                      <div className="flex items-center gap-5 text-right tabular-nums">
                        <div>
                          <div className="font-mono text-sm font-medium" style={{ color: 'var(--text)' }}>
                            {s.totalRepetitions.toLocaleString()}
                          </div>
                          <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                            {s.completedMalas} {s.completedMalas === 1 ? 'mala' : 'malas'}
                          </div>
                        </div>
                        <div className="hidden font-mono text-xs sm:block" style={{ color: 'var(--text-muted)' }}>
                          {formatDuration(s.durationMs)}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </GlassCard>
          </div>
        </section>

        {/* SECTION 4: Quiet Sanctuary Directory */}
        <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
          <div data-reveal className="grid gap-4 md:grid-cols-3">
            {[
              {
                to: '/dashboard',
                icon: LayoutGrid,
                title: 'Scoreboard',
                desc: 'All twelve live metrics including streaks, weekly volume, and active pace.',
              },
              {
                to: '/analytics',
                icon: BarChart3,
                title: 'Historical analytics',
                desc: 'Daily, weekday, monthly, mala completion charts, and consistency heatmap.',
              },
              {
                to: '/history',
                icon: Clock,
                title: 'Session archive',
                desc: 'Filter by date, inspect individual sittings, record reflections, or export data.',
              },
            ].map(({ to, icon: Icon, title, desc }) => (
              <Link key={to} to={to} className="group block">
                <GlassCard className="h-full p-6 transition-[border-color] duration-200 group-hover:border-[var(--border-gold)]">
                  <Icon className="h-5 w-5" strokeWidth={1.5} style={{ color: 'var(--gold)' }} />
                  <h3 className="mt-4 font-display text-2xl font-medium" style={{ color: 'var(--text)' }}>
                    {title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                    {desc}
                  </p>
                </GlassCard>
              </Link>
            ))}
          </div>
        </section>
      </div>

      {/* 108/108 Completion Celebration */}
      <MalaCompletionOverlay
        open={isMalaComplete}
        completedMalas={activeSession.completedMalas}
        sessionReps={activeSession.totalRepetitions}
        elapsedMs={liveElapsedMs}
        mantraName={activeMantra.displayName}
        onStartAnother={startAnotherMala}
        onFinishSession={() => finishSession()}
        onUndoLast={undoBead}
      />

      <ConfirmModal
        open={confirmResetOpen}
        title="Reset current mala?"
        description={
          activeSession.completedMalas > 0
            ? `Your ${activeSession.completedMalas} completed ${
                activeSession.completedMalas === 1 ? 'mala' : 'malas'
              } in this session will be preserved. Only the current count (${
                activeSession.currentBeadCount
              } / 108) will return to 0.`
            : `This will clear the current count of ${activeSession.currentBeadCount} / 108 without saving a session.`
        }
        confirmLabel="Reset count"
        danger
        onCancel={() => setConfirmResetOpen(false)}
        onConfirm={() => {
          resetCurrentMala();
          setConfirmResetOpen(false);
        }}
      />

      <ConfirmModal
        open={confirmFinishOpen}
        title="Finish and save session?"
        description={`Save ${activeSession.totalRepetitions.toLocaleString()} repetitions (${
          activeSession.completedMalas
        } completed ${
          activeSession.completedMalas === 1 ? 'mala' : 'malas'
        }) to your persistent session history.`}
        confirmLabel="Save session"
        onCancel={() => setConfirmFinishOpen(false)}
        onConfirm={() => {
          finishSession();
          setConfirmFinishOpen(false);
        }}
      />
    </PageTransition>
  );
}
