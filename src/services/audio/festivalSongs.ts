/**
 * Song and lyric data for the HappyHaunts Music Festival's synthesis engine (`festivalEngine.ts`).
 * All music is original and synthesised live in the browser; this file holds content (notes, chords,
 * lyrics), not logic. Ported from `happyhaunts-source/src/audio/songs.js`.
 */

const NOTE_NAMES: Record<string, number> = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 };

export function midi(s: string): number {
  const m = /^([A-G]#?)(\d)$/.exec(s);
  if (!m) return 60;
  return 12 * (Number(m[2]) + 1) + NOTE_NAMES[m[1]];
}

function chord(c: string): [number, number, number] {
  const m = /^([A-G]#?)(m?)$/.exec(c);
  if (!m) return [48, 52, 55];
  const r = 48 + NOTE_NAMES[m[1]];
  return [r, r + (m[2] ? 3 : 4), r + 7];
}

function bars(...rows: string[]): (number | null)[][] {
  return rows.map((row) => row.split(' ').map((x) => (x === '.' ? null : midi(x))));
}

export interface LyricNote {
  s: string;
  at: number;
  len: number;
  m: number;
}

function line(words: string, notes: string, beats: number[] = [0, 1, 2, 3, 4, 5, 6], lens?: number[]): LyricNote[] {
  return words.split(' ').map((w, i) => ({
    s: w,
    at: beats[i],
    len: lens ? lens[i] : i === beats.length - 1 ? 1.8 : 0.9,
    m: midi(notes.split(' ')[i]),
  }));
}

/** Singing Show / Finale lyrics: 8 lines of syllables, each with a beat offset, a length and a note. */
export const LYRICS: LyricNote[][] = [
  line("Light the lan- tern, ring the bell", 'E4 E4 G4 G4 A4 A4 G4'),
  line("Ev- ery mon- ster sings as well", 'F4 F4 E4 E4 D4 E4 D4'),
  line("Hand in hand be- neath the moon", 'E4 E4 G4 G4 C5 B4 A4'),
  line("Hap- py friends all sing one tune", 'A4 A4 G4 E4 D4 D4 C4'),
  line('Boo can mean "I\'m glad you came"', 'C5 B4 A4 G4 A4 B4 C5'),
  line("Ev- ery heart can glow the same", 'D5 C5 B4 A4 G4 A4 B4'),
  line("Hap- py haunts, oh hap- py night,", 'C5 C5 G4 A4 B4 B4 C5'),
  line(
    "to- geth- er we are shin- ing bright!",
    'A4 C5 B4 A4 G4 E5 D5 C5',
    [0, 1, 1.5, 2.5, 3, 4, 5, 6],
    [0.9, 0.45, 0.9, 0.45, 0.9, 0.9, 0.9, 1.9],
  ),
];
const SING_CHORDS = ['C', 'C', 'F', 'G', 'C', 'Am', 'F', 'C', 'Am', 'Em', 'G', 'G', 'C', 'G', 'F', 'C'];

export type DrumsKind = 'none' | 'rock' | 'disco' | 'soft';
export type BassKind = 'soft' | 'bounce' | 'octave';
export type LeadKind = 'none' | 'bell' | 'brass' | 'pluck' | 'lyrics';

export interface Song {
  bpm: number;
  chords: [number, number, number][];
  lead: LeadKind;
  drums: DrumsKind;
  bass: BassKind;
  melody: (number | null)[][] | null | 'lyrics';
  vocal?: boolean;
}

export type FestivalSongId = 'arrival' | 'festival' | 'dance' | 'singing' | 'garden' | 'finale';

export const SONGS: Record<FestivalSongId, Song> = {
  arrival: {
    bpm: 92,
    chords: ['Am', 'F', 'C', 'G'].map(chord) as [number, number, number][],
    lead: 'bell',
    drums: 'none',
    bass: 'soft',
    melody: bars('A5 . E5 . C6 . B5 .', 'A5 . F5 . C5 . . .', 'G5 . E5 . C6 . D6 .', 'B5 . G5 . D5 . . .'),
  },
  festival: {
    bpm: 122,
    chords: ['Am', 'F', 'C', 'G'].map(chord) as [number, number, number][],
    lead: 'brass',
    drums: 'rock',
    bass: 'bounce',
    melody: bars(
      'A4 . C5 E5 . D5 C5 .',
      'A4 . C5 F5 . E5 C5 .',
      'G4 . C5 E5 . G5 E5 .',
      'D5 . B4 G4 . B4 D5 .',
      'E5 E5 . D5 C5 . A4 .',
      'F5 F5 . E5 C5 . A4 .',
      'G5 . E5 C5 D5 . E5 .',
      'D5 . . . G4 A4 B4 D5',
    ),
  },
  dance: {
    bpm: 130,
    chords: ['Dm', 'A#', 'F', 'C'].map(chord) as [number, number, number][],
    lead: 'pluck',
    drums: 'disco',
    bass: 'octave',
    melody: bars(
      'D5 . F5 . A5 . F5 D5',
      'D5 . F5 . A#5 . A5 F5',
      'C5 . F5 . A5 . C6 A5',
      'G5 E5 . C5 . E5 G5 .',
      'A5 A5 . F5 . D5 . F5',
      'A#5 A#5 . F5 . D5 . F5',
      'C6 . A5 . F5 . A5 .',
      'G5 . E5 . C5 D5 E5 G5',
    ),
  },
  singing: { bpm: 96, chords: SING_CHORDS.map(chord) as [number, number, number][], lead: 'none', drums: 'soft', bass: 'soft', vocal: true, melody: null },
  garden: {
    bpm: 80,
    chords: ['C', 'Am', 'F', 'G'].map(chord) as [number, number, number][],
    lead: 'bell',
    drums: 'none',
    bass: 'soft',
    melody: bars('E5 . . . G5 . . .', 'C5 . . . . . A5 .', 'A5 . . . C6 . . .', 'G5 . . . D5 . . .'),
  },
  finale: { bpm: 126, chords: SING_CHORDS.map(chord) as [number, number, number][], lead: 'brass', drums: 'disco', bass: 'bounce', vocal: true, melody: 'lyrics' },
};
