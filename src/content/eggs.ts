import type { Species } from '@/types';

/** One egg per species. `base` is the shell colour, `mark` the colour of its pattern. */
export interface EggDesign {
  species: Species;
  label: string;
  pattern: 'mist' | 'ribs' | 'moons' | 'stripes' | 'puffs' | 'scales';
  base: string;
  mark: string;
}

export const EGGS: EggDesign[] = [
  { species: 'ghost', label: 'Friendly Ghost egg', pattern: 'mist', base: '#f3f1ff', mark: '#c9bfff' },
  { species: 'pumpkin', label: 'Pumpkin Pal egg', pattern: 'ribs', base: '#ffb35c', mark: '#ff8a1f' },
  { species: 'bat', label: 'Cuddly Bat egg', pattern: 'moons', base: '#b9a4ff', mark: '#fff0a8' },
  { species: 'cat', label: 'Moon Cat egg', pattern: 'stripes', base: '#fff0d8', mark: '#e2a86a' },
  { species: 'cloud', label: 'Cloud Sprite egg', pattern: 'puffs', base: '#d6ecff', mark: '#ffffff' },
  { species: 'dragon', label: 'Baby Dragon egg', pattern: 'scales', base: '#8fe3c0', mark: '#ffd24a' },
];

export const EGG_BY_SPECIES: Record<Species, EggDesign> = Object.fromEntries(EGGS.map((e) => [e.species, e])) as Record<Species, EggDesign>;
