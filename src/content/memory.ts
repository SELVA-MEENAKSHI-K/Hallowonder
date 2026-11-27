import type { MemoryKind } from '@/types';

export const PLANTS = [
  { id: 'marigold', label: 'Marigold', emoji: '🏵️', color: '#ffb300' },
  { id: 'sunflower', label: 'Sunflower', emoji: '🌻', color: '#ffd24a' },
  { id: 'moonflower', label: 'Moonflower', emoji: '🌙', color: '#b9a4ff' },
  { id: 'pumpkinvine', label: 'Pumpkin vine', emoji: '🎃', color: '#ff8a1f' },
  { id: 'starbloom', label: 'Star bloom', emoji: '⭐', color: '#ffe58a' },
  { id: 'rosebud', label: 'Rosebud', emoji: '🌹', color: '#ff7bb8' },
];
export const PLANT_BY_ID = Object.fromEntries(PLANTS.map((p) => [p.id, p]));

export const MOODS = ['😊', '🥰', '🤩', '😌', '🎉', '💖', '🔍', '💌'];
export const MEMORY_COLORS = ['#ffd24a', '#ffb3d1', '#b9a4ff', '#8fe3c0', '#ff8a1f', '#8ecbff'];

export const MEMORY_KINDS: { id: MemoryKind; label: string; emoji: string; prompt: string }[] = [
  { id: 'card', label: 'Memory card', emoji: '🃏', prompt: 'What happy moment would you like to keep?' },
  { id: 'message', label: 'Kind message', emoji: '💌', prompt: 'What kind or encouraging words would you like to save?' },
  { id: 'celebration', label: 'Imaginary celebration', emoji: '🎉', prompt: 'Describe a celebration you imagined or enjoyed.' },
  { id: 'discovery', label: 'Discovery', emoji: '🔍', prompt: 'What did you discover or learn?' },
];

export const GROWTH_LABEL = ['A tiny seed', 'A little sprout', 'Growing tall', 'In full bloom'];
