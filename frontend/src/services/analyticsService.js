import { BEADS_PER_MALA } from '../constants/mantras';
import {
  WEEKDAY_NAMES,
  addDays,
  diffCalendarDays,
  formatMonthLabel,
  formatShortDate,
  fromLocalDateKey,
  getMondayWeekdayIndex,
  startOfLocalDay,
  startOfLocalWeek,
  toLocalDateKey,
  toMonthKey,
} from '../utils/dateUtils';

/**
 * Returns live active session folded into a pseudo-session record so Dashboard
 * and Analytics always stay real-time accurate without creating duplicate history entries.
 */
export function buildCombinedRecords(sessions, activeSession, liveElapsedMs = 0) {
  const list = [...sessions];
  if (activeSession && activeSession.totalRepetitions > 0 && activeSession.startedAt) {
    // Exclude any already-committed record sharing activeSession.id
    const exists = list.some((s) => s.id === activeSession.id);
    if (!exists) {
      list.push({
        id: activeSession.id,
        dateKey: toLocalDateKey(activeSession.startedAt),
        startedAt: activeSession.startedAt,
        endedAt: new Date().toISOString(),
        totalRepetitions: activeSession.totalRepetitions,
        completedMalas: activeSession.completedMalas,
        durationMs: Math.max(activeSession.elapsedMs || 0, liveElapsedMs || 0),
        status: activeSession.completedMalas > 0 ? 'completed' : 'partial',
        isLive: true,
      });
    }
  }
  return list;
}

/**
 * Aggregates records by local calendar day key (YYYY-MM-DD).
 */
export function aggregateByDay(records) {
  const map = new Map();
  for (const r of records) {
    const key = r.dateKey || toLocalDateKey(r.startedAt);
    if (!key) continue;
    const prev = map.get(key) || {
      dateKey: key,
      reps: 0,
      malas: 0,
      durationMs: 0,
      sessions: 0,
    };
    prev.reps += r.totalRepetitions || 0;
    prev.malas += r.completedMalas || 0;
    prev.durationMs += r.durationMs || 0;
    prev.sessions += 1;
    map.set(key, prev);
  }
  return map;
}

/**
 * Computes current and longest daily chanting streaks from the day aggregation map.
 * A day counts toward a streak if total reps > 0.
 */
export function calculateStreaks(dayMap, todayKey = toLocalDateKey()) {
  const activeDays = Array.from(dayMap.values())
    .filter((d) => d.reps > 0)
    .map((d) => d.dateKey)
    .sort();

  if (activeDays.length === 0) {
    return { currentStreak: 0, longestStreak: 0 };
  }

  // Longest streak scan across sorted unique active dates
  let longest = 1;
  let running = 1;
  for (let i = 1; i < activeDays.length; i += 1) {
    const gap = diffCalendarDays(activeDays[i - 1], activeDays[i]);
    if (gap === 1) {
      running += 1;
      if (running > longest) longest = running;
    } else if (gap > 1) {
      running = 1;
    }
  }

  // Current streak stays active if user chanted today OR yesterday
  const activeSet = new Set(activeDays);
  const todayDate = fromLocalDateKey(todayKey);
  const yesterdayKey = toLocalDateKey(addDays(todayDate, -1));

  let cursor = null;
  if (activeSet.has(todayKey)) {
    cursor = todayDate;
  } else if (activeSet.has(yesterdayKey)) {
    cursor = addDays(todayDate, -1);
  }

  let current = 0;
  if (cursor) {
    while (activeSet.has(toLocalDateKey(cursor))) {
      current += 1;
      cursor = addDays(cursor, -1);
    }
  }

  return { currentStreak: current, longestStreak: longest };
}

/**
 * Computes all 12 Dashboard scoreboard metrics strictly from real data.
 */
