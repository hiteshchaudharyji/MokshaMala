import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, Check } from 'lucide-react';
import { usePractice } from '../../context/PracticeContext';
import GoldenParticles from '../ambient/GoldenParticles';
import GoalCelebrationToast from '../mala/GoalCelebrationToast';
import MobileBottomNav from './MobileBottomNav';
import Navbar from './Navbar';

export default function AppShell({ children }) {
  const {
    settings,
    lastCountEvent,
    goalToast,
    dismissGoalToast,
    statusNotice,
    storageWarning,
  } = usePractice();

  return (
    <div className="relative flex min-h-svh flex-col" style={{ backgroundColor: 'var(--bg)' }}>
      {/* Subtle ambient golden motes drifting behind the interface */}
      <GoldenParticles
        enabled={settings.particlesEnabled}
        theme={settings.theme}
        burstSeq={lastCountEvent.seq}
        className="z-0 opacity-85"
      />

      <Navbar />

      {storageWarning && (
        <div
          className="relative z-20 border-b px-4 py-2 text-center text-xs"
          style={{
            backgroundColor: 'var(--danger-soft)',
            borderColor: 'var(--danger)',
            color: 'var(--danger)',
          }}
        >
          <span className="inline-flex items-center gap-2">
            <AlertTriangle className="h-3.5 w-3.5" />
            {storageWarning}
          </span>
        </div>
      )}

      <main className="relative z-10 flex-1 pb-24 md:pb-12">{children}</main>

      <MobileBottomNav />

      <GoalCelebrationToast toast={goalToast} onDismiss={dismissGoalToast} />

      {/* Quiet ephemeral action feedback toast */}
      <AnimatePresence>
        {statusNotice && (
          <motion.div
            key={statusNotice.id}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.2 }}
            className="fixed bottom-24 left-1/2 z-40 flex -translate-x-1/2 items-center gap-2 rounded-full border px-4 py-2 text-xs font-medium backdrop-blur-md md:bottom-6"
            style={{
              backgroundColor: 'var(--surface)',
              borderColor:
                statusNotice.tone === 'success' ? 'var(--border-gold)' : 'var(--border-strong)',
              color: 'var(--text)',
              boxShadow: 'var(--shadow-card)',
            }}
            role="status"
            aria-live="polite"
          >
            {statusNotice.tone === 'success' && (
              <Check className="h-3.5 w-3.5" style={{ color: 'var(--gold)' }} />
            )}
            <span className="whitespace-nowrap">{statusNotice.message}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
