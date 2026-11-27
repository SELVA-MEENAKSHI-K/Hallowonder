import type { CalendarItem } from './types';

const START = { month: 10, day: 1 };
const DAYS = 36; // Oct 1 .. Nov 5
const dayIndex = (month: number, day: number) => (month === 10 ? day - 1 : 31 + day - 1);
const MONTH = ['', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function daysUntilSeason(now = new Date()): { inSeason: boolean; days: number } {
  const y = now.getFullYear();
  const start = new Date(y, START.month - 1, START.day);
  const end = new Date(y, 10, 5, 23, 59);
  if (now >= start && now <= end) return { inSeason: true, days: 0 };
  const next = now < start ? start : new Date(y + 1, START.month - 1, START.day);
  return { inSeason: false, days: Math.ceil((next.getTime() - now.getTime()) / 86400000) };
}

export function FestivalCalendar({ items, selectedId, onSelect }: { items: CalendarItem[]; selectedId: string | null; onSelect: (id: string) => void }) {
  const ticks = [0, 4, 9, 14, 19, 24, 30, 31, 32, 35];
  const season = daysUntilSeason();
  const today = new Date();
  const todayIdx = today.getMonth() === 9 ? today.getDate() - 1 : today.getMonth() === 10 && today.getDate() <= 5 ? 31 + today.getDate() - 1 : -1;
  return (
    <section className="glass p-4 md:p-6" aria-labelledby="cal-title" data-testid="festival-calendar">
      <h2 id="cal-title" className="text-2xl font-extrabold">📅 Festival calendar</h2>
      <p className="mt-1 text-base">Celebrations around the world cluster near the end of October and the start of November. Dates for some events change every year, so always check the official sources before planning a visit.</p>
      <p className="mt-2 rounded-2xl bg-white/10 p-2 text-sm font-semibold" role="status">
        {season.inSeason ? '🎉 It is festival season right now!' : `🗓️ Festival season starts in ${season.days} day${season.days === 1 ? '' : 's'} (1 October). Stories are here all year round.`}
      </p>
      <div className="mt-4 overflow-x-auto scroll-hide">
        <div className="min-w-[640px]" aria-hidden="true">
          <div className="relative ml-36 h-6">
            {ticks.map((t) => (
              <span key={t} className="absolute -translate-x-1/2 text-xs font-bold text-lavender" style={{ left: `${((t + 0.5) / DAYS) * 100}%` }}>
                {t < 31 ? `Oct ${t + 1}` : `Nov ${t - 30}`}
              </span>
            ))}
          </div>
          <div className="relative">
            {todayIdx >= 0 && <div className="absolute bottom-0 top-0 z-10 w-0.5 bg-gold" style={{ left: `calc(9rem + (100% - 9rem) * ${(todayIdx + 0.5) / DAYS})` }} />}
            {items.map((it) => (
              <button key={it.id} tabIndex={-1} onClick={() => onSelect(it.id)} className={`flex w-full items-center rounded-xl py-1 text-left ${selectedId === it.id ? 'bg-white/20' : 'hover:bg-white/10'}`}>
                <span className="w-36 shrink-0 truncate pr-2 font-display text-sm font-bold">{it.label}</span>
                <span className="relative h-8 flex-1 rounded-lg bg-white/10">
                  {it.entries.map((e, i) => {
                    const s = dayIndex(e.month, e.day);
                    const en = dayIndex(e.endMonth ?? e.month, e.endDay ?? e.day);
                    return <span key={i} className="absolute top-1 h-6 rounded-full" style={{ left: `${(s / DAYS) * 100}%`, width: `max(${((en - s + 1) / DAYS) * 100}%, 12px)`, background: it.color, opacity: 0.95 }} />;
                  })}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
      <ul className="mt-4 grid gap-3 md:grid-cols-2">
        {items.map((it) => (
          <li key={it.id}>
            <button onClick={() => onSelect(it.id)} aria-pressed={selectedId === it.id} className={`h-full w-full rounded-2xl border-2 p-3 text-left ${selectedId === it.id ? 'border-gold bg-white/20' : 'border-white/20 bg-white/5 hover:bg-white/10'}`}>
              <span className="flex items-center gap-2 font-display font-extrabold"><span className="h-3 w-3 rounded-full" style={{ background: it.color }} aria-hidden="true" />{it.label}: {it.festival}</span>
              <span className="mt-1 block text-sm">
                {it.entries.map((e) => `${MONTH[e.month]} ${e.day}${e.endMonth ? ` to ${MONTH[e.endMonth]} ${e.endDay}` : ''}: ${e.label}`).join(' · ')}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
