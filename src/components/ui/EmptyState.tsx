import type { ReactNode } from 'react';

export function EmptyState({ emoji, title, text, action }: { emoji: string; title: string; text: string; action?: ReactNode }) {
  return (
    <div className="panel mx-auto flex max-w-xl flex-col items-center gap-3 p-8 text-center" data-testid="empty-state">
      <div className="text-6xl animate-floaty" aria-hidden="true">{emoji}</div>
      <h3 className="text-2xl font-extrabold text-ink">{title}</h3>
      <p className="max-w-md text-base">{text}</p>
      {action}
    </div>
  );
}
