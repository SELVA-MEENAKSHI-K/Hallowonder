import { useEffect, useRef, useState } from 'react';
import { festivalAudio } from '@/services/audio/festivalEngine';
import { LYRICS } from '@/services/audio/festivalSongs';
import { translate } from '@/lib/i18n';
import { useSettings } from '@/store/useSettings';

/**
 * Karaoke-style word-by-word lyric highlighting for Singing Show and the Grand Finale (A3: also
 * published to a screen-reader live region, not only shown visually). Reads `LYRICS`/`festivalAudio.beat()`
 * directly; no props needed beyond `active`.
 */
export function LyricsPanel({ active }: { active: boolean }) {
  const locale = useSettings((s) => s.locale);
  const [line, setLine] = useState(0);
  const [onWords, setOnWords] = useState<Set<number>>(new Set());
  const raf = useRef<number>();

  useEffect(() => {
    if (!active) return;
    const loop = () => {
      const b = festivalAudio.beat() % 64;
      const li = Math.floor(b / 8);
      setLine(li);
      const on = new Set<number>();
      LYRICS[li]?.forEach((n, i) => { if (b >= li * 8 + n.at) on.add(i); });
      setOnWords(on);
      raf.current = requestAnimationFrame(loop);
    };
    raf.current = requestAnimationFrame(loop);
    return () => { if (raf.current) cancelAnimationFrame(raf.current); };
  }, [active]);

  if (!active) return null;
  const current = LYRICS[line] ?? [];
  const next = LYRICS[(line + 1) % LYRICS.length] ?? [];
  const currentText = current.map((n) => n.s.replace(/-$/, '')).join(' ');
  const nextText = next.map((n) => (n.s.endsWith('-') ? n.s.slice(0, -1) : n.s + ' ')).join('');

  return (
    <div className="pointer-events-none mx-auto max-w-xl rounded-3xl bg-black/40 px-5 py-3 text-center backdrop-blur" aria-hidden="true">
      <p className="font-display text-xl font-extrabold text-white sm:text-2xl">
        {current.map((n, i) => (
          <span key={i} className={`mr-1 inline-block transition-colors ${onWords.has(i) ? 'text-gold' : 'text-white/70'}`}>
            {n.s.replace(/-$/, '')}
          </span>
        ))}
      </p>
      <p className="mt-1 text-sm text-white/50">{nextText}</p>
      {/* A3: the same text reaches screen readers via a live region, independent of the visual highlight. */}
      <p className="sr-only" role="status" aria-live="polite">{translate('hhf.lyrics', locale)}: {currentText}</p>
    </div>
  );
}
