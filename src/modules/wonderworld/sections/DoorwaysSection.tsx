import { Link } from 'react-router-dom';
import { Reveal } from '@/components/ui/Reveal';
import { MODULES } from '@/content/modules';
import { useMotionOK } from '@/store/useSettings';

/** "All the doorways": one card per module. Also the 2D way in when 3D is unavailable. Moved intact from the old hub page. */
export function DoorwaysSection() {
  const motionOK = useMotionOK();
  return (
    <section aria-labelledby="mods">
      <h2 id="mods" className="mb-4 text-3xl font-extrabold">All the doorways</h2>
      <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {MODULES.map((m, i) => (
          <li key={m.id}>
            <Reveal delay={motionOK ? i * 0.04 : 0}>
              <Link to={m.path} className="group flex h-full gap-4 rounded-[28px] p-5 transition-transform hover:-translate-y-1" style={{ background: `linear-gradient(135deg, ${m.from}, ${m.to})`, color: m.ink }}>
                <span className="text-5xl transition-transform group-hover:rotate-6 group-hover:scale-110" aria-hidden="true">{m.emoji}</span>
                <span>
                  <span className="block font-display text-sm font-bold opacity-80">Module {m.number}</span>
                  <span className="block font-display text-2xl font-extrabold">{m.name}</span>
                  <span className="mt-1 block text-base font-medium">{m.blurb}</span>
                </span>
              </Link>
            </Reveal>
          </li>
        ))}
      </ul>
    </section>
  );
}
