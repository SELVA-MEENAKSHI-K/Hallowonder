export type Locale = 'en' | 'ta';
export type LocalizedText = string | { en: string; ta?: string };

/* ---------- Explorer / profile ---------- */
export interface Profile {
  id: string;
  nickname: string;
  avatar: string;
  createdAt: number;
  consentAt: number;
}

/* ---------- Module 02: HappyHaunts ---------- */
export type Species = 'ghost' | 'pumpkin' | 'bat' | 'cat' | 'cloud' | 'dragon';
export type Expression = 'happy' | 'sleepy' | 'excited' | 'silly' | 'calm';
export type AnimationKind = 'float' | 'wave' | 'dance' | 'bounce';

export interface HauntCharacter {
  id: string;
  name: string;
  species: Species;
  personality: string;
  catchphrase: string;
  color: string;
  accent: string;
  costume: string;
  accessory: string;
  expression: Expression;
  animation: AnimationKind;
  inspiredBy?: string;
  /** How the friend was moulded at the Moonclay Pond. Optional: older friends do not have it and look as they always did. */
  shape?: CharacterShape;
  /** The dance routine the friend was taught. Optional, like `shape`. */
  dance?: CharacterDance;
  createdAt: number;
  updatedAt: number;
}

/** Paint choices for the Moonclay Pond. */
export type PatternId = 'none' | 'spots' | 'stripes' | 'stars';

/** Proportions of a friend, each one clamped to a friendly range (see `sculpt/shape.ts`). 1 is the default size. */
export interface CharacterShape {
  height: number;
  width: number;
  head: number;
  ears: number;
  tail: number;
  eyes: number;
  /** 0 to 1. */
  cheeks: number;
  pattern: PatternId;
  patternColor: string;
}

/** The eight dance moves a friend can be taught. */
export type MoveId = 'hop' | 'sway' | 'spin' | 'wave' | 'clap' | 'wiggle' | 'bow' | 'jazz';
export type Tempo = 'slow' | 'medium' | 'fast';

export interface CharacterDance {
  /** Up to 8 moves, one per beat. */
  moves: MoveId[];
  tempo: Tempo;
}

/* ---------- Module 03: PumpkinFamilies ---------- */
export type MemberRole = 'grandparent' | 'parent' | 'sibling' | 'friend' | 'pet';
export interface FamilyMember {
  id: string;
  name: string;
  role: MemberRole;
  trait: string;
  color: string;
  species: Species;
  characterId?: string;
}
export interface Family {
  id: string;
  name: string;
  motto: string;
  homeStyle: string;
  homeColor: string;
  homeLocation: string;
  members: FamilyMember[];
  activitiesDone: string[];
  createdAt: number;
  updatedAt: number;
}

/* ---------- Module 06: Imagination Studio ---------- */
export type CreationKind = 'pumpkin' | 'costume' | 'house';
export interface Creation {
  id: string;
  kind: CreationKind;
  name: string;
  params: Record<string, string | number | boolean | string[]>;
  inspiredBy?: string;
  createdAt: number;
  updatedAt: number;
}

/* ---------- Module 07: Memory Garden ---------- */
export type MemoryKind = 'card' | 'message' | 'celebration' | 'discovery';
export interface Memory {
  id: string;
  title: string;
  message: string;
  kind: MemoryKind;
  mood: string;
  color: string;
  plant: string;
  destinationId?: string;
  growth: number; // 0..3
  wateredOn: string[]; // ISO dates
  createdAt: number;
  updatedAt: number;
}

/* ---------- Progress ---------- */
export interface DestinationProgress {
  stage: number;
  discoveries: string[];
  activitiesDone: string[];
  concluded: boolean;
  visitedAt: number;
}
export interface Progress {
  kindness: { activityId: string; date: string }[];
  badges: string[];
  fantasyDiscoveries: string[]; // `${locationId}:${objectId}`
  destinations: Record<string, DestinationProgress>;
  festivalSeen: string[];
  visitedPlaces: string[];
}

export type CollectionName = 'characters' | 'families' | 'creations' | 'memories';
export interface CollectionMap {
  characters: HauntCharacter;
  families: Family;
  creations: Creation;
  memories: Memory;
}

/* ---------- Destination content model (Global Festival Explorer) ---------- */
export type StatementKind = 'verified-fact' | 'documented-practice' | 'fictional-character' | 'imaginary-scenario';
export type CelebrationKind = 'halloween-tradition' | 'historical-festival' | 'local-adaptation' | 'distinct-festival';

export interface Statement {
  text: string;
  kind: StatementKind;
  sourceIds?: string[];
}
export interface VerifiedSource {
  id: string;
  title: string;
  publisher: string;
  url: string;
}
export interface CalendarEntry {
  month: number; // 1-12
  day: number;
  endMonth?: number;
  endDay?: number;
  label: string;
}
export interface CityEntry {
  name: string;
  latitude: number;
  longitude: number;
  note: string;
  sourceIds?: string[];
  primary?: boolean;
}
export interface StoryCharacter {
  id: string;
  name: string;
  species: Species;
  color: string;
  accent: string;
  intro: string;
  lines: string[];
  kind: 'fictional-character';
}
export interface Discovery {
  id: string;
  label: string;
  emoji: string;
  position: [number, number, number];
  shape: string;
  color: string;
  fact?: Statement;
  imaginary?: string;
}
export interface ActivityDef {
  id: string;
  type: 'wonder-quiz' | 'decorate' | 'costume' | 'remember' | 'lantern';
  title: string;
  instructions: string;
  config: Record<string, unknown>;
  successMessage: string;
}
export interface DestinationRecord {
  destinationId: string;
  country: string;
  countryCode: string;
  city: string;
  latitude: number;
  longitude: number;
  celebrationKind: CelebrationKind;
  celebrationKindNote: string;
  festivalName: string;
  festivalDateInformation: { summary: string; calendar: CalendarEntry[] };
  culturalDescription: Statement[];
  historicalContext: Statement[];
  cities: CityEntry[];
  narrative: {
    title: string;
    introduction: string;
    contextIntro: string;
    characterIntro: string;
    environmentIntro: string;
    discoveryIntro: string;
    activityIntro: string;
    conclusion: string;
    characters: StoryCharacter[];
  };
  environmentAssetReferences: {
    sceneId: string;
    palette: { sky: string; fog: string; ground: string; accent: string; light: string };
    ambient: string;
    props: string[];
  };
  discoveries: Discovery[];
  interactiveActivities: ActivityDef[];
  verifiedSources: VerifiedSource[];
  tint: string;
}
export interface ContentIndex {
  schemaVersion: number;
  destinations: string[];
}
