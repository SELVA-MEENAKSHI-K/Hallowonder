import type { MemberRole } from '@/types';

export const ROLES: { id: MemberRole; label: string; emoji: string; plural: string }[] = [
  { id: 'grandparent', label: 'Grandparent', emoji: '🧓', plural: 'Grandparents' },
  { id: 'parent', label: 'Parent / Guardian', emoji: '🧑', plural: 'Parents & guardians' },
  { id: 'sibling', label: 'Sibling', emoji: '🧒', plural: 'Brothers & sisters' },
  { id: 'friend', label: 'Friend', emoji: '🤝', plural: 'Friends' },
  { id: 'pet', label: 'Pet', emoji: '🐾', plural: 'Pets' },
];

export const TRAITS = [
  'Tells the best bedtime stories',
  'Bakes cosy pumpkin treats',
  'Loves to sing in the garden',
  'Always finds the lost lantern',
  'Makes everyone laugh',
  'Carves the friendliest pumpkins',
  'Gives the warmest hugs',
  'Knows every star by name',
  'Sews wonderful costumes',
  'Great at hide-and-seek',
];

export const HOME_STYLES = [
  { id: 'pumpkin-cottage', label: 'Pumpkin Cottage', emoji: '🎃', desc: 'A round orange cottage with a curly chimney.' },
  { id: 'moon-tower', label: 'Moon Tower', emoji: '🌙', desc: 'A tall tower with a window that catches moonlight.' },
  { id: 'cloud-cabin', label: 'Cloud Cabin', emoji: '☁️', desc: 'A fluffy home that drifts on a soft breeze.' },
  { id: 'mushroom-home', label: 'Mushroom Home', emoji: '🍄', desc: 'A snug spotty home in Friendship Forest.' },
];

export const HOME_COLORS = ['#ffb35c', '#ffb3d1', '#b9a4ff', '#8fe3c0', '#ffd24a', '#8ecbff'];

export const HOME_LOCATIONS = [
  { id: 'pumpkin-town', label: 'Pumpkin Town' },
  { id: 'friendship-forest', label: 'Friendship Forest' },
  { id: 'candy-castle', label: 'Candy Castle' },
  { id: 'moonlight-garden', label: 'Moonlight Garden' },
  { id: 'rainbow-cloud-village', label: 'Rainbow Cloud Village' },
  { id: 'london', label: 'Autumn London (imaginary street)' },
  { id: 'dublin', label: 'Lantern Lane near Dublin (imaginary)' },
  { id: 'salem', label: 'Harvest Hill in Salem (imaginary)' },
  { id: 'mexico', label: 'Marigold Square, Mexico (imaginary)' },
  { id: 'tokyo', label: 'Neon Lantern Street, Tokyo (imaginary)' },
];

export const FAMILY_ACTIVITIES = [
  { id: 'fa-story', emoji: '📚', title: 'Story night', desc: 'Everyone shares a favourite memory or tells a tiny story together.' },
  { id: 'fa-cook', emoji: '🥧', title: 'Bake something cosy', desc: 'Pick a recipe together (with a grown-up) and decide who stirs, who sprinkles and who tastes.' },
  { id: 'fa-lantern', emoji: '🏮', title: 'Lantern walk', desc: 'Take a calm evening stroll and count how many friendly lights you can spot.' },
  { id: 'fa-thanks', emoji: '💞', title: 'Thankful circle', desc: 'Each person says one thing they appreciate about someone else.' },
  { id: 'fa-craft', emoji: '✂️', title: 'Craft hour', desc: 'Make paper lanterns, garlands or costume pieces side by side.' },
  { id: 'fa-music', emoji: '🎶', title: 'Sing-along', desc: 'Choose a favourite song and sing it together, as loudly or softly as you like.' },
];

export function familyIntro(f: { name: string; motto: string; homeStyle: string; homeLocation: string; members: { name: string; role: MemberRole; trait: string }[] }): string {
  const home = HOME_STYLES.find((h) => h.id === f.homeStyle)?.label ?? 'cosy home';
  const place = HOME_LOCATIONS.find((l) => l.id === f.homeLocation)?.label ?? 'Dreamland';
  const count = f.members.length;
  const byRole = (r: MemberRole) => f.members.filter((m) => m.role === r);
  const parents = byRole('parent');
  const grand = byRole('grandparent');
  const sibs = byRole('sibling');
  const parts: string[] = [`Welcome to the ${f.name}! They live in a ${home} in ${place}.`];
  if (count === 0) parts.push('The door is open and the kettle is warm. Add your first family member to begin!');
  else {
    if (grand.length) parts.push(`${grand.map((g) => g.name).join(' and ')} ${grand.length > 1 ? 'are' : 'is'} the family storyteller${grand.length > 1 ? 's' : ''}.`);
    if (parents.length) parts.push(`${parents.map((p) => p.name).join(' and ')} keep${parents.length > 1 ? '' : 's'} the home warm and glowing.`);
    if (sibs.length) parts.push(`${sibs.map((s) => s.name).join(', ')} ${sibs.length > 1 ? 'are' : 'is'} always ready for an adventure.`);
    const star = f.members.find((m) => m.trait);
    if (star) parts.push(`${star.name} ${star.trait.charAt(0).toLowerCase()}${star.trait.slice(1)}.`);
  }
  if (f.motto) parts.push(`Their family motto: “${f.motto}”`);
  return parts.join(' ');
}
