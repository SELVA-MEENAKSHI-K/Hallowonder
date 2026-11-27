import { AnimatePresence, motion } from 'framer-motion';
import { useMotionOK } from '@/store/useSettings';

/** Full-screen "travelling" transition between the map and an environment. */
export function TravelOverlay({ open, title, emoji = '🌍', color = '#7c4dff' }: { open: boolean; title: string; emoji?: string; color?: string }) {
  const ok = useMotionOK();
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[95] grid place-items-center"
          style={{ background: `radial-gradient(circle at center, ${color}, #2a1b6e 70%)` }}
          initial={{ opacity: 0, scale: ok ? 1.15 : 1 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: ok ? 0.5 : 0.1 }}
          role="status"
          aria-live="assertive"
          data-testid="travel-overlay"
        >
          <div className="text-center">
            <motion.div className="text-8xl" animate={ok ? { rotate: 360, scale: [1, 1.15, 1] } : undefined} transition={{ duration: 2.2, repeat: Infinity, ease: 'linear' }} aria-hidden="true">{emoji}</motion.div>
            <p className="mt-4 font-display text-3xl font-extrabold">{title}</p>
            <p className="mt-1 text-lavender">Hold on to your lantern…</p>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
