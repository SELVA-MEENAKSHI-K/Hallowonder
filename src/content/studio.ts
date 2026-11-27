export const PUMPKIN_FACES = [
  { id: 'smile', label: 'Big smile' },
  { id: 'grin', label: 'Gappy grin' },
  { id: 'happy-eyes', label: 'Happy eyes' },
  { id: 'star-eyes', label: 'Star eyes' },
  { id: 'sleepy', label: 'Sleepy' },
  { id: 'silly', label: 'Silly tongue' },
];

export const PUMPKIN_SHAPES = [
  { id: 'round', label: 'Round' },
  { id: 'tall', label: 'Tall' },
  { id: 'wide', label: 'Wide' },
  { id: 'lumpy', label: 'Lumpy-bumpy' },
];

export const PUMPKIN_COLORS = ['#ff8a1f', '#ffb35c', '#ffd24a', '#ff9bd8', '#b9a4ff', '#8fe3c0', '#8ecbff', '#ffffff'];
export const PUMPKIN_DECOR = [
  { id: 'stars', label: 'Stars', emoji: '⭐' },
  { id: 'hearts', label: 'Hearts', emoji: '💖' },
  { id: 'leaves', label: 'Leaves', emoji: '🍂' },
  { id: 'flowers', label: 'Flowers', emoji: '🌼' },
  { id: 'dots', label: 'Rainbow dots', emoji: '🌈' },
  { id: 'hat', label: 'Wizard hat', emoji: '🧙' },
];

export const COSTUME_TOPS = [
  { id: 'cape', label: 'Star cape' },
  { id: 'robe', label: 'Wizard robe' },
  { id: 'tunic', label: 'Garden tunic' },
  { id: 'kimono-style', label: 'Festival jacket' },
  { id: 'poncho', label: 'Marigold poncho' },
  { id: 'coat', label: 'Autumn coat' },
];
export const COSTUME_HEADS = [
  { id: 'wizard-hat', label: 'Wizard hat' },
  { id: 'crown', label: 'Crown' },
  { id: 'flower-crown', label: 'Flower crown' },
  { id: 'top-hat', label: 'Top hat' },
  { id: 'leaf-hat', label: 'Leaf hat' },
  { id: 'party-hat', label: 'Party hat' },
];
export const COSTUME_EXTRAS = [
  { id: 'wings', label: 'Butterfly wings', emoji: '🦋' },
  { id: 'wand', label: 'Star wand', emoji: '🪄' },
  { id: 'lantern', label: 'Lantern', emoji: '🏮' },
  { id: 'umbrella', label: 'Umbrella', emoji: '☂️' },
  { id: 'fan', label: 'Paper fan', emoji: '🪭' },
  { id: 'flower', label: 'Marigold', emoji: '🏵️' },
];
export const SKIN_TONES = ['#ffe0c2', '#f1c27d', '#c68642', '#8d5524', '#5a3825', '#e0e7ff'];
export const COSTUME_COLORS = ['#7c4dff', '#ff8a1f', '#ff7bb8', '#2fbf8f', '#ffd24a', '#4aa8ff', '#e24a4a', '#f4f0ff'];

export const HOUSE_STYLES = [
  { id: 'cottage', label: 'Pumpkin cottage' },
  { id: 'tower', label: 'Moon tower' },
  { id: 'cloud-house', label: 'Cloud cabin' },
  { id: 'mushroom', label: 'Mushroom home' },
];
export const HOUSE_COLORS = ['#ffb35c', '#ffb3d1', '#b9a4ff', '#8fe3c0', '#ffd24a', '#8ecbff', '#ff9bd8', '#f4f0ff'];
export const HOUSE_ROOFS = ['#7c4dff', '#ff8a1f', '#2fbf8f', '#e24a4a', '#4aa8ff', '#ff7bb8'];
export const HOUSE_DECOR = [
  { id: 'lanterns', label: 'Lanterns', emoji: '🏮' },
  { id: 'pumpkins', label: 'Pumpkins', emoji: '🎃' },
  { id: 'garland', label: 'Leaf garland', emoji: '🍁' },
  { id: 'butterflies', label: 'Butterflies', emoji: '🦋' },
  { id: 'stars', label: 'Hanging stars', emoji: '⭐' },
  { id: 'flowers', label: 'Window flowers', emoji: '🌸' },
];

/** Destination-inspired creative sets. They suggest ideas and apply a ready-made look, not stereotypes. */
export interface InspirationSet {
  id: string;
  label: string;
  emoji: string;
  note: string;
  pumpkin: { color: string; face: string; shape: string; decor: string[] };
  costume: { top: string; head: string; extras: string[]; color: string };
  house: { style: string; color: string; roof: string; decor: string[] };
}

export const INSPIRATION_SETS: InspirationSet[] = [
  { id: 'london', label: 'Autumn London', emoji: '🚌', note: 'Warm street-lamp glow, leafy streets and big red buses.', pumpkin: { color: '#ff8a1f', face: 'smile', shape: 'round', decor: ['leaves'] }, costume: { top: 'coat', head: 'top-hat', extras: ['umbrella', 'lantern'], color: '#e24a4a' }, house: { style: 'tower', color: '#ffb35c', roof: '#e24a4a', decor: ['lanterns', 'garland'] } },
  { id: 'dublin', label: 'Samhain Lanterns', emoji: '🏮', note: 'Long ago, people in Ireland carved lanterns from turnips. Pumpkins came later.', pumpkin: { color: '#ffd24a', face: 'happy-eyes', shape: 'lumpy', decor: ['stars'] }, costume: { top: 'robe', head: 'leaf-hat', extras: ['lantern'], color: '#2fbf8f' }, house: { style: 'cottage', color: '#8fe3c0', roof: '#2fbf8f', decor: ['lanterns', 'pumpkins'] } },
  { id: 'salem', label: 'Salem Autumn', emoji: '🍁', note: 'Autumn leaves, harvest colours and creative costume parades.', pumpkin: { color: '#ffb35c', face: 'grin', shape: 'tall', decor: ['leaves', 'hat'] }, costume: { top: 'cape', head: 'wizard-hat', extras: ['wand'], color: '#7c4dff' }, house: { style: 'cottage', color: '#ffb3d1', roof: '#7c4dff', decor: ['pumpkins', 'garland'] } },
  { id: 'mexico', label: 'Marigold Memories', emoji: '🏵️', note: 'Bright marigolds and paper decorations help families remember loved ones.', pumpkin: { color: '#ffd24a', face: 'sleepy', shape: 'wide', decor: ['flowers', 'dots'] }, costume: { top: 'poncho', head: 'flower-crown', extras: ['flower'], color: '#ff7bb8' }, house: { style: 'cottage', color: '#ff9bd8', roof: '#ff8a1f', decor: ['flowers', 'garland', 'lanterns'] } },
  { id: 'tokyo', label: 'Neon Costume City', emoji: '🌃', note: 'Glowing lights and wonderfully creative costumes.', pumpkin: { color: '#b9a4ff', face: 'star-eyes', shape: 'round', decor: ['stars', 'dots'] }, costume: { top: 'kimono-style', head: 'party-hat', extras: ['fan', 'wings'], color: '#4aa8ff' }, house: { style: 'tower', color: '#b9a4ff', roof: '#ff7bb8', decor: ['stars', 'lanterns'] } },
];
