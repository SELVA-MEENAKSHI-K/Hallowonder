import { useMemo } from 'react';
import { useApp } from '@/store/useApp';
import { buildCast, type CastMember, type CastOptions } from './cast';

/**
 * The explorer's cast for use in any scene: their characters, then family members, then starter friends if they have none yet.
 * Memoised on the saved data, so a scene only updates when the cast really changes.
 */
export function useCast(options: CastOptions = {}): CastMember[] {
  const characters = useApp((s) => s.characters);
  const families = useApp((s) => s.families);
  const { limit, includeStarters, dedupeLinked } = options;
  const preferKey = options.prefer?.join('|') ?? '';
  return useMemo(
    () => buildCast(characters, families, { limit, includeStarters, dedupeLinked, prefer: preferKey ? preferKey.split('|') : undefined }),
    [characters, families, limit, includeStarters, dedupeLinked, preferKey],
  );
}
