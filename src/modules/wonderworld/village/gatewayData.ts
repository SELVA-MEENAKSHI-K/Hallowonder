import { MODULES } from '@/content/modules';
import { evenChapters, type Chapter } from '@/three/world/chapters';
import { translate, type TKey } from '@/lib/i18n';
import type { Locale } from '@/types';

/** The seven landmarks, in road order. Chapter 0 is the arrival square. */
export interface GatewayInfo {
  id: string;
  /** 0..6, the position along the road. */
  index: number;
  /** 1..7, the chapter that shows it. */
  chapter: number;
  path: string;
  name: string;
  emoji: string;
  blurb: string;
  from: string;
  to: string;
  ink: string;
  glow: string;
}

export const GATEWAYS: GatewayInfo[] = MODULES.map((m, i) => ({ id: m.id, index: i, chapter: i + 1, path: m.path, name: m.name, emoji: m.emoji, blurb: m.blurb, from: m.from, to: m.to, ink: m.ink, glow: m.portalColor }));

export const GATEWAY_BY_ID: Record<string, GatewayInfo> = Object.fromEntries(GATEWAYS.map((g) => [g.id, g]));

/** The numbers shown on the landmarks' plaques. All come from data the app already stores. */
export interface Counts {
  characters: number;
  families: number;
  creations: number;
  memories: number;
  kindness: number;
  places: number;
}

export const EMPTY_COUNTS: Counts = { characters: 0, families: 0, creations: 0, memories: 0, kindness: 0, places: 0 };

type Plaque = { counter: keyof Counts | null; zero: TKey; one: TKey; many: TKey };

const PLAQUES: Record<string, Plaque> = {
  happyhaunts: { counter: 'characters', zero: 'ww.plaque.friends.zero', one: 'ww.plaque.friends.one', many: 'ww.plaque.friends.many' },
  families: { counter: 'families', zero: 'ww.plaque.families.zero', one: 'ww.plaque.families.one', many: 'ww.plaque.families.many' },
  dreamland: { counter: 'places', zero: 'ww.plaque.places.zero', one: 'ww.plaque.places.one', many: 'ww.plaque.places.many' },
  kindness: { counter: 'kindness', zero: 'ww.plaque.lanterns.zero', one: 'ww.plaque.lanterns.one', many: 'ww.plaque.lanterns.many' },
  studio: { counter: 'creations', zero: 'ww.plaque.creations.zero', one: 'ww.plaque.creations.one', many: 'ww.plaque.creations.many' },
  memory: { counter: 'memories', zero: 'ww.plaque.memories.zero', one: 'ww.plaque.memories.one', many: 'ww.plaque.memories.many' },
  wonderfest: { counter: null, zero: 'ww.plaque.fest', one: 'ww.plaque.fest', many: 'ww.plaque.fest' },
};

/** The plaque line for a landmark. Counts are shown as "so far", and zero is an invitation, never a shortfall. */
export function plaqueText(id: string, counts: Counts, locale: Locale = 'en'): string {
  const p = PLAQUES[id];
  if (!p) return '';
  const n = p.counter ? Math.max(0, Math.floor(counts[p.counter])) : 0;
  const key = !p.counter || n > 1 ? p.many : n === 1 ? p.one : p.zero;
  return translate(key, locale).replace('{n}', String(n));
}

/** The eight chapters: the arrival square, then the seven landmarks. */
export function villageChapters(locale: Locale = 'en'): Chapter[] {
  return evenChapters([{ id: 'arrival', label: translate('ww.chapter.arrival', locale) }, ...GATEWAYS.map((g) => ({ id: g.id, label: g.name }))]);
}
