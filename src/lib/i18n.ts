import type { Locale, LocalizedText } from '@/types';

/**
 * UI strings. English is complete; Tamil is a starter set that falls back to English.
 * To add a language: add a dictionary here and an option in the settings menu.
 * Tamil text should be reviewed by a fluent speaker before release.
 */
const en = {
  'app.name': 'HALLOWONDER',
  'app.tagline': 'The Happier Side of Halloween',
  'nav.home': 'WonderWorld',
  'nav.menu': 'Menu',
  'nav.back': 'Back',
  'nav.skip': 'Skip to content',
  'cta.enter': 'Enter WonderWorld',
  'cta.explore': 'Explore',
  'settings.sound': 'Sound',
  'settings.motion': 'Calm motion',
  'settings.language': 'Language',
  'loading.default': 'Sprinkling sparkles…',
  'error.title': 'Oh no, a sleepy gremlin tangled the wires!',
  'error.retry': 'Try again',
  'mode.local': 'Local demo mode',
  'mode.cloud': 'Cloud sync on',
  'empty.title': 'Nothing here yet',
  'world.skipScene': 'Skip the 3D scene',
  'world.prev': 'Previous',
  'world.next': 'Next',
  'world.chapters': 'Story chapters',
  'world.controls': 'Controls',
  'world.controlsTitle': 'Keyboard and screen-reader controls',
  'ww.title': 'WonderWorld',
  'ww.hello': 'Hello, {name}! Which doorway will you open?',
  'ww.hint': 'Scroll to walk the village road.',
  'ww.open': 'Open {name}',
  'ww.chapter.arrival': 'Arrival',
  'ww.scene': 'WonderWorld village at sunset: a lantern-lit road with seven glowing landmarks, one for each module. Scroll to walk the road as the sky turns to night.',
  'ww.fallback': 'Your device is resting its 3D magic. Use the doorways below to explore every module.',
  'ww.sign': 'WonderWorld\nSeven doorways, one road',
  'ww.plaque.friends.zero': 'No friends yet. Make one!',
  'ww.plaque.friends.one': '1 friend made',
  'ww.plaque.friends.many': '{n} friends made',
  'ww.plaque.families.zero': 'No families yet. Start one!',
  'ww.plaque.families.one': '1 family',
  'ww.plaque.families.many': '{n} families',
  'ww.plaque.places.zero': 'No places visited yet. Explore!',
  'ww.plaque.places.one': '1 place visited',
  'ww.plaque.places.many': '{n} places visited',
  'ww.plaque.lanterns.zero': 'No lanterns yet. Light one!',
  'ww.plaque.lanterns.one': '1 kind lantern',
  'ww.plaque.lanterns.many': '{n} kind lanterns',
  'ww.plaque.creations.zero': 'No creations yet. Make one!',
  'ww.plaque.creations.one': '1 creation',
  'ww.plaque.creations.many': '{n} creations',
  'ww.plaque.memories.zero': 'No memories yet. Plant one!',
  'ww.plaque.memories.one': '1 memory',
  'ww.plaque.memories.many': '{n} memories',
  'ww.plaque.fest': 'Join the festival',
  'hhf.title': 'HappyHaunts',
  'hhf.tagline': 'Where every little monster comes to dance, sing and celebrate!',
  'hhf.enter': 'Enter the festival',
  'hhf.watchAll': 'Watch the whole night',
  'hhf.stopTour': 'Stop the tour',
  'hhf.mute': 'Turn sound off',
  'hhf.unmute': 'Turn sound on',
  'hhf.area.festival': 'Festival',
  'hhf.area.dance': 'Dance Party',
  'hhf.area.singing': 'Singing Show',
  'hhf.area.garden': 'Music Garden',
  'hhf.area.finale': 'Grand Finale',
  'hhf.goTo': 'Go to {area}',
  'hhf.celebrateAgain': 'Celebrate again',
  'hhf.back': 'Back to WonderWorld',
  'hhf.lyrics': 'Song lyrics',
  'hhf.instrument': 'Play {name}',
  'hhf.twirl': 'Twirl {name}',
  'hhf.tile': 'Light tile {n}',
} as const;

const ta: Partial<Record<keyof typeof en, string>> = {
  'app.tagline': 'ஹாலோவீனின் மகிழ்ச்சியான பக்கம்',
  'nav.home': 'அதிசய உலகம்',
  'nav.menu': 'பட்டி',
  'nav.back': 'பின்செல்',
  'cta.enter': 'அதிசய உலகத்தில் நுழை',
  'cta.explore': 'ஆராய்',
  'settings.sound': 'ஒலி',
  'settings.language': 'மொழி',
  'loading.default': 'மின்னல் தூவிக்கொண்டிருக்கிறோம்…',
  'error.retry': 'மீண்டும் முயற்சி',
  // Tamil below is a starter set and needs review by a fluent speaker before release.
  'world.prev': 'முந்தைய',
  'world.next': 'அடுத்த',
};

export type TKey = keyof typeof en;
const dictionaries: Record<Locale, Partial<Record<TKey, string>>> = { en, ta };

export function translate(key: TKey, locale: Locale): string {
  return dictionaries[locale][key] ?? en[key];
}

export function localize(text: LocalizedText, locale: Locale): string {
  if (typeof text === 'string') return text;
  return (locale === 'ta' ? text.ta : undefined) ?? text.en;
}

export const LOCALES: { id: Locale; label: string }[] = [
  { id: 'en', label: 'English' },
  { id: 'ta', label: 'தமிழ்' },
];
