import { AnimatePresence, motion } from 'framer-motion';
import { useApp } from '@/store/useApp';

const ICON = { success: '✨', error: '🫧', info: '💡' } as const;
const BG = { success: '#e6fff4', error: '#ffe9e9', info: '#eee8ff' } as const;

export function Toasts() {
  const toasts = useApp((s) => s.toasts);
  const dismiss = useApp((s) => s.dismissToast);
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-24 z-[90] flex flex-col items-center gap-2 px-4 md:bottom-6" aria-live="polite" role="status">
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10 }}
            className="pointer-events-auto flex max-w-md items-center gap-3 rounded-2xl px-4 py-3 text-ink shadow-xl"
            style={{ background: BG[t.tone] }}
            data-testid={`toast-${t.tone}`}
          >
            <span aria-hidden="true" className="text-2xl">{ICON[t.tone]}</span>
            <span className="font-semibold">{t.text}</span>
            <button className="ml-2 rounded-full px-2 py-1 text-sm font-bold underline" onClick={() => dismiss(t.id)} aria-label="Dismiss message">OK</button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
