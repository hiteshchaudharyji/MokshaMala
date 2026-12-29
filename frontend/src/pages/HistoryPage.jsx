import { useMemo, useState } from 'react';
import { Clock, Eye, Search, Trash2 } from 'lucide-react';
import SessionDetailModal from '../components/history/SessionDetailModal';
import PageTransition from '../components/layout/PageTransition';
import ConfirmModal from '../components/ui/ConfirmModal';
import EmptyState from '../components/ui/EmptyState';
import GlassCard from '../components/ui/GlassCard';
import { usePractice } from '../context/PracticeContext';
import { addDays, formatFullDate, formatTime, toLocalDateKey } from '../utils/dateUtils';
import { formatDuration } from '../utils/formatUtils';

const DATE_PRESETS = [
  { id: 'all', label: 'All dates' },
  { id: 'today', label: 'Today' },
  { id: '7d', label: 'Last 7 days' },
  { id: '30d', label: 'Last 30 days' },
];

export default function HistoryPage() {
  const { sessions, deleteSession, updateSessionNotes } = usePractice();

  const [query, setQuery] = useState('');
  const [datePreset, setDatePreset] = useState('all');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortBy, setSortBy] = useState('newest');
  const [selectedSession, setSelectedSession] = useState(null);
  const [pendingDelete, setPendingDelete] = useState(null);

  const filteredSessions = useMemo(() => {
    const todayKey = toLocalDateKey();
    const sevenDaysAgoKey = toLocalDateKey(addDays(new Date(), -6));
    const thirtyDaysAgoKey = toLocalDateKey(addDays(new Date(), -29));
    const q = query.trim().toLowerCase();

    const list = sessions.filter((s) => {
      if (statusFilter !== 'all' && s.status !== statusFilter) return false;

      if (fromDate && s.dateKey < fromDate) return false;
      if (toDate && s.dateKey > toDate) return false;

      if (!fromDate && !toDate) {
        if (datePreset === 'today' && s.dateKey !== todayKey) return false;
        if (datePreset === '7d' && s.dateKey < sevenDaysAgoKey) return false;
        if (datePreset === '30d' && s.dateKey < thirtyDaysAgoKey) return false;
      }

      if (q) {
        const hay = `${s.mantraName || ''} ${s.notes || ''} ${s.dateKey}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      switch (sortBy) {
        case 'oldest':
          return Date.parse(a.startedAt) - Date.parse(b.startedAt);
        case 'reps':
          return b.totalRepetitions - a.totalRepetitions;
        case 'duration':
          return b.durationMs - a.durationMs;
        default:
          return Date.parse(b.startedAt) - Date.parse(a.startedAt);
      }
    });
  }, [sessions, query, datePreset, fromDate, toDate, statusFilter, sortBy]);

  const summary = useMemo(
    () =>
      filteredSessions.reduce(
        (acc, s) => ({
          count: acc.count + 1,
          reps: acc.reps + s.totalRepetitions,
          malas: acc.malas + s.completedMalas,
          durationMs: acc.durationMs + s.durationMs,
        }),
        { count: 0, reps: 0, malas: 0, durationMs: 0 }
      ),
    [filteredSessions]
  );

  const clearFilters = () => {
    setQuery('');
    setDatePreset('all');
    setFromDate('');
    setToDate('');
    setStatusFilter('all');
    setSortBy('newest');
  };

  return (
    <PageTransition>
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1
              className="font-display text-4xl font-medium tracking-tight sm:text-5xl"
              style={{ color: 'var(--text)' }}
            >
              Session history
            </h1>
            <p className="mt-2 text-sm" style={{ color: 'var(--text-muted)' }}>
              Review, filter, reflect on, or manage every recorded chanting sitting
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-xs tabular-nums" style={{ color: 'var(--text-muted)' }}>
            <span>
              <strong className="font-mono font-medium" style={{ color: 'var(--text)' }}>
                {summary.count}
              </strong>{' '}
              {summary.count === 1 ? 'session' : 'sessions'}
            </span>
            <span>
              <strong className="font-mono font-medium" style={{ color: 'var(--text)' }}>
                {summary.reps.toLocaleString()}
              </strong>{' '}
              reps
            </span>
            <span>
              <strong className="font-mono font-medium" style={{ color: 'var(--gold)' }}>
                {summary.malas}
              </strong>{' '}
              malas
            </span>
            <span>{formatDuration(summary.durationMs)}</span>
          </div>
        </div>

        {/* Filter Controls */}
        <GlassCard className="mb-6 p-4 sm:p-5">
          <div className="grid gap-3 md:grid-cols-12">
            {/* Search */}
            <div className="relative md:col-span-4">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2"
                strokeWidth={1.6}
                style={{ color: 'var(--text-muted)' }}
              />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search mantra or note"
                className="h-10 w-full rounded-xl border pl-9 pr-3 text-sm outline-none transition-colors focus:border-[var(--gold)]"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  borderColor: 'var(--border-strong)',
                  color: 'var(--text)',
                }}
              />
            </div>

            {/* Custom date range */}
            <div className="flex items-center gap-2 md:col-span-4">
              <input
                type="date"
                aria-label="Filter from date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="h-10 w-full rounded-xl border px-2.5 text-xs outline-none focus:border-[var(--gold)]"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  borderColor: 'var(--border-strong)',
                  color: 'var(--text)',
                }}
              />
              <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                to
              </span>
              <input
                type="date"
                aria-label="Filter to date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="h-10 w-full rounded-xl border px-2.5 text-xs outline-none focus:border-[var(--gold)]"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  borderColor: 'var(--border-strong)',
                  color: 'var(--text)',
                }}
              />
            </div>

            {/* Status & Sort */}
            <div className="flex items-center gap-2 md:col-span-4">
              <select
                aria-label="Filter by status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="h-10 flex-1 rounded-xl border px-3 text-xs outline-none focus:border-[var(--gold)]"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  borderColor: 'var(--border-strong)',
                  color: 'var(--text)',
                }}
              >
                <option value="all" style={{ backgroundColor: 'var(--surface)', color: 'var(--text)' }}>All statuses</option>
                <option value="completed" style={{ backgroundColor: 'var(--surface)', color: 'var(--text)' }}>Completed mala</option>
                <option value="partial" style={{ backgroundColor: 'var(--surface)', color: 'var(--text)' }}>Partial</option>
              </select>

              <select
                aria-label="Sort sessions"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="h-10 flex-1 rounded-xl border px-3 text-xs outline-none focus:border-[var(--gold)]"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  borderColor: 'var(--border-strong)',
                  color: 'var(--text)',
                }}
              >
                <option value="newest" style={{ backgroundColor: 'var(--surface)', color: 'var(--text)' }}>Newest first</option>
                <option value="oldest" style={{ backgroundColor: 'var(--surface)', color: 'var(--text)' }}>Oldest first</option>
                <option value="reps" style={{ backgroundColor: 'var(--surface)', color: 'var(--text)' }}>Highest reps</option>
                <option value="duration" style={{ backgroundColor: 'var(--surface)', color: 'var(--text)' }}>Longest duration</option>
              </select>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {DATE_PRESETS.map((p) => {
                const active = !fromDate && !toDate && datePreset === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setFromDate('');
                      setToDate('');
                      setDatePreset(p.id);
                    }}
                    className="rounded-lg border px-2.5 py-1 text-xs transition-colors"
                    style={{
                      borderColor: active ? 'var(--gold)' : 'var(--border)',
                      backgroundColor: active ? 'var(--gold-soft)' : 'transparent',
                      color: active ? 'var(--gold)' : 'var(--text-muted)',
                    }}
                  >
                    {p.label}
                  </button>
                );
              })}
            </div>

            {(query || fromDate || toDate || statusFilter !== 'all' || datePreset !== 'all') && (
              <button
                type="button"
                onClick={clearFilters}
                className="text-xs transition-colors hover:text-[var(--gold)]"
                style={{ color: 'var(--text-muted)' }}
              >
                Clear filters
              </button>
            )}
          </div>
        </GlassCard>

        {/* Session Records */}
        <GlassCard className="overflow-hidden">
          {sessions.length === 0 ? (
            <EmptyState
              icon={Clock}
              title="No sessions recorded yet"
              description="Whenever you finish a chanting session, its date, start and end times, duration, malas, and notes will appear here."
              actionLabel="Go to counter"
              actionTo="/counter"
            />
          ) : filteredSessions.length === 0 ? (
            <EmptyState
              icon={Search}
              title="No matching sessions"
              description="No sessions match the selected filters. Adjust your date range or clear filters to view everything."
              actionLabel="Clear filters"
              onAction={clearFilters}
            />
          ) : (
            <>
              {/* Desktop Table */}
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr
                      className="border-b text-xs"
                      style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}
                    >
                      <th className="px-6 py-3.5 font-normal">Date</th>
                      <th className="px-4 py-3.5 font-normal">Time</th>
                      <th className="px-4 py-3.5 font-normal">Mantra</th>
                      <th className="px-4 py-3.5 text-right font-normal">Reps</th>
                      <th className="px-4 py-3.5 text-right font-normal">Malas</th>
                      <th className="px-4 py-3.5 text-right font-normal">Duration</th>
                      <th className="px-4 py-3.5 font-normal">Status</th>
                      <th className="px-6 py-3.5 text-right font-normal">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border)] tabular-nums">
                    {filteredSessions.map((s) => (
                      <tr
                        key={s.id}
                        onClick={() => setSelectedSession(s)}
                        className="cursor-pointer transition-colors hover:bg-[var(--surface-hover)]"
                        style={{ borderColor: 'var(--border)' }}
                      >
                        <td className="px-6 py-4 text-xs" style={{ color: 'var(--text-secondary)' }}>
                          {formatFullDate(s.dateKey)}
                        </td>
                        <td className="px-4 py-4 font-mono text-xs" style={{ color: 'var(--text-muted)' }}>
                          {formatTime(s.startedAt)} – {formatTime(s.endedAt)}
                        </td>
                        <td className="px-4 py-4">
                          <div className="font-medium" style={{ color: 'var(--text)' }}>
                            {s.mantraName || 'Om Namah Shivaya'}
                          </div>
                          {s.notes && (
                            <div
                              className="mt-0.5 max-w-[240px] truncate text-xs"
                              style={{ color: 'var(--text-muted)' }}
                            >
                              {s.notes}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-4 text-right font-mono font-medium" style={{ color: 'var(--text)' }}>
                          {s.totalRepetitions.toLocaleString()}
                        </td>
                        <td className="px-4 py-4 text-right font-mono" style={{ color: 'var(--gold)' }}>
                          {s.completedMalas}
                        </td>
                        <td className="px-4 py-4 text-right font-mono text-xs" style={{ color: 'var(--text-muted)' }}>
                          {formatDuration(s.durationMs)}
                        </td>
                        <td className="px-4 py-4 text-xs">
                          <span
                            className="inline-flex items-center gap-1.5"
                            style={{
                              color: s.status === 'completed' ? 'var(--gold)' : 'var(--text-muted)',
                            }}
                          >
                            <span
                              className="h-1.5 w-1.5 rounded-full"
                              style={{
                                backgroundColor:
                                  s.status === 'completed' ? 'var(--gold)' : 'var(--text-muted)',
                              }}
                            />
                            {s.status === 'completed' ? 'Completed' : 'Partial'}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right" onClick={(e) => e.stopPropagation()}>
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => setSelectedSession(s)}
                              aria-label="View session details"
                              className="rounded-lg p-1.5 transition-colors hover:bg-[var(--bg-elevated)]"
                              style={{ color: 'var(--text-muted)' }}
                            >
                              <Eye className="h-4 w-4" strokeWidth={1.6} />
                            </button>
                            <button
                              type="button"
                              onClick={() => setPendingDelete(s)}
                              aria-label="Delete session"
                              className="rounded-lg p-1.5 transition-colors hover:bg-[var(--danger-soft)] hover:text-[var(--danger)]"
                              style={{ color: 'var(--text-muted)' }}
                            >
                              <Trash2 className="h-4 w-4" strokeWidth={1.6} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile Card Stack */}
              <div className="divide-y divide-[var(--border)] md:hidden">
                {filteredSessions.map((s) => (
                  <div
                    key={s.id}
                    onClick={() => setSelectedSession(s)}
                    className="flex cursor-pointer flex-col gap-2.5 p-4 transition-colors active:bg-[var(--surface-hover)]"
                    style={{ borderColor: 'var(--border)' }}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="text-sm font-medium" style={{ color: 'var(--text)' }}>
                          {s.mantraName || 'Om Namah Shivaya'}
                        </div>
                        <div className="mt-0.5 text-xs tabular-nums" style={{ color: 'var(--text-muted)' }}>
                          {formatFullDate(s.dateKey)} · {formatTime(s.startedAt)} – {formatTime(s.endedAt)}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setPendingDelete(s);
                        }}
                        aria-label="Delete session"
                        className="rounded-lg p-1.5"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        <Trash2 className="h-4 w-4" strokeWidth={1.6} />
                      </button>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums">
                      <div className="flex items-center gap-3">
                        <span className="font-mono font-medium" style={{ color: 'var(--text)' }}>
                          {s.totalRepetitions.toLocaleString()} reps
                        </span>
                        <span className="font-mono" style={{ color: 'var(--gold)' }}>
                          {s.completedMalas} {s.completedMalas === 1 ? 'mala' : 'malas'}
                        </span>
                        <span style={{ color: 'var(--text-muted)' }}>
                          {formatDuration(s.durationMs)}
                        </span>
                      </div>
                      <span
                        className="inline-flex items-center gap-1"
                        style={{
                          color: s.status === 'completed' ? 'var(--gold)' : 'var(--text-muted)',
                        }}
                      >
                        <span
                          className="h-1.5 w-1.5 rounded-full"
                          style={{
                            backgroundColor:
                              s.status === 'completed' ? 'var(--gold)' : 'var(--text-muted)',
                          }}
                        />
                        {s.status === 'completed' ? 'Completed' : 'Partial'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </GlassCard>
      </div>

      <SessionDetailModal
        session={selectedSession}
        onClose={() => setSelectedSession(null)}
        onUpdateNotes={updateSessionNotes}
        onRequestDelete={(s) => {
          setSelectedSession(null);
          setPendingDelete(s);
        }}
      />

      <ConfirmModal
        open={Boolean(pendingDelete)}
        title="Delete this session?"
        description={
          pendingDelete
            ? `Permanently remove the ${pendingDelete.totalRepetitions.toLocaleString()}-repetition session from ${formatFullDate(
                pendingDelete.dateKey
              )}? All dashboard statistics and analytics will recalculate automatically.`
            : ''
        }
        confirmLabel="Delete session"
        danger
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => {
          if (pendingDelete) deleteSession(pendingDelete.id);
          setPendingDelete(null);
        }}
      />
    </PageTransition>
  );
}
