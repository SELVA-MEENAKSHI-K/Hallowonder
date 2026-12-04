import { Button } from '@/components/ui/Button';
import { SPECIES } from '@/content/characters';
import { CharacterBadge } from '../HappyHaunts.glade';
import type { HauntCharacter } from '@/types';

interface Props {
  friends: HauntCharacter[];
  /** Index of the first of the 2 shown. */
  page: number;
  onPage: (p: number) => void;
  onView: (id: string) => void;
  onEdit: (c: HauntCharacter) => void;
  onCopy: (c: HauntCharacter) => void;
  onDelete: (c: HauntCharacter) => void;
}

/** The Friendship Meadow's friend list: 2 at a time (Previous / Next), but every friend is always in the
 * accessible list underneath, exactly as the old page's `character-list` was. */
export function FriendCard({ friends, page, onPage, onView, onEdit, onCopy, onDelete }: Props) {
  const pageSize = 2;
  const maxPage = Math.max(0, Math.ceil(friends.length / pageSize) - 1);
  const visible = friends.slice(page * pageSize, page * pageSize + pageSize);
  return (
    <div className="pointer-events-auto glass-dark max-h-[48svh] w-[min(24rem,calc(100vw-1.5rem))] overflow-y-auto p-4" data-testid="meadow-panel">
      <div className="mb-2 flex items-center justify-between gap-2">
        <button type="button" className="btn btn-ghost btn-icon" onClick={() => onPage(Math.max(0, page - 1))} disabled={page <= 0} aria-label="Previous friend" data-testid="meadow-prev">◀</button>
        <p className="text-sm font-bold text-white">Your friends ({friends.length})</p>
        <button type="button" className="btn btn-ghost btn-icon" onClick={() => onPage(Math.min(maxPage, page + 1))} disabled={page >= maxPage} aria-label="Next friend" data-testid="meadow-next">▶</button>
      </div>
      {friends.length === 0 && <p className="text-sm text-lavender">No friends here yet. Hatch an egg at the Nest!</p>}
      <div className="mb-3 flex flex-col gap-2">
        {visible.map((c) => (
          <div key={c.id} className="panel-soft flex items-center gap-2 p-2">
            <CharacterBadge c={c} size={44} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-extrabold text-white">{c.name}</p>
              <p className="truncate text-xs text-lavender">{SPECIES.find((s) => s.id === c.species)?.label}</p>
            </div>
            <Button size="sm" variant="secondary" onClick={() => onView(c.id)}>View</Button>
          </div>
        ))}
      </div>
      {/* Every friend, always, so a screen reader or the keyboard can reach one not currently in the 2-at-a-time view.
          Visually compact (not sr-only): it is the full, accessible twin of the meadow, matching the ids and roles the
          HappyHaunts regression has always used. */}
      <ul className="flex flex-col gap-1" data-testid="character-list">
        {friends.map((c) => (
          <li key={c.id} className="flex flex-wrap items-center gap-1 border-t border-white/10 py-1 text-xs" aria-label={`Profile card for ${c.name}`}>
            <h3 className="mr-auto truncate font-bold text-white">{c.name}</h3>
            <Button size="sm" variant="secondary" onClick={() => onEdit(c)}>✏️ Edit</Button>
            <Button size="sm" variant="secondary" onClick={() => onCopy(c)}>📄 Copy</Button>
            <Button size="sm" variant="danger" onClick={() => onDelete(c)} aria-label={`Delete ${c.name}`}>🗑️</Button>
          </li>
        ))}
      </ul>
    </div>
  );
}
