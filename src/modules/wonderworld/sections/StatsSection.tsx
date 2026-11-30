import { useApp } from '@/store/useApp';

/** "Your adventure so far": six counts from what the explorer has already made. Moved intact from the old hub page. */
export function StatsSection() {
  const progress = useApp((s) => s.progress);
  const characters = useApp((s) => s.characters);
  const families = useApp((s) => s.families);
  const creations = useApp((s) => s.creations);
  const memories = useApp((s) => s.memories);
  const stats = [
    { label: 'Friends made', value: characters.length, emoji: '👻' },
    { label: 'Families', value: families.length, emoji: '🏡' },
    { label: 'Creations', value: creations.length, emoji: '🎨' },
    { label: 'Memories', value: memories.length, emoji: '🌻' },
    { label: 'Kind lanterns', value: progress.kindness.length, emoji: '🏮' },
    { label: 'Places visited', value: progress.visitedPlaces.length, emoji: '🧭' },
  ];
  return (
    <section aria-label="Your adventure so far">
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {stats.map((s) => (
          <li key={s.label} className="glass p-3 text-center">
            <div className="text-3xl" aria-hidden="true">{s.emoji}</div>
            <div className="font-display text-3xl font-extrabold">{s.value}</div>
            <div className="text-sm font-semibold text-lavender">{s.label}</div>
          </li>
        ))}
      </ul>
    </section>
  );
}