export function computeDashboardStats(sessions, activeSession, dailyGoalReps = 108, liveElapsedMs = 0) {
  const today = startOfLocalDay();
  const todayKey = toLocalDateKey(today);
  const weekStartKey = toLocalDateKey(startOfLocalWeek(today));
  const monthStartPrefix = toMonthKey(today);

  const records = buildCombinedRecords(sessions, activeSession, liveElapsedMs);
  const dayMap = aggregateByDay(records);
  const { currentStreak, longestStreak } = calculateStreaks(dayMap, todayKey);

  let totalRepetitions = 0;
  let totalMalas = 0;
  let totalDurationMs = 0;
  let weeklyTotal = 0;
  let monthlyTotal = 0;

  for (const r of records) {
    const key = r.dateKey || toLocalDateKey(r.startedAt);
    totalRepetitions += r.totalRepetitions || 0;
    totalMalas += r.completedMalas || 0;
    totalDurationMs += r.durationMs || 0;
    if (key >= weekStartKey && key <= todayKey) {
      weeklyTotal += r.totalRepetitions || 0;
    }
    if (key.startsWith(monthStartPrefix)) {
      monthlyTotal += r.totalRepetitions || 0;
    }
  }

  const todayData = dayMap.get(todayKey) || { reps: 0, malas: 0, durationMs: 0, sessions: 0 };
  const goalReps = Math.max(1, dailyGoalReps || BEADS_PER_MALA);
  const goalPercent = Math.min(100, Math.round((todayData.reps / goalReps) * 100));
  const goalRemaining = Math.max(0, goalReps - todayData.reps);

  // Average repetitions per day across active span (from first recorded day through today)
  const activeDates = Array.from(dayMap.keys()).sort();
  const spanDays =
    activeDates.length > 0 ? Math.max(1, diffCalendarDays(activeDates[0], todayKey) + 1) : 0;
  const averageRepsPerDay = spanDays > 0 ? totalRepetitions / spanDays : 0;
  const activeDaysCount = Array.from(dayMap.values()).filter((d) => d.reps > 0).length;
  const averageRepsPerActiveDay = activeDaysCount > 0 ? totalRepetitions / activeDaysCount : 0;

  return {
    totalRepetitions,
    totalMalas,
    todayReps: todayData.reps,
    todayMalas: todayData.malas,
    todayDurationMs: todayData.durationMs,
    todaySessionsCount: todayData.sessions,
    currentSessionCount: activeSession?.currentBeadCount || 0,
    currentSessionTotal: activeSession?.totalRepetitions || 0,
    currentSessionMalas: activeSession?.completedMalas || 0,
    dailyGoalReps: goalReps,
    dailyGoalPercent: goalPercent,
    dailyGoalRemaining: goalRemaining,
    isDailyGoalMet: todayData.reps >= goalReps,
    weeklyTotal,
    monthlyTotal,
    longestStreak,
    currentStreak,
    totalDurationMs,
    averageRepsPerDay,
    averageRepsPerActiveDay,
    activeDaysCount,
    totalSessionsCount: records.length,
    spanDays,
    recentSessions: [...sessions].slice(0, 6),
  };
}

/**
 * Computes complete Analytics datasets & improvement analysis for any filter window.
 */
