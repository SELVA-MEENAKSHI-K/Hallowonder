import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/Button';
import { MODULE_BY_ID } from '@/content/modules';
import { useMotionOK } from '@/store/useSettings';
import { motion } from 'framer-motion';

interface Props {
  moduleId: string;
  title?: string;
  subtitle: string;
  backTo?: string;
  backLabel?: string;
  actions?: ReactNode;
  children: ReactNode;
  wide?: boolean;
}

/** Shared module page frame: colourful header, back navigation, module identity. */
export function PageShell({ moduleId, title, subtitle, backTo = '/world', backLabel = 'Back to WonderWorld', actions, children, wide }: Props) {
  const m = MODULE_BY_ID[moduleId];
  const nav = useNavigate();
  const motionOK = useMotionOK();
  return (
    <div className={`mx-auto w-full px-4 pb-28 pt-4 md:pb-16 ${wide ? 'max-w-7xl' : 'max-w-6xl'}`}>
      <header
        className="relative mb-6 overflow-hidden rounded-[32px] p-5 shadow-2xl md:p-8"
        style={{ background: `linear-gradient(135deg, ${m.from}, ${m.to})`, color: m.ink }}
      >
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute -right-2 -top-4 select-none text-[7rem] opacity-30 md:text-[10rem]"
          animate={motionOK ? { y: [0, -14, 0], rotate: [0, 4, 0] } : undefined}
          transition={{ duration: 6, repeat: Infinity }}
        >
          {m.emoji}
        </motion.div>
        <Button variant="secondary" size="sm" onClick={() => (backTo ? nav(backTo) : nav(-1))} className="mb-3">
          <span aria-hidden="true">←</span> {backLabel}
        </Button>
        <p className="font-display text-sm font-bold uppercase tracking-widest opacity-80">Module {m.number}</p>
        <h1 className="relative text-4xl font-extrabold md:text-5xl">
          <span aria-hidden="true">{m.emoji} </span>
          {title ?? m.name}
        </h1>
        <p className="relative mt-2 max-w-2xl text-lg font-medium" style={{ color: m.ink }}>{subtitle}</p>
        {actions && <div className="relative mt-4 flex flex-wrap gap-3">{actions}</div>}
      </header>
      {children}
    </div>
  );
}
