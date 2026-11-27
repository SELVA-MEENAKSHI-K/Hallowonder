import type { Species } from '@/types';

export interface FantasyObject {
  id: string;
  label: string;
  emoji: string;
  position: [number, number, number];
  shape: 'pumpkin' | 'star' | 'gem' | 'flower' | 'lantern' | 'candy' | 'mushroom' | 'note' | 'key';
  color: string;
  message: string;
}
export interface FantasyLocation {
  id: string;
  name: string;
  emoji: string;
  mapPosition: [number, number, number];
  tagline: string;
  description: string;
  palette: { sky: string; fog: string; ground: string; accent: string; light: string };
  props: ('pumpkin' | 'house' | 'tree' | 'lantern' | 'cloud' | 'candy' | 'flower' | 'mushroom' | 'star' | 'castle' | 'butterfly' | 'firefly')[];
  character: { name: string; species: Species; color: string; accent: string; lines: string[] };
  objects: FantasyObject[];
}

export const FANTASY_LOCATIONS: FantasyLocation[] = [
  {
    id: 'pumpkin-town', name: 'Pumpkin Town', emoji: '🎃', mapPosition: [-6.2, 0.2, 0.8],
    tagline: 'Where every doorstep glows.',
    description: 'Round orange houses, curly chimneys and a market square where pumpkins are given as hugs. The mayor is a giggling ghost named Mayor Marshmallow.',
    palette: { sky: '#3b2a8c', fog: '#7f5fd0', ground: '#ffb35c', accent: '#ff8a1f', light: '#ffd9a8' },
    props: ['pumpkin', 'house', 'lantern', 'tree', 'butterfly'],
    character: { name: 'Mayor Marshmallow', species: 'ghost', color: '#ffffff', accent: '#ff8a1f', lines: ['Welcome to Pumpkin Town! Our rule is: smile first, hello second.', 'Every pumpkin here has a name. Have you met Gerald? He is the shy one near the fountain.', 'Find our three town treasures and you will become an honorary neighbour!'] },
    objects: [
      { id: 'golden-pumpkin', label: 'Golden Pumpkin', emoji: '🎃', position: [-2.2, 0.5, 1.5], shape: 'pumpkin', color: '#ffd24a', message: 'The Golden Pumpkin glows when someone does a kind deed. Today it is humming happily!' },
      { id: 'welcome-lantern', label: 'Welcome Lantern', emoji: '🏮', position: [2.0, 1.1, -0.5], shape: 'lantern', color: '#ff8a1f', message: 'This lantern is lit for every new visitor. It is lit for you right now!' },
      { id: 'market-key', label: 'Market Square Key', emoji: '🗝️', position: [0.4, 0.4, 2.4], shape: 'key', color: '#ffd24a', message: 'It unlocks the Hug Market, where you can swap one smile for one pumpkin muffin.' },
    ],
  },
  {
    id: 'friendship-forest', name: 'Friendship Forest', emoji: '🌳', mapPosition: [-3.4, 0.1, -2.6],
    tagline: 'Dark forests become friendship forests.',
    description: 'Tall trees with glowing leaves, fireflies that write hello in the air and friendly mushroom houses. Everyone is welcome and nobody is ever lost for long.',
    palette: { sky: '#1f2f7a', fog: '#4a7fa8', ground: '#8fe3c0', accent: '#2fbf8f', light: '#c9ffe9' },
    props: ['tree', 'mushroom', 'firefly', 'flower', 'lantern'],
    character: { name: 'Wisp the Hug Ghost', species: 'ghost', color: '#e9fff6', accent: '#2fbf8f', lines: ['The forest says hello! The leaves are waving, can you see?', 'Friends are like fireflies: little lights that make the dark friendly.', 'Look for the three friendship treasures hidden in the trees.'] },
    objects: [
      { id: 'friendship-bench', label: 'Friendship Bench', emoji: '🪑', position: [-1.5, 0.5, 1.2], shape: 'gem', color: '#8fe3c0', message: 'Anyone sitting here will be greeted by a friend within five minutes. That is the forest law!' },
      { id: 'firefly-jar', label: 'Firefly Jar', emoji: '✨', position: [1.8, 1.3, -0.8], shape: 'lantern', color: '#ffe58a', message: 'The fireflies live here by choice. They love to light the way for night-time visitors.' },
      { id: 'spotty-mushroom', label: 'Spotty Mushroom Door', emoji: '🍄', position: [0.3, 0.4, 2.0], shape: 'mushroom', color: '#ffb3d1', message: 'Behind this tiny door lives a family of dormice who throw tea parties every Tuesday.' },
    ],
  },
  {
    id: 'candy-castle', name: 'Candy Castle', emoji: '🏰', mapPosition: [0, 0.5, -5],
    tagline: 'Towers of sprinkles and sugar-spun clouds.',
    description: 'A castle of pink frosting and mint-green turrets, where the drawbridge is a licorice ribbon. The cook, Baker Bun, makes sure there is always enough to share.',
    palette: { sky: '#4a2f9c', fog: '#c58fe0', ground: '#ffb3d1', accent: '#ff7bb8', light: '#fff0f7' },
    props: ['castle', 'candy', 'star', 'cloud', 'flower'],
    character: { name: 'Baker Bun the Dragon', species: 'dragon', color: '#ffb3d1', accent: '#ffd24a', lines: ['Welcome! Please mind the gumdrops, they bounce.', 'My secret recipe is simple: bake with love, share with everyone.', 'Three sweet treasures are hiding in my castle. Can you spot them?'] },
    objects: [
      { id: 'sprinkle-fountain', label: 'Sprinkle Fountain', emoji: '🌈', position: [-1.8, 0.8, 1.4], shape: 'candy', color: '#ff7bb8', message: 'The fountain sprinkles rainbow sprinkles whenever someone says thank you. Try it!' },
      { id: 'gingerbread-flag', label: 'Gingerbread Flag', emoji: '🚩', position: [1.9, 1.5, -0.6], shape: 'star', color: '#ffd24a', message: 'The flag flaps hello. It is made of cinnamon cookie and smells wonderful.' },
      { id: 'cake-crown', label: 'Cake Crown', emoji: '👑', position: [0.2, 0.5, 2.1], shape: 'gem', color: '#ffd24a', message: 'Anyone can wear it for a day. The only rule is to share a slice with a friend.' },
    ],
  },
  {
    id: 'moonlight-garden', name: 'Moonlight Garden', emoji: '🌙', mapPosition: [6.2, 0.2, 0.8],
    tagline: 'A calm garden where flowers glow softly.',
    description: 'Silver-blue flowers that hum lullabies, a pond that mirrors the stars and sleepy cats who guard the path with purrs. A peaceful place to rest.',
    palette: { sky: '#0e1a5c', fog: '#4d4fb8', ground: '#8ecbff', accent: '#b9a4ff', light: '#d6e6ff' },
    props: ['flower', 'star', 'firefly', 'tree', 'lantern'],
    character: { name: 'Luna the Moon Cat', species: 'cat', color: '#e9f0ff', accent: '#b9a4ff', lines: ['Shhh… listen. Can you hear the flowers humming?', 'The garden is happiest when everyone moves slowly and breathes softly.', 'Three moon-treasures are waiting here. Look gently.'] },
    objects: [
      { id: 'moon-lily', label: 'Moon Lily', emoji: '🌸', position: [-1.6, 0.6, 1.5], shape: 'flower', color: '#b9a4ff', message: 'This lily opens only for kind words. If you whisper “thank you”, it glows a bit brighter.' },
      { id: 'star-pond', label: 'Star Pond', emoji: '💫', position: [1.7, 0.3, 0.8], shape: 'star', color: '#8ecbff', message: 'The pond keeps stars safe until they are ready to return to the sky.' },
      { id: 'lullaby-bell', label: 'Lullaby Bell', emoji: '🔔', position: [0.2, 1.3, -1.8], shape: 'note', color: '#ffd24a', message: 'When the breeze rings it, it plays a lullaby that makes everyone feel safe and sleepy.' },
    ],
  },
  {
    id: 'rainbow-cloud-village', name: 'Rainbow Cloud Village', emoji: '🌈', mapPosition: [2.6, 0.6, 3.2],
    tagline: 'Fluffy homes drifting on gentle breezes.',
    description: 'Cloud cottages joined by rainbow bridges. Cloud sprites float from house to house delivering notes of kindness.',
    palette: { sky: '#5b45c7', fog: '#a98cf0', ground: '#f4f0ff', accent: '#ff9bd8', light: '#ffffff' },
    props: ['cloud', 'house', 'star', 'butterfly', 'flower'],
    character: { name: 'Nori the Cloud Sprite', species: 'cloud', color: '#f4f0ff', accent: '#ff9bd8', lines: ['Hello hello! Mind your step, clouds are bouncy here.', 'We deliver kindness notes. Today’s says: “You are wonderful.”', 'Find three cloud-treasures and the rainbow bridge will sing for you!'] },
    objects: [
      { id: 'rainbow-bridge', label: 'Rainbow Bridge', emoji: '🌈', position: [-1.8, 0.9, 1.0], shape: 'star', color: '#ff9bd8', message: 'The bridge only plays music when two friends cross it together.' },
      { id: 'note-box', label: 'Kindness Note Box', emoji: '💌', position: [1.9, 0.8, -0.8], shape: 'note', color: '#ffd24a', message: 'Everyone leaves one kind note and takes one kind note. The box never runs out.' },
      { id: 'cloud-swing', label: 'Cloud Swing', emoji: '🎠', position: [0.2, 1.4, 1.9], shape: 'gem', color: '#8ecbff', message: 'The swing carries you gently up and down. It hums your favourite song.' },
    ],
  },
];

export const FANTASY_BY_ID = Object.fromEntries(FANTASY_LOCATIONS.map((l) => [l.id, l]));
