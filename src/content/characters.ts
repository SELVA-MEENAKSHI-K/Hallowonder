import type { AnimationKind, Expression, HauntCharacter, Species } from '@/types';

export const SPECIES: { id: Species; label: string; emoji: string; blurb: string }[] = [
  { id: 'ghost', label: 'Friendly Ghost', emoji: '👻', blurb: 'Floaty, giggly and great at hugs.' },
  { id: 'pumpkin', label: 'Pumpkin Pal', emoji: '🎃', blurb: 'Round, glowy and always cheerful.' },
  { id: 'bat', label: 'Cuddly Bat', emoji: '🦇', blurb: 'Soft wings, big ears, loves lullabies.' },
  { id: 'cat', label: 'Moon Cat', emoji: '🐱', blurb: 'Curious, cosy and full of purrs.' },
  { id: 'cloud', label: 'Cloud Sprite', emoji: '☁️', blurb: 'Fluffy and light, drifts where kindness is.' },
  { id: 'dragon', label: 'Baby Dragon', emoji: '🐲', blurb: 'Tiny sparkles instead of flames.' },
];

export const EXPRESSIONS: { id: Expression; label: string; emoji: string }[] = [
  { id: 'happy', label: 'Happy', emoji: '😊' },
  { id: 'excited', label: 'Excited', emoji: '🤩' },
  { id: 'silly', label: 'Silly', emoji: '😜' },
  { id: 'sleepy', label: 'Sleepy', emoji: '😴' },
  { id: 'calm', label: 'Calm', emoji: '😌' },
];

export const ANIMATIONS: { id: AnimationKind; label: string; emoji: string }[] = [
  { id: 'float', label: 'Float', emoji: '🎈' },
  { id: 'wave', label: 'Wave hello', emoji: '👋' },
  { id: 'dance', label: 'Dance', emoji: '💃' },
  { id: 'bounce', label: 'Bounce', emoji: '⛹️' },
];

export const COSTUMES: { id: string; label: string }[] = [
  { id: 'none', label: 'No costume' },
  { id: 'cape', label: 'Hero cape' },
  { id: 'scarf', label: 'Cosy scarf' },
  { id: 'bowtie', label: 'Bow tie' },
  { id: 'tutu', label: 'Twirly skirt' },
];

export const ACCESSORIES: { id: string; label: string }[] = [
  { id: 'none', label: 'Nothing extra' },
  { id: 'wizard-hat', label: 'Wizard hat' },
  { id: 'crown', label: 'Golden crown' },
  { id: 'flower-crown', label: 'Flower crown' },
  { id: 'party-hat', label: 'Party hat' },
  { id: 'glasses', label: 'Round glasses' },
  { id: 'lantern', label: 'Tiny lantern' },
  { id: 'wand', label: 'Star wand' },
];

export const PERSONALITIES = [
  'Cheerful and curious',
  'Gentle and caring',
  'Silly and playful',
  'Brave and kind',
  'Dreamy and creative',
  'Shy but very sweet',
  'Clever and helpful',
  'Calm and cosy',
];

export const PALETTE = ['#ffffff', '#ffd9a8', '#ffb3d1', '#b9a4ff', '#8fe3c0', '#ffd24a', '#ff8a1f', '#7c4dff', '#8ecbff', '#ff9bd8'];
export const ACCENTS = ['#ff8a1f', '#7c4dff', '#ff7bb8', '#2fbf8f', '#ffd24a', '#4aa8ff'];

export const MAX_NAME = 24;

export const BLANK_CHARACTER = (): Omit<HauntCharacter, 'id' | 'createdAt' | 'updatedAt'> => ({
  name: '',
  species: 'ghost',
  personality: PERSONALITIES[0],
  catchphrase: 'Boo-tiful day, isn’t it?',
  color: '#ffffff',
  accent: '#7c4dff',
  costume: 'none',
  accessory: 'none',
  expression: 'happy',
  animation: 'float',
});

export interface StarterFriend extends Omit<HauntCharacter, 'id' | 'createdAt' | 'updatedAt'> {
  key: string;
  story: string;
}

