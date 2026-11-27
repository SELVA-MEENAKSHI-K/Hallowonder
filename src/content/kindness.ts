import type { CollectionMap, Memory, Progress } from '@/types';
import { hashString } from '@/lib/id';

export type KindnessCategory = 'daily' | 'friendship' | 'sharing' | 'helping' | 'appreciation';

export interface KindnessActivity {
  id: string;
  category: KindnessCategory;
  type: 'do' | 'choose' | 'appreciate';
  emoji: string;
  title: string;
  description: string;
  options?: { text: string; response: string }[];
  feedback: string;
}

export const CATEGORY_INFO: Record<KindnessCategory, { label: string; emoji: string; blurb: string }> = {
  daily: { label: 'Daily Sparkle', emoji: '🌟', blurb: 'One small kind thing for today.' },
  friendship: { label: 'Friendship', emoji: '🤝', blurb: 'Ways to be a good friend.' },
  sharing: { label: 'Sharing & Caring', emoji: '🍬', blurb: 'Because sharing makes treats taste sweeter.' },
  helping: { label: 'Helping Friends', emoji: '🕯️', blurb: 'Help our imaginary friends with a gentle choice.' },
  appreciation: { label: 'Thank You Corner', emoji: '💌', blurb: 'Notice something lovely and say it.' },
};

export const KINDNESS_ACTIVITIES: KindnessActivity[] = [
  { id: 'k-smile', category: 'daily', type: 'do', emoji: '😊', title: 'Share a smile', description: 'Smile at someone you see today. A smile is a tiny lantern for another person.', feedback: 'Your smile just lit a little lantern in someone’s day.' },
  { id: 'k-thanks', category: 'daily', type: 'do', emoji: '🙏', title: 'Say a real thank you', description: 'Thank a grown-up, a friend or a helper for something they did. Say what you liked about it.', feedback: 'Thank-yous glow brightest when they are specific. Lovely work!' },
  { id: 'k-tidy', category: 'daily', type: 'do', emoji: '🧺', title: 'Tidy up one thing', description: 'Put away one thing that is not yours, or help set the table. Tell a grown-up you are helping.', feedback: 'A little tidying makes home feel extra cosy.' },
  { id: 'k-kind-words', category: 'daily', type: 'do', emoji: '💬', title: 'Give a kind compliment', description: 'Tell someone something you admire about them, like how they draw, run or laugh.', feedback: 'Kind words travel further than a ghost on a breezy night.' },
  { id: 'f-include', category: 'friendship', type: 'do', emoji: '🎈', title: 'Invite someone to play', description: 'Ask someone who is on their own if they would like to join your game.', feedback: 'Including others turns one game into a whole festival.' },
  { id: 'f-listen', category: 'friendship', type: 'do', emoji: '👂', title: 'Be a great listener', description: 'Next time a friend talks, listen until they finish, then ask one question about what they said.', feedback: 'Listening is a superpower. You just used it.' },
  { id: 'f-sorry', category: 'friendship', type: 'choose', emoji: '🫶', title: 'When a friend feels left out', description: 'Wisp the ghost made a game, but Nori the cloud is sitting alone. What could Wisp do?', options: [{ text: 'Invite Nori to be on his team', response: 'Nori smiled so wide that her cloud puffed up with joy. Everybody had more fun!' }, { text: 'Ask Nori what game she would like to play', response: 'Nori suggested a floating game nobody had tried. It turned out to be the best one yet!' }, { text: 'Sit beside Nori and say hello', response: 'Sometimes a friend just wants company. Nori felt warm and welcome.' }], feedback: 'Every kind choice makes room for a friend.' },
  { id: 's-share-treat', category: 'sharing', type: 'do', emoji: '🍪', title: 'Share a snack or a toy', description: 'Offer to share something you enjoy with a friend or family member, with a grown-up’s okay.', feedback: 'Sharing makes everything a little sweeter.' },
  { id: 's-give', category: 'sharing', type: 'do', emoji: '🎁', title: 'Make a gift of art', description: 'Draw or make something for someone you love and give it to them.', feedback: 'Handmade gifts are full of care. You made someone’s heart glow.' },
  { id: 's-lantern', category: 'sharing', type: 'choose', emoji: '🏮', title: 'The shared lantern', description: 'Pumpkin Pip has one big glowing lantern. Three neighbours are walking home in the dusk. What could Pip do?', options: [{ text: 'Walk with all three neighbours', response: 'The four friends walked together, telling jokes. The lantern lit the whole path.' }, { text: 'Light small lanterns for everyone', response: 'Soon the whole lane glimmered! Sharing light never makes your own light smaller.' }, { text: 'Lend the lantern and walk beside them', response: 'Pip was happy to help and had good company on the way.' }], feedback: 'Light shared is light doubled.' },
  { id: 'h-lost-star', category: 'helping', type: 'choose', emoji: '⭐', title: 'The little lost star', description: 'A tiny star named Twink has drifted into Friendship Forest and cannot find the sky. What would you do?', options: [{ text: 'Ask the fireflies to light a path home', response: 'The fireflies made a glittering staircase and Twink floated home, giggling.' }, { text: 'Build a gentle kite to carry Twink up', response: 'The kite rose softly and Twink waved all the way into the night sky.' }, { text: 'Sing a lullaby so Twink feels brave', response: 'Twink felt brave and found the way. Songs can help friends feel strong.' }], feedback: 'You helped Twink with a kind heart.' },
  { id: 'h-shy-bat', category: 'helping', type: 'choose', emoji: '🦇', title: 'Bramble the shy bat', description: 'Bramble the bat would love to join the lantern parade, but feels shy. How could you help?', options: [{ text: 'Invite Bramble to walk at the back, beside you', response: 'Bramble held your hand-wing and joined the parade. Brave steps feel easier together.' }, { text: 'Give Bramble a job, like carrying the music box', response: 'Bramble felt proud having an important job and soon was smiling.' }, { text: 'Tell Bramble you are shy sometimes too', response: 'Bramble felt understood. Shy friends feel safer when others share.' }], feedback: 'Gentle encouragement helps shy friends shine.' },
  { id: 'h-rainy-pumpkin', category: 'helping', type: 'choose', emoji: '🌧️', title: 'A rainy day for Pumpkin Town', description: 'Rain is pattering on Pumpkin Town and the festival decorations are getting wet. What could everyone do?', options: [{ text: 'Share umbrellas and carry decorations indoors', response: 'The town worked together, and the indoor festival was extra cosy.' }, { text: 'Make leaf hats for everyone', response: 'Everyone wore leaf hats and the rain felt like a happy drum song.' }, { text: 'Hang a rainbow of paper umbrellas', response: 'The rain stopped and a real rainbow joined the paper ones!' }], feedback: 'Problems are lighter when friends solve them together.' },
  { id: 'a-thank-note', category: 'appreciation', type: 'appreciate', emoji: '💌', title: 'Write a thank-you note', description: 'Write a short thank-you to someone special. Real or imaginary. It stays private on your device.', feedback: 'What a heartfelt note. Reading it would make anyone smile.' },
  { id: 'a-notice', category: 'appreciation', type: 'do', emoji: '🔎', title: 'Notice something lovely', description: 'Look around today and find three things you are grateful for. Tell a grown-up about one.', feedback: 'Noticing lovely things is how happy people see the world.' },
  { id: 'a-celebrate-friend', category: 'appreciation', type: 'do', emoji: '🎉', title: 'Cheer for someone', description: 'Notice when someone does something well, big or small, and cheer for them.', feedback: 'Your cheer made someone feel proud. That is a gift.' },
];

