import type { CelebrationKind, Statement, StatementKind, VerifiedSource } from '@/types';

export const KIND_INFO: Record<StatementKind, { label: string; emoji: string; bg: string; fg: string; help: string }> = {
  'verified-fact': { label: 'Verified fact', emoji: '✅', bg: '#d8f8e8', fg: '#0f5a38', help: 'Checked against a trusted source.' },
  'documented-practice': { label: 'Documented tradition', emoji: '📚', bg: '#e3ecff', fg: '#1b3a8a', help: 'A real custom described by trusted sources. Practices can vary between families and places.' },
  'fictional-character': { label: 'Fictional character', emoji: '🎭', bg: '#ffe3f1', fg: '#8a1b52', help: 'Made up for this story. Not a real person or historical figure.' },
  'imaginary-scenario': { label: 'Imaginary fun', emoji: '✨', bg: '#fff0c8', fg: '#7a4a00', help: 'Made up for fun. It did not really happen.' },
};

export const CELEBRATION_INFO: Record<CelebrationKind, { label: string; emoji: string }> = {
  'halloween-tradition': { label: 'Halloween celebration', emoji: '🎃' },
  'historical-festival': { label: 'Historical festival linked to Halloween', emoji: '📜' },
  'local-adaptation': { label: 'Local Halloween adaptation', emoji: '🎭' },
  'distinct-festival': { label: 'A different festival (not Halloween)', emoji: '🏵️' },
};

export function KindBadge({ kind }: { kind: StatementKind }) {
  const k = KIND_INFO[kind];
  return (
    <span className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-extrabold" style={{ background: k.bg, color: k.fg }} title={k.help} data-kind={kind}>
      <span aria-hidden="true">{k.emoji}</span> {k.label}
    </span>
  );
}

export function SourceChips({ ids, sources }: { ids?: string[]; sources: VerifiedSource[] }) {
  if (!ids?.length) return null;
  return (
    <span className="ml-1 inline-flex flex-wrap gap-1">
      {ids.map((id) => {
        const idx = sources.findIndex((s) => s.id === id);
        if (idx < 0) return null;
        return (
          <a key={id} href={`#src-${id}`} className="rounded-full bg-[#eee8ff] px-2 py-0.5 text-xs font-bold text-violet underline" aria-label={`Source ${idx + 1}: ${sources[idx].title}`}>
            [{idx + 1}]
          </a>
        );
      })}
    </span>
  );
}

export function StatementList({ items, sources }: { items: Statement[]; sources: VerifiedSource[] }) {
  return (
    <ul className="space-y-3">
      {items.map((s, i) => (
        <li key={i} className="rounded-2xl bg-white p-3">
          <p className="text-base text-ink">
            {s.text}
            <SourceChips ids={s.sourceIds} sources={sources} />
          </p>
          <div className="mt-1"><KindBadge kind={s.kind} /></div>
        </li>
      ))}
    </ul>
  );
}

export function SourceList({ sources }: { sources: VerifiedSource[] }) {
  return (
    <ol className="space-y-2" aria-label="Sources">
      {sources.map((s, i) => (
        <li key={s.id} id={`src-${s.id}`} className="rounded-2xl bg-white p-3 text-ink">
          <span className="font-bold">[{i + 1}] {s.title}</span>
          <span className="block text-sm">{s.publisher}</span>
          <a href={s.url} target="_blank" rel="noopener noreferrer" className="mt-1 inline-flex min-h-11 items-center gap-1 font-bold text-violet underline">
            Explore further <span aria-hidden="true">↗</span><span className="sr-only"> (opens in a new tab)</span>
          </a>
        </li>
      ))}
    </ol>
  );
}

export function Legend() {
  return (
    <details className="rounded-2xl bg-white/10 p-3">
      <summary className="cursor-pointer font-display font-bold">What do the labels mean?</summary>
      <ul className="mt-2 space-y-2">
        {(Object.keys(KIND_INFO) as StatementKind[]).map((k) => (
          <li key={k} className="flex flex-wrap items-center gap-2 text-sm"><KindBadge kind={k} /> <span>{KIND_INFO[k].help}</span></li>
        ))}
      </ul>
    </details>
  );
}