/** Imaginary creatures inspired by places (never depictions of real communities). */
export const STARTER_FRIENDS: StarterFriend[] = [
  { key: 'pippin', name: 'Pippin the Lamplight Ghost', species: 'ghost', personality: 'Gentle and caring', catchphrase: 'Mind the puddles, and the stars!', color: '#e9ecff', accent: '#ff6b6b', costume: 'scarf', accessory: 'lantern', expression: 'happy', animation: 'wave', inspiredBy: 'london', story: 'Pippin floats beside old street lamps and loves a misty autumn evening. A big red bus rumbling by always makes Pippin cheer.' },
  { key: 'glim', name: 'Glim the Turnip Lantern', species: 'pumpkin', personality: 'Brave and kind', catchphrase: 'A little light goes a long way!', color: '#d9f2a8', accent: '#2fbf8f', costume: 'none', accessory: 'lantern', expression: 'calm', animation: 'bounce', inspiredBy: 'dublin', story: 'Glim glows like the old turnip lanterns carved long ago. Glim lights up dark lanes so everyone can walk home together.' },
  { key: 'maple', name: 'Maple the Harbour Cat', species: 'cat', personality: 'Curious and cosy', catchphrase: 'Purrfect time for a story.', color: '#ffd9a8', accent: '#ff8a1f', costume: 'bowtie', accessory: 'wizard-hat', expression: 'excited', animation: 'dance', inspiredBy: 'salem', story: 'Maple likes to sit on garden walls and watch autumn leaves swirl. A good story is Maple’s favourite treat.' },
  { key: 'cempa', name: 'Cempa the Marigold Moth', species: 'bat', personality: 'Dreamy and creative', catchphrase: 'Follow the golden petals.', color: '#ffd24a', accent: '#ff8a1f', costume: 'none', accessory: 'flower-crown', expression: 'calm', animation: 'float', inspiredBy: 'mexico', story: 'Cempa is a soft-winged friend who loves golden flowers and warm family stories. Cempa reminds everyone to share their favourite memories.' },
  { key: 'pomo', name: 'Pomo the Neon Cloud', species: 'cloud', personality: 'Silly and playful', catchphrase: 'Sparkle-sparkle, wow!', color: '#ffb3d1', accent: '#4aa8ff', costume: 'bowtie', accessory: 'party-hat', expression: 'silly', animation: 'dance', inspiredBy: 'tokyo', story: 'Pomo loves city lights and creative costumes. Pomo changes outfits ten times a day and each one is brilliant.' },
  { key: 'wisp', name: 'Wisp the Hug Ghost', species: 'ghost', personality: 'Cheerful and curious', catchphrase: 'Hug o’clock!', color: '#ffffff', accent: '#ff7bb8', costume: 'cape', accessory: 'none', expression: 'happy', animation: 'wave', story: 'Wisp lives in Friendship Forest and gives the softest, fluffiest hugs in all of Dreamland.' },
  { key: 'ember', name: 'Ember the Sparkle Dragon', species: 'dragon', personality: 'Brave and kind', catchphrase: 'Sparkles, not flames!', color: '#8fe3c0', accent: '#ffd24a', costume: 'cape', accessory: 'crown', expression: 'excited', animation: 'bounce', story: 'Ember sneezes glitter and hiccups confetti. Everyone in Candy Castle adores them.' },
];

export function characterIntro(c: Pick<HauntCharacter, 'name' | 'personality' | 'species' | 'catchphrase' | 'accessory'>): string {
  const sp = SPECIES.find((s) => s.id === c.species)?.label.toLowerCase() ?? 'friend';
  const acc = ACCESSORIES.find((a) => a.id === c.accessory);
  const outfit = acc && acc.id !== 'none' ? ` Today they are wearing a ${acc.label.toLowerCase()}.` : '';
  return `Hello! I am ${c.name || 'a brand-new friend'}, a ${sp}. I am ${c.personality.toLowerCase()}.${outfit} I like to say: “${c.catchphrase}”`;
}
