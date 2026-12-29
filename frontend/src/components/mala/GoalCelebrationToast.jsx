import { AnimatePresence, motion } from 'framer-motion';
import { Award, X } from 'lucide-react';

export default function GoalCelebrationToast({ toast, onDismiss }) {
  return (
    <AnimatePresence>
      {toast && (
        <motion.div
          initial={{ opacity: 0, y: -16, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -12, scale: 0.98 }}
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          className="fixed right-4 top-20 z-40 flex max-w-sm items-start gap-3 rounded-2xl border p-4"
          style={{
            backgroundColor: 'var(--surface)',
            borderColor: 'var(--border-gold)',
            boxShadow: 'var(--shadow-modal)',
          }}
          role="status"
          aria-live="polite"
        >
          <div
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border"
            style={{
              borderColor: 'var(--border-gold)',
              backgroundColor: 'var(--gold-soft)',
              color: 'var(--gold)',
            }}
          >
            <Award className="h-4 w-4" strokeWidth={1.6} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-sm font-medium" style={{ color: 'var(--text)' }}>
              Daily goal reached
            </div>
            <p className="mt-0.5 text-xs tabular-nums leading-relaxed" style={{ color: 'var(--text-muted)' }}>
              {toast.totalToday.toLocaleString()} / {toast.goalReps.toLocaleString()} repetitions completed today.
            </p>
          </div>
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss notification"
            className="rounded-lg p-1 transition-colors hover:bg-[var(--surface-hover)]"
            style={{ color: 'var(--text-muted)' }}
          >
            <X className="h-3.5 w-3.5" strokeWidth={1.6} />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
