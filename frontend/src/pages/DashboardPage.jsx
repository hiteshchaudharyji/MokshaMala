import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CircleDot } from 'lucide-react';
import PageTransition from '../components/layout/PageTransition';
import AnimatedNumber from '../components/ui/AnimatedNumber';
import EmptyState from '../components/ui/EmptyState';
import GlassCard from '../components/ui/GlassCard';
import ProgressRing from '../components/ui/ProgressRing';
import { BEADS_PER_MALA, PRESET_GOALS } from '../constants/mantras';
import { usePractice } from '../context/PracticeContext';
import { animateEntrance, gsap } from '../utils/animations';
import { formatFullDate, formatTime } from '../utils/dateUtils';
import {
  formatDuration,
  formatHoursCompact,
  formatTimerClock,
} from '../utils/formatUtils';

export default function DashboardPage() {
  const {
    settings,
    activeSession,
    activeMantra,
    liveElapsedMs,
    dashboardStats: stats,
    updateSettings,
  } = usePractice();

  const containerRef = useRef(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      animateEntrance('[data-dash-card]', { y: 18, duration: 0.65, stagger: 0.05 });
    }, containerRef);
    return () => ctx.revert();
  }, []);

  const primaryStats = [
    {
      label: 'Total repetitions',
      value: stats.totalRepetitions,
      detail: `${stats.totalSessionsCount} total ${
        stats.totalSessionsCount === 1 ? 'session' : 'sessions'
      }`,
      highlight: true,
    },
    {
      label: 'Total malas completed',
      value: stats.totalMalas,
      detail: `${BEADS_PER_MALA} repetitions per mala`,
    },
    {
      label: 'Current streak',
      value: stats.currentStreak,
      suffix: stats.currentStreak === 1 ? ' day' : ' days',
      detail: stats.currentStreak > 0 ? 'Consecutive active days' : 'Start today to begin a streak',
    },
    {
      label: 'Longest chanting streak',
      value: stats.longestStreak,
      suffix: stats.longestStreak === 1 ? ' day' : ' days',
      detail: `${stats.activeDaysCount} active ${
        stats.activeDaysCount === 1 ? 'day' : 'days'
      } recorded`,
    },
  ];

  const secondaryStats = [
    {
      label: "Today's repetitions",
      value: stats.todayReps,
      detail: `${stats.todaySessionsCount} ${
        stats.todaySessionsCount === 1 ? 'session' : 'sessions'
      } today`,
    },
    {
      label: "Today's completed malas",
      value: stats.todayMalas,
      detail: formatDuration(stats.todayDurationMs),
    },
    {
      label: 'Weekly total',
      value: stats.weeklyTotal,
      detail: 'This week (Mon–Sun)',
    },
    {
      label: 'Monthly total',
      value: stats.monthlyTotal,
      detail: new Date().toLocaleDateString(undefined, { month: 'long', year: 'numeric' }),
    },
    {
      label: 'Total time chanting',
      display: formatHoursCompact(stats.totalDurationMs),
      detail: formatDuration(stats.totalDurationMs),
    },
    {
      label: 'Average reps per day',
      value: stats.averageRepsPerDay,
      decimals: stats.averageRepsPerDay > 0 && stats.averageRepsPerDay < 10 ? 1 : 0,
      detail:
        stats.spanDays > 0
          ? `Over ${stats.spanDays} ${stats.spanDays === 1 ? 'day' : 'days'}`
          : 'No data yet',
    },
  ];

  return (
    <PageTransition>
      <div ref={containerRef} className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
        {/* Page header */}
        <div data-dash-card className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1
              className="font-display text-4xl font-medium tracking-tight sm:text-5xl"
              style={{ color: 'var(--text)' }}
            >
              Scoreboard
            </h1>
            <p className="mt-2 text-sm" style={{ color: 'var(--text-muted)' }}>
              {formatFullDate(new Date())} · Live metrics calculated strictly from your practice
            </p>
          </div>

          <Link
            to="/counter"
            className="inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium transition-[opacity,transform] hover:opacity-90 active:scale-[0.98]"
            style={{ backgroundColor: 'var(--gold)', color: 'var(--on-gold)' }}
          >
            <CircleDot className="h-4 w-4" strokeWidth={1.7} />
            Continue chanting
          </Link>
        </div>

        {/* Row 1: Asymmetric featured Daily Goal + Current Session */}
        <div className="grid gap-5 lg:grid-cols-12">
          <GlassCard
            data-dash-card
            gold={stats.isDailyGoalMet}
            className="flex flex-col justify-between p-6 sm:p-8 lg:col-span-7"
          >
            <div className="flex flex-wrap items-center justify-between gap-6">
              <div className="min-w-0 flex-1">
                <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  Daily chanting goal
                </div>
                <div className="mt-2 flex items-baseline gap-2.5 tabular-nums">
                  <span
                    className="font-display text-5xl font-medium tracking-tight"
                    style={{ color: 'var(--text)' }}
                  >
                    <AnimatedNumber value={stats.todayReps} />
                  </span>
                  <span className="font-mono text-sm" style={{ color: 'var(--text-muted)' }}>
                    / {stats.dailyGoalReps.toLocaleString()} reps
                  </span>
                </div>
                <p className="mt-2 text-sm tabular-nums" style={{ color: 'var(--text-secondary)' }}>
                  {stats.isDailyGoalMet
                    ? 'Daily target complete. Continue whenever you wish.'
                    : `${stats.dailyGoalRemaining.toLocaleString()} repetitions remaining to reach today’s goal`}
                </p>
              </div>

              <ProgressRing percent={stats.dailyGoalPercent} size={118} strokeWidth={7}>
                <span
                  className="font-mono text-xl font-medium tabular-nums"
                  style={{ color: 'var(--gold)' }}
                >
                  <AnimatedNumber value={stats.dailyGoalPercent} suffix="%" />
                </span>
                <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                  Today
                </span>
              </ProgressRing>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-2 border-t pt-5" style={{ borderColor: 'var(--border)' }}>
              <span className="mr-2 text-xs" style={{ color: 'var(--text-muted)' }}>
                Quick goal:
              </span>
              {PRESET_GOALS.map((g) => {
                const active = settings.dailyGoalReps === g.reps;
                return (
                  <button
                    key={g.reps}
                    type="button"
                    onClick={() => updateSettings({ dailyGoalReps: g.reps })}
                    className="rounded-lg border px-3 py-1.5 text-xs font-medium tabular-nums transition-colors"
                    style={{
                      borderColor: active ? 'var(--gold)' : 'var(--border-strong)',
                      backgroundColor: active ? 'var(--gold-soft)' : 'transparent',
                      color: active ? 'var(--gold)' : 'var(--text-secondary)',
                    }}
                  >
                    {g.label} ({g.reps})
                  </button>
                );
              })}
              <Link
                to="/settings"
                className="ml-auto text-xs transition-colors hover:text-[var(--gold)]"
                style={{ color: 'var(--text-muted)' }}
              >
                Custom
              </Link>
            </div>
          </GlassCard>

          <GlassCard data-dash-card className="flex flex-col justify-between p-6 sm:p-8 lg:col-span-5">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  Current session count
                </span>
                <span
                  className="inline-flex items-center gap-1.5 text-xs font-medium"
                  style={{
                    color:
                      activeSession.status === 'running'
                        ? 'var(--gold)'
                        : 'var(--text-muted)',
                  }}
                >
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{
                      backgroundColor:
                        activeSession.status === 'running'
                          ? 'var(--gold)'
                          : 'var(--text-muted)',
                    }}
                  />
                  {activeSession.status === 'completed_mala'
                    ? 'Mala complete'
                    : activeSession.status === 'running'
                      ? 'Active'
                      : activeSession.status === 'paused'
                        ? 'Paused'
                        : 'Ready'}
                </span>
              </div>

              <div className="mt-3 flex items-baseline gap-2 tabular-nums">
                <span
                  className="font-display text-5xl font-medium tracking-tight"
                  style={{ color: 'var(--text)' }}
                >
                  <AnimatedNumber value={stats.currentSessionCount} />
                </span>
                <span className="font-mono text-sm" style={{ color: 'var(--text-muted)' }}>
                  / {BEADS_PER_MALA}
                </span>
              </div>

              <div className="mt-2 text-sm" style={{ color: 'var(--text-secondary)' }}>
                {activeMantra.displayName}
              </div>
            </div>

            <div
              className="mt-6 grid grid-cols-3 gap-3 border-t pt-5 text-xs tabular-nums"
              style={{ borderColor: 'var(--border)' }}
            >
              <div>
                <div style={{ color: 'var(--text-muted)' }}>Session reps</div>
                <div className="mt-1 font-mono text-sm font-medium" style={{ color: 'var(--text)' }}>
                  {stats.currentSessionTotal.toLocaleString()}
                </div>
              </div>
              <div>
                <div style={{ color: 'var(--text-muted)' }}>Malas</div>
                <div className="mt-1 font-mono text-sm font-medium" style={{ color: 'var(--gold)' }}>
                  {stats.currentSessionMalas}
                </div>
              </div>
              <div>
                <div style={{ color: 'var(--text-muted)' }}>Elapsed</div>
                <div className="mt-1 font-mono text-sm font-medium" style={{ color: 'var(--text)' }}>
                  {formatTimerClock(liveElapsedMs)}
                </div>
              </div>
            </div>
          </GlassCard>
        </div>

        {/* Row 2: Primary 4 KPI cards */}
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {primaryStats.map((item) => (
            <GlassCard key={item.label} data-dash-card className="p-6">
              <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                {item.label}
              </div>
              <div
                className="mt-3 font-display text-4xl font-medium tracking-tight tabular-nums"
                style={{ color: item.highlight ? 'var(--gold)' : 'var(--text)' }}
              >
                <AnimatedNumber value={item.value} suffix={item.suffix || ''} />
              </div>
              <div className="mt-2 text-xs tabular-nums" style={{ color: 'var(--text-muted)' }}>
                {item.detail}
              </div>
            </GlassCard>
          ))}
        </div>

        {/* Row 3: Secondary 6 KPI metrics */}
        <div className="mt-5 grid gap-4 sm:grid-cols-2 md:grid-cols-3">
          {secondaryStats.map((item) => (
            <GlassCard key={item.label} data-dash-card className="p-5">
              <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                {item.label}
              </div>
              <div
                className="mt-2.5 font-mono text-2xl font-medium tabular-nums"
                style={{ color: 'var(--text)' }}
              >
                {item.display ? (
                  item.display
                ) : (
                  <AnimatedNumber value={item.value} decimals={item.decimals || 0} />
                )}
              </div>
              <div className="mt-1.5 text-xs tabular-nums" style={{ color: 'var(--text-muted)' }}>
                {item.detail}
              </div>
            </GlassCard>
          ))}
        </div>

        {/* Row 4: Recent Sessions snapshot + Analytics link */}
        <GlassCard data-dash-card className="mt-6 p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl font-medium" style={{ color: 'var(--text)' }}>
                Recent sittings
              </h2>
              <p className="mt-1 text-xs" style={{ color: 'var(--text-muted)' }}>
                Most recently saved chanting records
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs font-medium">
              <Link
                to="/analytics"
                className="inline-flex items-center gap-1 transition-opacity hover:opacity-80"
                style={{ color: 'var(--gold)' }}
              >
                View analytics
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                to="/history"
                className="transition-colors hover:text-[var(--text)]"
                style={{ color: 'var(--text-muted)' }}
              >
                Full history
              </Link>
            </div>
          </div>

          {stats.recentSessions.length === 0 ? (
            <EmptyState
              compact
              icon={CircleDot}
              title="Begin your first sitting"
              description="Complete or save a chanting session on the Counter page to populate your scoreboard and streak history."
              actionLabel="Open counter"
              actionTo="/counter"
            />
          ) : (
            <div className="mt-5 overflow-x-auto">
              <table className="w-full min-w-[540px] text-left text-sm">
                <thead>
                  <tr
                    className="border-b text-xs font-normal"
                    style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}
                  >
                    <th className="pb-3 font-normal">Date</th>
                    <th className="pb-3 font-normal">Mantra</th>
                    <th className="pb-3 text-right font-normal">Repetitions</th>
                    <th className="pb-3 text-right font-normal">Malas</th>
                    <th className="pb-3 text-right font-normal">Duration</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)] tabular-nums">
                  {stats.recentSessions.map((s) => (
                    <tr key={s.id} style={{ borderColor: 'var(--border)' }}>
                      <td className="py-3.5 text-xs" style={{ color: 'var(--text-muted)' }}>
                        {formatFullDate(s.dateKey)} · {formatTime(s.startedAt)}
                      </td>
                      <td className="py-3.5 font-medium" style={{ color: 'var(--text)' }}>
                        {s.mantraName || 'Om Namah Shivaya'}
                      </td>
                      <td className="py-3.5 text-right font-mono" style={{ color: 'var(--text)' }}>
                        {s.totalRepetitions.toLocaleString()}
                      </td>
                      <td className="py-3.5 text-right font-mono" style={{ color: 'var(--gold)' }}>
                        {s.completedMalas}
                      </td>
                      <td className="py-3.5 text-right font-mono text-xs" style={{ color: 'var(--text-muted)' }}>
                        {formatDuration(s.durationMs)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </GlassCard>
      </div>
    </PageTransition>
  );
}