export interface BadgeInfo {
  id: string;
  name: string;
  emoji: string;
  description: string;
}

export const BADGES: BadgeInfo[] = [
  { id: 'first-spark', name: 'First Spark', emoji: '✨', description: 'Did your first kind activity.' },
  { id: 'lantern-lighter', name: 'Lantern Lighter', emoji: '🏮', description: 'Lit 5 kindness lanterns.' },
  { id: 'kindness-keeper', name: 'Kindness Keeper', emoji: '💛', description: 'Lit 12 kindness lanterns.' },
  { id: 'character-maker', name: 'Friend Maker', emoji: '👻', description: 'Created a HappyHaunts character.' },
  { id: 'family-builder', name: 'Family Builder', emoji: '🏡', description: 'Built a family with 3 or more members.' },
  { id: 'dream-wanderer', name: 'Dream Wanderer', emoji: '🔭', description: 'Found 3 discoveries in Dreamland.' },
  { id: 'world-traveller', name: 'World Traveller', emoji: '🧭', description: 'Visited 3 places on WonderMap.' },
  { id: 'story-keeper', name: 'Story Keeper', emoji: '📖', description: 'Finished a destination story.' },
  { id: 'friend-of-the-world', name: 'Friend of the World', emoji: '🌍', description: 'Finished all five destination stories.' },
  { id: 'creative-spark', name: 'Creative Spark', emoji: '🎨', description: 'Made 3 creations in the Studio.' },
  { id: 'memory-gardener', name: 'Memory Gardener', emoji: '🌻', description: 'Planted a memory in your garden.' },
];

export const BADGE_BY_ID = Object.fromEntries(BADGES.map((b) => [b.id, b]));

interface BadgeContext {
  characters: CollectionMap['characters'][];
  families: CollectionMap['families'][];
  creations: CollectionMap['creations'][];
  memories: Memory[];
}

export function computeBadges(p: Progress, ctx: BadgeContext): string[] {
  const out: string[] = [];
  if (p.kindness.length >= 1) out.push('first-spark');
  if (p.kindness.length >= 5) out.push('lantern-lighter');
  if (p.kindness.length >= 12) out.push('kindness-keeper');
  if (ctx.characters.length >= 1) out.push('character-maker');
  if (ctx.families.some((f) => f.members.length >= 3)) out.push('family-builder');
  if (p.fantasyDiscoveries.length >= 3) out.push('dream-wanderer');
  if (p.visitedPlaces.length >= 3) out.push('world-traveller');
  const concluded = Object.values(p.destinations).filter((d) => d.concluded).length;
  if (concluded >= 1) out.push('story-keeper');
  if (concluded >= 5) out.push('friend-of-the-world');
  if (ctx.creations.length >= 3) out.push('creative-spark');
  if (ctx.memories.length >= 1) out.push('memory-gardener');
  return out;
}

/** Picks a suggestion for the day. Deterministic per date, so everyone gets a calm, predictable daily idea. */
export function dailySuggestion(isoDate: string): KindnessActivity {
  const daily = KINDNESS_ACTIVITIES.filter((a) => a.category === 'daily' || a.category === 'appreciation');
  return daily[hashString(isoDate) % daily.length];
}

export const ENCOURAGEMENTS = [
  'Every kind thing you do makes the world a little brighter.',
  'Your kindness lights up Pumpkin Town!',
  'No hurry, no score. Just kindness at your own pace.',
  'Kind hearts grow gentle gardens.',
];