export function computeAnalyticsData(
  sessions,
  activeSession,
  filterDays = 30,
  dailyGoalReps = 108,
  liveElapsedMs = 0
) {
  const today = startOfLocalDay();
  const todayKey = toLocalDateKey(today);
  const records = buildCombinedRecords(sessions, activeSession, liveElapsedMs);
  const dayMap = aggregateByDay(records);

  const sortedActiveKeys = Array.from(dayMap.values())
    .filter((d) => d.reps > 0)
    .map((d) => d.dateKey)
    .sort();

  const hasData = sortedActiveKeys.length > 0;

  // Determine start & end dates for selected period
  let startDate;
  let totalDays;
  if (filterDays === null) {
    // All Time: span from earliest recorded session to today (minimum 7 days for readable axes)
    if (hasData) {
      const earliest = fromLocalDateKey(sortedActiveKeys[0]);
      const diff = diffCalendarDays(sortedActiveKeys[0], todayKey) + 1;
      totalDays = Math.max(7, diff);
      startDate = diff >= 7 ? earliest : addDays(today, -6);
    } else {
      totalDays = 30;
      startDate = addDays(today, -29);
    }
  } else {
    totalDays = filterDays;
    startDate = addDays(today, -(filterDays - 1));
  }

  const startKey = toLocalDateKey(startDate);

  // Previous equivalent comparison window immediately preceding current window
  const prevEndDate = addDays(startDate, -1);
  const prevStartDate = addDays(prevEndDate, -(totalDays - 1));
  const prevStartKey = toLocalDateKey(prevStartDate);
  const prevEndKey = toLocalDateKey(prevEndDate);

  // A & D: Daily Progress + Mala Completion series
  const dailySeries = [];
  let currentPeriodReps = 0;
  let currentPeriodMalas = 0;
  let currentPeriodDurationMs = 0;
  let activeDaysInPeriod = 0;
  let bestDay = null;

  for (let i = 0; i < totalDays; i += 1) {
    const d = addDays(startDate, i);
    const key = toLocalDateKey(d);
    const prevD = addDays(prevStartDate, i);
    const prevKey = toLocalDateKey(prevD);

    const entry = dayMap.get(key) || { reps: 0, malas: 0, durationMs: 0, sessions: 0 };
    const prevEntry = dayMap.get(prevKey) || { reps: 0, malas: 0, durationMs: 0, sessions: 0 };

    currentPeriodReps += entry.reps;
    currentPeriodMalas += entry.malas;
    currentPeriodDurationMs += entry.durationMs;
    if (entry.reps > 0) activeDaysInPeriod += 1;
    if (!bestDay || entry.reps > bestDay.reps) {
      if (entry.reps > 0) {
        bestDay = { dateKey: key, label: formatShortDate(key), reps: entry.reps, malas: entry.malas };
      }
    }

    dailySeries.push({
      dateKey: key,
      label: formatShortDate(key),
      reps: entry.reps,
      previousReps: prevEntry.reps,
      malas: entry.malas,
      durationMs: entry.durationMs,
      sessions: entry.sessions,
      goal: dailyGoalReps,
      isToday: key === todayKey,
    });
  }

  // Previous period totals
  let previousPeriodReps = 0;
  let previousPeriodMalas = 0;
  if (filterDays !== null) {
    for (let i = 0; i < totalDays; i += 1) {
      const prevKey = toLocalDateKey(addDays(prevStartDate, i));
      const prevEntry = dayMap.get(prevKey);
      if (prevEntry) {
        previousPeriodReps += prevEntry.reps;
        previousPeriodMalas += prevEntry.malas;
      }
    }
  }

  // B: Weekly Performance (Mon-Sun aggregation within selected period + previous period comparison)
  const weekdayBuckets = WEEKDAY_NAMES.map((name, idx) => ({
    dayIndex: idx,
    day: name,
    reps: 0,
    previousReps: 0,
    malas: 0,
    activeCount: 0,
  }));

  for (const row of dailySeries) {
    const idx = getMondayWeekdayIndex(row.dateKey);
    weekdayBuckets[idx].reps += row.reps;
    weekdayBuckets[idx].malas += row.malas;
    if (row.reps > 0) weekdayBuckets[idx].activeCount += 1;
  }

  if (filterDays !== null) {
    for (let i = 0; i < totalDays; i += 1) {
      const prevKey = toLocalDateKey(addDays(prevStartDate, i));
      const prevEntry = dayMap.get(prevKey);
      if (prevEntry && prevEntry.reps > 0) {
        const idx = getMondayWeekdayIndex(prevKey);
        weekdayBuckets[idx].previousReps += prevEntry.reps;
      }
    }
  }

  let mostActiveWeekday = null;
  for (const bucket of weekdayBuckets) {
    if (bucket.reps > 0 && (!mostActiveWeekday || bucket.reps > mostActiveWeekday.reps)) {
      mostActiveWeekday = bucket;
    }
  }

  const weeklyPerformance = weekdayBuckets.map((b) => ({
    ...b,
    isBest: Boolean(mostActiveWeekday && b.dayIndex === mostActiveWeekday.dayIndex),
  }));

  // C: Monthly Growth Graph (covers at least 6 months, or full span if 1Y / All Time)
  const monthlyMap = new Map();
  const monthsToShow =
    filterDays === null
      ? Math.max(
          6,
          hasData
            ? Math.min(
                24,
                Math.ceil(diffCalendarDays(sortedActiveKeys[0], todayKey) / 30) + 1
              )
            : 6
        )
      : filterDays >= 365
        ? 12
        : 6;

  for (let m = monthsToShow - 1; m >= 0; m -= 1) {
    const d = new Date(today.getFullYear(), today.getMonth() - m, 1);
    const key = toMonthKey(d);
    monthlyMap.set(key, {
      monthKey: key,
      label: formatMonthLabel(key),
      reps: 0,
      malas: 0,
      activeDays: 0,
      durationMs: 0,
    });
  }

  for (const [dateKey, entry] of dayMap.entries()) {
    const mKey = dateKey.slice(0, 7);
    if (monthlyMap.has(mKey)) {
      const bucket = monthlyMap.get(mKey);
      bucket.reps += entry.reps;
      bucket.malas += entry.malas;
      bucket.durationMs += entry.durationMs;
      if (entry.reps > 0) bucket.activeDays += 1;
    }
  }

  const monthlyGrowth = Array.from(monthlyMap.values()).map((item, idx, arr) => {
    const prev = idx > 0 ? arr[idx - 1] : null;
    const delta = prev ? item.reps - prev.reps : null;
    return {
      ...item,
      delta,
      isCurrent: idx === arr.length - 1,
    };
  });

  const currentMonthEntry = monthlyGrowth[monthlyGrowth.length - 1] || null;
  const previousMonthEntry =
    monthlyGrowth.length >= 2 ? monthlyGrowth[monthlyGrowth.length - 2] : null;

  // Most consistent week inside the selected period
  const weekGroups = new Map();
  for (const row of dailySeries) {
    const wkStart = toLocalDateKey(startOfLocalWeek(fromLocalDateKey(row.dateKey)));
    const grp = weekGroups.get(wkStart) || {
      weekStart: wkStart,
      label: `Week of ${formatShortDate(wkStart)}`,
      activeDays: 0,
      reps: 0,
      malas: 0,
    };
    if (row.reps > 0) grp.activeDays += 1;
    grp.reps += row.reps;
    grp.malas += row.malas;
    weekGroups.set(wkStart, grp);
  }

  let mostConsistentWeek = null;
  for (const grp of weekGroups.values()) {
    if (grp.reps === 0) continue;
    if (
      !mostConsistentWeek ||
      grp.activeDays > mostConsistentWeek.activeDays ||
      (grp.activeDays === mostConsistentWeek.activeDays && grp.reps > mostConsistentWeek.reps)
    ) {
      mostConsistentWeek = grp;
    }
  }

  // Improvement calculations (never emits NaN or Infinity)
  const deltaReps = currentPeriodReps - previousPeriodReps;
  let improvementPercent = null;
  let improvementStatus = 'none'; // 'up' | 'down' | 'flat' | 'new' | 'none'

  if (filterDays !== null) {
    if (previousPeriodReps === 0 && currentPeriodReps > 0) {
      improvementStatus = 'new';
    } else if (previousPeriodReps > 0) {
      improvementPercent = ((currentPeriodReps - previousPeriodReps) / previousPeriodReps) * 100;
      if (improvementPercent > 0.05) improvementStatus = 'up';
      else if (improvementPercent < -0.05) improvementStatus = 'down';
      else improvementStatus = 'flat';
    }
  }

  // Monthly consistency trend message
  let monthlyTrend = 'none';
  if (currentMonthEntry && previousMonthEntry) {
    if (currentMonthEntry.reps > previousMonthEntry.reps) monthlyTrend = 'improving';
    else if (currentMonthEntry.reps < previousMonthEntry.reps) monthlyTrend = 'lower';
    else if (currentMonthEntry.reps > 0) monthlyTrend = 'steady';
  }

  // E: Heatmap data — full 26 weeks (182 days) or 52 weeks (364 days) ending today
  const heatmapWeeks = filterDays === 365 || filterDays === null ? 52 : 26;
  const heatmapTotalDays = heatmapWeeks * 7;
  const thisWeekEnd = addDays(startOfLocalWeek(today), 6); // End on Sunday of current week
  const heatmapStart = addDays(thisWeekEnd, -(heatmapTotalDays - 1));

  // Determine intensity scaling relative to goal & observed max
  let maxDayReps = dailyGoalReps;
  for (let i = 0; i < heatmapTotalDays; i += 1) {
    const key = toLocalDateKey(addDays(heatmapStart, i));
    const e = dayMap.get(key);
    if (e && e.reps > maxDayReps) maxDayReps = e.reps;
  }

  const heatmapColumns = [];
  for (let w = 0; w < heatmapWeeks; w += 1) {
    const weekDays = [];
    for (let d = 0; d < 7; d += 1) {
      const dateObj = addDays(heatmapStart, w * 7 + d);
      const key = toLocalDateKey(dateObj);
      const isFuture = key > todayKey;
      const entry = dayMap.get(key) || { reps: 0, malas: 0, durationMs: 0, sessions: 0 };

      let level = 0;
      if (!isFuture && entry.reps > 0) {
        const ratio = entry.reps / Math.max(1, maxDayReps);
        if (ratio >= 0.9) level = 5;
        else if (ratio >= 0.65) level = 4;
        else if (ratio >= 0.4) level = 3;
        else if (ratio >= 0.18) level = 2;
        else level = 1;
      }

      weekDays.push({
        dateKey: key,
        label: formatShortDate(key),
        reps: entry.reps,
        malas: entry.malas,
        durationMs: entry.durationMs,
        sessions: entry.sessions,
        level,
        isFuture,
        isToday: key === todayKey,
        monthIndex: dateObj.getMonth(),
        dayOfMonth: dateObj.getDate(),
      });
    }
    heatmapColumns.push(weekDays);
  }

  // Condense daily series slightly ONLY when plotting 365+ days so SVG lines stay razor sharp,
  // while keeping exact raw daily totals intact for All Time summary stats.
  const chartDailySeries =
    dailySeries.length > 120
      ? bucketDailySeriesWeekly(dailySeries)
      : dailySeries;

  return {
    hasData,
    startKey,
    endKey: todayKey,
    prevStartKey,
    prevEndKey,
    totalDays,
    isWeeklyAggregated: dailySeries.length > 120,
    dailySeries: chartDailySeries,
    rawDailySeries: dailySeries,
    weeklyPerformance,
    mostActiveWeekday,
    monthlyGrowth,
    currentMonthEntry,
    previousMonthEntry,
    monthlyTrend,
    heatmapColumns,
    heatmapWeeks,
    analysis: {
      currentPeriodReps,
      previousPeriodReps,
      deltaReps,
      improvementPercent,
      improvementStatus,
      currentPeriodMalas,
      currentPeriodDurationMs,
      activeDaysInPeriod,
      consistencyRate: totalDays > 0 ? Math.round((activeDaysInPeriod / totalDays) * 100) : 0,
      avgDailyReps: totalDays > 0 ? currentPeriodReps / totalDays : 0,
      avgPerActiveDay: activeDaysInPeriod > 0 ? currentPeriodReps / activeDaysInPeriod : 0,
      mostConsistentWeek,
      bestDay,
      isComparisonAvailable: filterDays !== null,
    },
  };
}

function bucketDailySeriesWeekly(series) {
  const buckets = [];
  for (let i = 0; i < series.length; i += 7) {
    const slice = series.slice(i, i + 7);
    const reps = slice.reduce((acc, r) => acc + r.reps, 0);
    const previousReps = slice.reduce((acc, r) => acc + r.previousReps, 0);
    const malas = slice.reduce((acc, r) => acc + r.malas, 0);
    const durationMs = slice.reduce((acc, r) => acc + r.durationMs, 0);
    const sessions = slice.reduce((acc, r) => acc + r.sessions, 0);
    const avgGoal = slice[0].goal * slice.length;
    buckets.push({
      dateKey: slice[0].dateKey,
      label: formatShortDate(slice[0].dateKey),
      reps,
      previousReps,
      malas,
      durationMs,
      sessions,
      goal: avgGoal,
      isToday: slice.some((r) => r.isToday),
    });
  }
  return buckets;
}
