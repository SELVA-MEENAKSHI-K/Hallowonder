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
