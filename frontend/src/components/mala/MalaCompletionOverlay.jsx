import { AnimatePresence, motion } from 'framer-motion';
import { Check, RotateCw } from 'lucide-react';
import SacredMandala from '../ambient/SacredMandala';
import { formatDuration } from '../../utils/formatUtils';

export default function MalaCompletionOverlay({
  open,
  completedMalas = 1,
  sessionReps = 108,
  elapsedMs = 0,
  mantraName = '',
  onStartAnother,
  onFinishSession,
  onUndoLast,
}) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.35 }}
          className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden p-5"
          style={{
            backgroundColor: 'rgba(9, 9, 9, 0.84)',
            backdropFilter: 'blur(12px)',
            WebkitBackdropFilter: 'blur(12px)',
          }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="mala-complete-heading"
        >
          {/* Radiant slow-rotating sacred mandala behind the celebration */}
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <motion.div
              initial={{ scale: 0.72, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
              className="w-[560px] max-w-[95vw]"
            >
              <SacredMandala opacity={0.28} celebrate />
            </motion.div>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 w-full max-w-md rounded-3xl border p-8 text-center"
            style={{
              backgroundColor: 'rgba(21, 21, 21, 0.9)',
              borderColor: 'rgba(212, 175, 55, 0.36)',
              boxShadow: '0 28px 90px rgba(0, 0, 0, 0.72)',
            }}
          >
            <div className="relative mx-auto mb-5 w-fit">
              <img
                src="/mokshamala-logo.jpg"
                alt="MokshaMala"
                className="h-20 w-20 rounded-full border-2 object-cover object-[50%_22%]"
                style={{
                  borderColor: 'rgba(244, 214, 117, 0.6)',
                  boxShadow: '0 0 24px rgba(212, 175, 55, 0.28)',
                }}
              />
              <span
                className="absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full border-2"
                style={{
                  backgroundColor: '#D4AF37',
                  borderColor: '#151515',
                  color: '#090909',
                }}
              >
                <Check className="h-3.5 w-3.5" strokeWidth={2.4} />
              </span>
            </div>

            <div
              className="font-mono text-xs tracking-wide tabular-nums"
              style={{ color: '#D4AF37' }}
            >
              108 / 108 complete
            </div>

            <h2
              id="mala-complete-heading"
              className="mt-2 font-display text-4xl font-medium tracking-tight"
              style={{ color: '#F5F0E6' }}
            >
              Mala {completedMalas} complete
            </h2>

            <p
              className="mt-3 text-sm leading-relaxed"
              style={{ color: '#A49A87' }}
            >
              You completed a full sacred cycle of 108 repetitions
              {mantraName ? ` of ${mantraName}` : ''}. Take a slow breath before continuing.
            </p>

            {/* Session snapshot */}
            <div
              className="mt-6 grid grid-cols-3 divide-x rounded-2xl border py-3.5"
              style={{
                borderColor: 'rgba(245, 240, 230, 0.08)',
                backgroundColor: 'rgba(9, 9, 9, 0.5)',
              }}
            >
              <div className="px-2">
                <div className="font-mono text-lg font-medium tabular-nums" style={{ color: '#F5F0E6' }}>
                  {sessionReps}
                </div>
                <div className="mt-0.5 text-[11px]" style={{ color: '#A49A87' }}>
                  Session reps
                </div>
              </div>
              <div className="px-2" style={{ borderColor: 'rgba(245, 240, 230, 0.08)' }}>
                <div className="font-mono text-lg font-medium tabular-nums" style={{ color: '#F4D675' }}>
                  {completedMalas}
                </div>
                <div className="mt-0.5 text-[11px]" style={{ color: '#A49A87' }}>
                  Malas
                </div>
              </div>
              <div className="px-2" style={{ borderColor: 'rgba(245, 240, 230, 0.08)' }}>
                <div className="font-mono text-lg font-medium tabular-nums" style={{ color: '#F5F0E6' }}>
                  {formatDuration(elapsedMs)}
                </div>
                <div className="mt-0.5 text-[11px]" style={{ color: '#A49A87' }}>
                  Duration
                </div>
              </div>
            </div>

            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <button
                type="button"
                onClick={onStartAnother}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-medium transition-[opacity,transform] hover:opacity-90 active:scale-[0.98]"
                style={{ backgroundColor: '#D4AF37', color: '#090909' }}
              >
                <RotateCw className="h-4 w-4" strokeWidth={1.7} />
                Start another mala
              </button>
              <button
                type="button"
                onClick={onFinishSession}
                className="flex-1 rounded-xl border px-5 py-3 text-sm font-medium transition-colors hover:bg-white/5"
                style={{
                  borderColor: 'rgba(245, 240, 230, 0.16)',
                  color: '#F5F0E6',
                }}
              >
                Finish session
              </button>
            </div>

            {onUndoLast && (
              <button
                type="button"
                onClick={onUndoLast}
                className="mt-4 text-xs transition-colors hover:text-[#F5F0E6]"
                style={{ color: '#A49A87' }}
              >
                Undo last bead (return to 107 / 108)
              </button>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
