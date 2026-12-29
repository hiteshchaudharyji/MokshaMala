import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Area,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart3, TrendingDown, TrendingUp } from 'lucide-react';
import ChartTooltip from '../components/analytics/ChartTooltip';
import ConsistencyHeatmap from '../components/analytics/ConsistencyHeatmap';
import PageTransition from '../components/layout/PageTransition';
import AnimatedNumber from '../components/ui/AnimatedNumber';
import GlassCard from '../components/ui/GlassCard';
import { ANALYTICS_FILTERS } from '../constants/mantras';
import { getThemeMeta } from '../constants/themes';
import { usePractice } from '../context/PracticeContext';
import { computeAnalyticsData } from '../services/analyticsService';
import { animateEntrance, gsap } from '../utils/animations';
import { formatDecimal } from '../utils/formatUtils';

export default function AnalyticsPage() {
  const { settings, sessions, activeSession, liveElapsedMs } = usePractice();
  const [selectedFilterId, setSelectedFilterId] = useState('30d');
  const containerRef = useRef(null);

  const activeFilter = useMemo(
    () => ANALYTICS_FILTERS.find((f) => f.id === selectedFilterId) || ANALYTICS_FILTERS[1],
    [selectedFilterId]
  );

  const data = useMemo(
    () =>
      computeAnalyticsData(
        sessions,
        activeSession,
        activeFilter.days,
        settings.dailyGoalReps,
        liveElapsedMs
      ),
    [sessions, activeSession, activeFilter.days, settings.dailyGoalReps, liveElapsedMs]
  );

  useEffect(() => {
    const ctx = gsap.context(() => {
      animateEntrance('[data-analytics-block]', { y: 16, duration: 0.65, stagger: 0.05 });
    }, containerRef);
    return () => ctx.revert();
  }, []);

  const { analysis } = data;
  const themeMeta = getThemeMeta(settings.theme);
  const goldColor = themeMeta.chartAccent;
  const mutedBarColor = themeMeta.chartMutedBar;
  const mutedLineColor = themeMeta.chartMutedLine;
  const axisTickColor = themeMeta.axisTick;

  const improvementHeadline = () => {
    if (!analysis.isComparisonAvailable) {
      return `${analysis.currentPeriodReps.toLocaleString()} total`;
    }
    if (analysis.improvementStatus === 'new') return 'New activity';
    if (analysis.improvementStatus === 'none') return '—';
    const pct = Math.abs(analysis.improvementPercent || 0);
    const sign = analysis.improvementStatus === 'up' ? '+' : analysis.improvementStatus === 'down' ? '-' : '';
    return `${sign}${formatDecimal(pct, 1)}%`;
  };

  const growthLabel = () => {
    if (!analysis.isComparisonAvailable) return `${analysis.activeDaysInPeriod} active days`;
    const delta = analysis.deltaReps;
    if (delta > 0) return `+${delta.toLocaleString()} vs previous period`;
    if (delta < 0) return `${delta.toLocaleString()} vs previous period`;
    return 'Unchanged vs previous period';
  };

  return (
    <PageTransition>
      <div ref={containerRef} className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
        {/* Header + Filter pills */}
        <div data-analytics-block className="mb-8 flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
          <div>
            <h1
              className="font-display text-4xl font-medium tracking-tight sm:text-5xl"
              style={{ color: 'var(--text)' }}
            >
              Analytics
            </h1>
            <p className="mt-2 text-sm" style={{ color: 'var(--text-muted)' }}>
              Practice trends, consistency, and period improvement derived from your real sessions
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Analytics time range"
            className="no-scrollbar flex items-center gap-1 overflow-x-auto rounded-xl border p-1"
            style={{
              backgroundColor: 'var(--surface-soft)',
              borderColor: 'var(--border)',
            }}
          >
            {ANALYTICS_FILTERS.map((f) => {
              const active = f.id === selectedFilterId;
              return (
                <button
                  key={f.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedFilterId(f.id)}
                  className="shrink-0 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors"
                  style={{
                    backgroundColor: active ? 'var(--gold)' : 'transparent',
                    color: active ? 'var(--on-gold)' : 'var(--text-muted)',
                  }}
                >
                  {f.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Honest empty banner when no user sessions exist yet */}
        {!data.hasData && (
          <GlassCard data-analytics-block className="mb-6 flex flex-wrap items-center justify-between gap-4 p-5" gold>
            <div className="flex items-center gap-3.5">
              <div
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border"
                style={{
                  borderColor: 'var(--border-gold)',
                  backgroundColor: 'var(--gold-soft)',
                  color: 'var(--gold)',
                }}
              >
                <BarChart3 className="h-4 w-4" strokeWidth={1.6} />
              </div>
              <div>
                <div className="text-sm font-medium" style={{ color: 'var(--text)' }}>
                  No recorded sessions yet
                </div>
                <p className="mt-0.5 text-xs" style={{ color: 'var(--text-muted)' }}>
                  Every graph below renders strictly from real saved activity. Complete a sitting to illuminate your progress.
                </p>
              </div>
            </div>
            <Link
              to="/counter"
              className="rounded-xl px-4 py-2 text-xs font-medium transition-opacity hover:opacity-90"
              style={{ backgroundColor: 'var(--gold)', color: 'var(--on-gold)' }}
            >
              Start chanting
            </Link>
          </GlassCard>
        )}

        {/* F: Improvement Analysis strip */}
        <div data-analytics-block className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          <GlassCard className="p-5">
            <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Period repetitions
            </div>
            <div className="mt-2 font-mono text-2xl font-medium tabular-nums" style={{ color: 'var(--text)' }}>
              <AnimatedNumber value={analysis.currentPeriodReps} />
            </div>
            <div className="mt-1 text-[11px] tabular-nums" style={{ color: 'var(--text-muted)' }}>
              {analysis.isComparisonAvailable
                ? `Prev: ${analysis.previousPeriodReps.toLocaleString()}`
                : 'Across full history'}
            </div>
          </GlassCard>

          <GlassCard className="p-5">
            <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Improvement
            </div>
            <div
              className="mt-2 flex items-center gap-1.5 font-mono text-2xl font-medium tabular-nums"
              style={{
                color:
                  analysis.improvementStatus === 'up' || analysis.improvementStatus === 'new'
                    ? 'var(--gold)'
                    : analysis.improvementStatus === 'down'
                      ? 'var(--danger)'
                      : 'var(--text)',
              }}
            >
              {analysis.improvementStatus === 'up' && <TrendingUp className="h-4 w-4 shrink-0" />}
              {analysis.improvementStatus === 'down' && <TrendingDown className="h-4 w-4 shrink-0" />}
              <span>{improvementHeadline()}</span>
            </div>
            <div className="mt-1 text-[11px] tabular-nums" style={{ color: 'var(--text-muted)' }}>
              {growthLabel()}
            </div>
          </GlassCard>

          <GlassCard className="p-5">
            <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Daily average
            </div>
            <div className="mt-2 font-mono text-2xl font-medium tabular-nums" style={{ color: 'var(--text)' }}>
              <AnimatedNumber
                value={analysis.avgDailyReps}
                decimals={analysis.avgDailyReps > 0 && analysis.avgDailyReps < 10 ? 1 : 0}
              />
            </div>
            <div className="mt-1 text-[11px] tabular-nums" style={{ color: 'var(--text-muted)' }}>
              {analysis.consistencyRate}% days active
            </div>
          </GlassCard>

          <GlassCard className="p-5">
            <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Total growth
            </div>
            <div className="mt-2 font-mono text-2xl font-medium tabular-nums" style={{ color: 'var(--text)' }}>
              {analysis.isComparisonAvailable
                ? `${analysis.deltaReps >= 0 ? '+' : ''}${analysis.deltaReps.toLocaleString()}`
                : analysis.currentPeriodReps.toLocaleString()}
            </div>
            <div className="mt-1 text-[11px] tabular-nums" style={{ color: 'var(--text-muted)' }}>
              {analysis.currentPeriodMalas} malas in period
            </div>
          </GlassCard>

          <GlassCard className="p-5">
            <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Most consistent week
            </div>
            <div className="mt-2 text-sm font-medium" style={{ color: 'var(--text)' }}>
              {analysis.mostConsistentWeek ? analysis.mostConsistentWeek.label : '—'}
            </div>
            <div className="mt-1.5 text-[11px] tabular-nums" style={{ color: 'var(--text-muted)' }}>
              {analysis.mostConsistentWeek
                ? `${analysis.mostConsistentWeek.activeDays}/7 days · ${analysis.mostConsistentWeek.reps.toLocaleString()} reps`
                : 'No active week yet'}
            </div>
          </GlassCard>

          <GlassCard className="p-5">
            <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Best performing day
            </div>
            <div className="mt-2 font-mono text-2xl font-medium tabular-nums" style={{ color: 'var(--gold)' }}>
              {analysis.bestDay ? analysis.bestDay.reps.toLocaleString() : '0'}
            </div>
            <div className="mt-1 text-[11px] tabular-nums" style={{ color: 'var(--text-muted)' }}>
              {analysis.bestDay
                ? `${analysis.bestDay.label} (${analysis.bestDay.malas} malas)`
                : 'No sessions yet'}
            </div>
          </GlassCard>
        </div>

        {/* A: Daily Progress Graph (Primary hero visualization) */}
        <GlassCard data-analytics-block className="mb-6 p-6 sm:p-8">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl font-medium sm:text-3xl" style={{ color: 'var(--text)' }}>
                Daily progress
              </h2>
              <p className="mt-1 text-xs" style={{ color: 'var(--text-muted)' }}>
                {data.isWeeklyAggregated
                  ? 'Weekly totals comparing current period against the preceding period'
                  : 'Daily repetitions compared against your preceding period and daily target'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-4 text-[11px]" style={{ color: 'var(--text-muted)' }}>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: goldColor }} />
                Current
              </span>
              {analysis.isComparisonAvailable && (
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-[2px] w-3" style={{ backgroundColor: mutedLineColor }} />
                  Previous
                </span>
              )}
              <span className="inline-flex items-center gap-1.5">
                <span className="h-[1px] w-3 border-t border-dashed" style={{ borderColor: goldColor }} />
                Daily goal ({settings.dailyGoalReps})
              </span>
            </div>
          </div>

          <div className="h-[300px] w-full sm:h-[340px]">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={data.dailySeries} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <defs>
                  <linearGradient id="dailyGoldFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={goldColor} stopOpacity={0.28} />
                    <stop offset="100%" stopColor={goldColor} stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: axisTickColor, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  minTickGap={22}
                />
                <YAxis
                  tick={{ fill: axisTickColor, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  allowDecimals={false}
                />
                <Tooltip content={<ChartTooltip />} />
                {!data.isWeeklyAggregated && (
                  <ReferenceLine
                    y={settings.dailyGoalReps}
                    stroke={goldColor}
                    strokeOpacity={0.45}
                    strokeDasharray="4 4"
                  />
                )}
                {analysis.isComparisonAvailable && (
                  <Line
                    type="monotone"
                    dataKey="previousReps"
                    name="Previous period"
                    stroke={mutedLineColor}
                    strokeWidth={1.5}
                    strokeDasharray="4 4"
                    dot={false}
                    animationDuration={800}
                  />
                )}
                <Area
                  type="monotone"
                  dataKey="reps"
                  name="Repetitions"
                  stroke={goldColor}
                  strokeWidth={2}
                  fill="url(#dailyGoldFill)"
                  activeDot={{ r: 5, fill: goldColor, stroke: 'var(--surface)', strokeWidth: 2 }}
                  animationDuration={900}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>

        {/* B & C: Weekly Performance + Monthly Growth */}
        <div className="mb-6 grid gap-6 lg:grid-cols-2">
          {/* B: Weekly Performance */}
          <GlassCard data-analytics-block className="p-6 sm:p-7">
            <div className="mb-5 flex flex-wrap items-start justify-between gap-2">
              <div>
                <h2 className="font-display text-2xl font-medium" style={{ color: 'var(--text)' }}>
                  Weekly performance
                </h2>
                <p className="mt-1 text-xs" style={{ color: 'var(--text-muted)' }}>
                  {data.mostActiveWeekday
                    ? `Most active day: ${data.mostActiveWeekday.day} (${data.mostActiveWeekday.reps.toLocaleString()} reps)`
                    : 'Total repetitions grouped by weekday'}
                </p>
              </div>
            </div>

            <div className="h-[250px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.weeklyPerformance} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis
                    dataKey="day"
                    tick={{ fill: axisTickColor, fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: axisTickColor, fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    allowDecimals={false}
                  />
                  <Tooltip content={<ChartTooltip />} cursor={{ fill: 'var(--gold-soft)' }} />
                  {analysis.isComparisonAvailable && (
                    <Bar
                      dataKey="previousReps"
                      name="Previous period"
                      fill={mutedBarColor}
                      radius={[4, 4, 0, 0]}
                      barSize={14}
                      animationDuration={750}
                    />
                  )}
                  <Bar dataKey="reps" name="Current reps" radius={[5, 5, 0, 0]} barSize={20} animationDuration={850}>
                    {data.weeklyPerformance.map((entry) => (
                      <Cell
                        key={`wd-${entry.day}`}
                        fill={entry.isBest ? goldColor : themeMeta.isDark ? mutedLineColor : '#BEA04B'}
                        fillOpacity={entry.reps > 0 ? 1 : 0.25}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </GlassCard>

          {/* C: Monthly Growth */}
          <GlassCard data-analytics-block className="p-6 sm:p-7">
            <div className="mb-5 flex flex-wrap items-start justify-between gap-2">
              <div>
                <h2 className="font-display text-2xl font-medium" style={{ color: 'var(--text)' }}>
                  Monthly growth
                </h2>
                <p className="mt-1 text-xs" style={{ color: 'var(--text-muted)' }}>
                  {data.monthlyTrend === 'improving'
                    ? 'Consistency is improving compared to last month'
                    : data.monthlyTrend === 'lower'
                      ? 'Current month is below last month so far'
                      : data.monthlyTrend === 'steady'
                        ? 'Holding steady with last month'
                        : 'Comparing current month with previous months'}
                </p>
              </div>
              {data.currentMonthEntry && data.previousMonthEntry && data.previousMonthEntry.reps > 0 && (
                <span
                  className="font-mono text-xs tabular-nums"
                  style={{
                    color:
                      data.currentMonthEntry.reps >= data.previousMonthEntry.reps
                        ? 'var(--gold)'
                        : 'var(--text-muted)',
                  }}
                >
                  {data.currentMonthEntry.reps - data.previousMonthEntry.reps >= 0 ? '+' : ''}
                  {(data.currentMonthEntry.reps - data.previousMonthEntry.reps).toLocaleString()} vs prev
                </span>
              )}
            </div>

            <div className="h-[250px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.monthlyGrowth} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fill: axisTickColor, fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: axisTickColor, fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    allowDecimals={false}
                  />
                  <Tooltip content={<ChartTooltip />} cursor={{ fill: 'var(--gold-soft)' }} />
                  <Bar dataKey="reps" name="Repetitions" radius={[5, 5, 0, 0]} maxBarSize={36} animationDuration={850}>
                    {data.monthlyGrowth.map((entry) => (
                      <Cell
                        key={entry.monthKey}
                        fill={entry.isCurrent ? goldColor : mutedBarColor}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </GlassCard>
        </div>

        {/* D: Mala Completion Graph */}
        <GlassCard data-analytics-block className="mb-6 p-6 sm:p-7">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="font-display text-2xl font-medium" style={{ color: 'var(--text)' }}>
                Mala completion
              </h2>
              <p className="mt-1 text-xs" style={{ color: 'var(--text-muted)' }}>
                {data.isWeeklyAggregated
                  ? 'Full 108-bead malas completed each week'
                  : 'Full 108-bead malas completed each day'}
              </p>
            </div>
            <div className="font-mono text-xs tabular-nums" style={{ color: 'var(--gold)' }}>
              {analysis.currentPeriodMalas.toLocaleString()} total malas
            </div>
          </div>

          <div className="h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.dailySeries} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: axisTickColor, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  minTickGap={22}
                />
                <YAxis
                  tick={{ fill: axisTickColor, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  allowDecimals={false}
                />
                <Tooltip content={<ChartTooltip />} cursor={{ fill: 'var(--gold-soft)' }} />
                <Bar
                  dataKey="malas"
                  name="Completed malas"
                  fill={goldColor}
                  radius={[4, 4, 0, 0]}
                  maxBarSize={26}
                  animationDuration={800}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>

        {/* E: Consistency Heatmap */}
        <GlassCard data-analytics-block className="p-6 sm:p-8">
          <div className="mb-5">
            <h2 className="font-display text-2xl font-medium" style={{ color: 'var(--text)' }}>
              Consistency heatmap
            </h2>
            <p className="mt-1 text-xs" style={{ color: 'var(--text-muted)' }}>
              Past {data.heatmapWeeks} weeks of daily practice. Brighter antique gold indicates higher repetition volume.
            </p>
          </div>
          <ConsistencyHeatmap columns={data.heatmapColumns} />
        </GlassCard>
      </div>
    </PageTransition>
  );
}
