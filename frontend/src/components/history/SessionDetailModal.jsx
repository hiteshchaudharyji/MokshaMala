import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Trash2, X } from 'lucide-react';
import { formatFullDate, formatTimeWithSeconds } from '../../utils/dateUtils';
import { formatDecimal, formatDuration } from '../../utils/formatUtils';

export default function SessionDetailModal({
  session,
  onClose,
  onUpdateNotes,
  onRequestDelete,
}) {
  const [notesDraft, setNotesDraft] = useState('');

  useEffect(() => {
    setNotesDraft(session?.notes || '');
  }, [session]);

  useEffect(() => {
    if (!session) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [session, onClose]);

  const repsPerMinute =
    session && session.durationMs > 0
      ? session.totalRepetitions / (session.durationMs / 60000)
      : 0;
  const secondsPerBead =
    session && session.totalRepetitions > 0
      ? session.durationMs / 1000 / session.totalRepetitions
      : 0;

  return (
    <AnimatePresence>
      {session && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-labelledby="session-detail-title"
        >
          <motion.div
            initial={{ opacity: 0, y: 14, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-2xl border p-6"
            style={{
              backgroundColor: 'var(--surface)',
              borderColor: 'var(--border-strong)',
              boxShadow: 'var(--shadow-modal)',
            }}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-xs">
                  <span
                    className="inline-flex items-center gap-1.5 font-medium"
                    style={{
                      color: session.status === 'completed' ? 'var(--gold)' : 'var(--text-muted)',
                    }}
                  >
                    <span
                      className="h-1.5 w-1.5 rounded-full"
                      style={{
                        backgroundColor:
                          session.status === 'completed' ? 'var(--gold)' : 'var(--text-muted)',
                      }}
                    />
                    {session.status === 'completed' ? 'Completed mala' : 'Partial session'}
                  </span>
                  <span style={{ color: 'var(--border-strong)' }}>·</span>
                  <span style={{ color: 'var(--text-muted)' }}>
                    {formatFullDate(session.dateKey)}
                  </span>
                </div>
                <h2
                  id="session-detail-title"
                  className="mt-1.5 font-display text-3xl font-medium"
                  style={{ color: 'var(--text)' }}
                >
                  {session.mantraName || 'Om Namah Shivaya'}
                </h2>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close session details"
                className="rounded-lg p-1.5 transition-colors hover:bg-[var(--surface-hover)]"
                style={{ color: 'var(--text-muted)' }}
              >
                <X className="h-4 w-4" strokeWidth={1.6} />
              </button>
            </div>

            <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {[
                { label: 'Repetitions', value: session.totalRepetitions.toLocaleString() },
                { label: 'Completed malas', value: String(session.completedMalas) },
                { label: 'Duration', value: formatDuration(session.durationMs) },
                { label: 'Started', value: formatTimeWithSeconds(session.startedAt) },
                { label: 'Ended', value: formatTimeWithSeconds(session.endedAt) },
                { label: 'Average pace', value: `${formatDecimal(secondsPerBead, 1)}s / bead` },
              ].map((item) => (
                <div
                  key={item.label}
                  className="rounded-xl border px-3.5 py-3"
                  style={{
                    backgroundColor: 'var(--bg-elevated)',
                    borderColor: 'var(--border)',
                  }}
                >
                  <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                    {item.label}
                  </div>
                  <div
                    className="mt-1 font-mono text-sm font-medium tabular-nums"
                    style={{ color: 'var(--text)' }}
                  >
                    {item.value}
                  </div>
                </div>
              ))}
            </div>

            {repsPerMinute > 0 && (
              <p className="mt-3 font-mono text-[11px] tabular-nums" style={{ color: 'var(--text-muted)' }}>
                Cadence: {formatDecimal(repsPerMinute, 1)} repetitions per minute
              </p>
            )}

            <div className="mt-5">
              <label
                htmlFor="session-note-input"
                className="block text-xs font-medium"
                style={{ color: 'var(--text-secondary)' }}
              >
                Reflection note
              </label>
              <textarea
                id="session-note-input"
                rows={3}
                value={notesDraft}
                onChange={(e) => setNotesDraft(e.target.value)}
                placeholder="Write a brief note on stillness, focus, or intention"
                className="mt-2 w-full resize-none rounded-xl border px-3.5 py-2.5 text-sm outline-none transition-colors focus:border-[var(--gold)]"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  borderColor: 'var(--border-strong)',
                  color: 'var(--text)',
                }}
              />
            </div>

            <div className="mt-6 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => onRequestDelete?.(session)}
                className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium transition-colors hover:bg-[var(--danger-soft)]"
                style={{ color: 'var(--danger)' }}
              >
                <Trash2 className="h-3.5 w-3.5" strokeWidth={1.6} />
                Delete
              </button>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl border px-4 py-2 text-sm font-medium transition-colors hover:bg-[var(--surface-hover)]"
                  style={{
                    borderColor: 'var(--border-strong)',
                    color: 'var(--text-secondary)',
                  }}
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onUpdateNotes?.(session.id, notesDraft);
                    onClose?.();
                  }}
                  className="rounded-xl px-4 py-2 text-sm font-medium transition-[opacity,transform] hover:opacity-90 active:scale-[0.98]"
                  style={{ backgroundColor: 'var(--gold)', color: 'var(--on-gold)' }}
                >
                  Save note
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
