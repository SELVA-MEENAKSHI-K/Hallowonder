import * as THREE from 'three';
import { useSettings } from '@/store/useSettings';
import { LYRICS, SONGS, midi, type FestivalSongId, type LyricNote } from './festivalSongs';

/**
 * The HappyHaunts Music Festival's synthesis engine: a step sequencer producing drums, bass, lead
 * instruments and a formant-filtered sung vocal choir, all on raw Web Audio nodes. No sample files,
 * no external requests (ported in full per the approved specification's D3).
 *
 * Lifecycle: one instance is created per mounted festival scene (see `useFestivalAudio`) and torn down
 * on unmount, unlike the source's page-lifetime singleton, because this app is a long-lived SPA with
 * route-level mount/unmount. `setMuted` mirrors the app's global sound setting so there is one source
 * of truth for "is sound on."
 */

const FORMANTS: Record<string, [number, number, number]> = {
  a: [800, 1150, 2900],
  e: [450, 1700, 2600],
  i: [330, 2100, 3000],
  o: [470, 850, 2800],
  u: [340, 750, 2500],
};
const vowelOf = (s: string): string => (/[aeiouy]/.exec(s.toLowerCase())?.[0] ?? 'a').replace('y', 'i');
function below(m: number): number {
  const sc = [0, 2, 4, 5, 7, 9, 11];
  let n = m - 1;
  let k = 0;
  while (true) {
    if (sc.includes(((n % 12) + 12) % 12) && ++k === 2) return n;
    n--;
  }
}

export interface VocalNote extends LyricNote {}

/** Which notes each of the four choir/vocal parts sings, derived from `LYRICS`. Used for both sound and lip-sync. */
export function vocalNotes(part: number): VocalNote[] {
  const out: VocalNote[] = [];
  LYRICS.forEach((ln, li) => {
    const base = li * 8;
    const chorusLine = li >= 4;
    if (part === 0) ln.forEach((n) => out.push({ ...n, at: base + n.at }));
    if (part === 1 && li >= 2) ln.forEach((n) => out.push({ ...n, at: base + n.at, m: below(n.m) }));
    if (part === 2 && chorusLine) ln.forEach((n) => out.push({ ...n, at: base + n.at, m: n.m + (n.m < 72 ? 12 : 0) }));
    if (part === 3 && li >= 2) {
      [0, 2, 4, 6].forEach((b) => {
        const chordIdx = li * 2 + (b >= 4 ? 1 : 0);
        const note = SONGS.finale.chords[chordIdx]?.[0] ?? 60;
        out.push({ s: 'oo', at: base + b, len: 1.5, m: note });
      });
    }
  });
  return out;
}

export interface MouthShape {
  open: number;
  wide: number;
}

type Bus = GainNode & { send: GainNode };

class FestivalEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private verb: ConvolverNode | null = null;
  private noise: AudioBuffer | null = null;
  private sfxBus: Bus | null = null;
  private bus: Bus | null = null;
  private timer: ReturnType<typeof setInterval> | null = null;
  private songId: FestivalSongId = 'arrival';
  private t0 = performance.now() / 1000;
  private step = 0;
  private muted = false;
  private parts: Record<string, VocalNote[]> = {};

  get song() { return SONGS[this.songId]; }
  private now(): number { return this.ctx && this.ctx.state === 'running' ? this.ctx.currentTime : performance.now() / 1000; }
  /** Elapsed beats in the current song. Read-only clock the whole module synchronises against. */
  beat(): number { return Math.max(0, (this.now() - this.t0) * (this.song.bpm / 60)); }
  /** 0..1 kick-drum envelope for the current instant: visuals pulse with this. */
  kick(): number { const f = this.beat() % 1; return Math.exp(-f * 5); }

  private vocal(part: number): VocalNote[] {
    const k = this.songId + part;
    if (!this.parts[k]) this.parts[k] = this.song.vocal ? vocalNotes(part) : [];
    return this.parts[k];
  }

  /** Mouth openness/width for a singer part at the current beat, or null if this song has no vocal line. */
  mouth(part: number): MouthShape | null {
    if (!this.song.vocal) return null;
    const b = this.beat() % 64;
    for (const n of this.vocal(part)) {
      if (b >= n.at && b < n.at + n.len) {
        const p = (b - n.at) / n.len;
        const v = vowelOf(n.s);
        return {
          open: Math.min(1, p * 8) * (p > 0.82 ? (1 - p) / 0.18 : 1) * (0.8 + 0.2 * Math.sin(p * 20)),
          wide: v === 'i' || v === 'e' ? 1.35 : v === 'o' || v === 'u' ? 0.75 : 1.05,
        };
      }
    }
    return { open: 0, wide: 1 };
  }

  /** Starts the AudioContext. Must be called from a user gesture (same rule as `useAmbient`/`services/audio.ts`). */
  init(): void {
    if (this.ctx) { void this.ctx.resume(); return; }
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    const c = (this.ctx = new AC());
    this.master = c.createGain();
    this.master.gain.value = this.muted ? 0 : 0.75;
    const comp = c.createDynamicsCompressor();
    comp.threshold.value = -18;
    comp.ratio.value = 5;
    this.master.connect(comp);
    comp.connect(c.destination);
    this.verb = c.createConvolver();
    const len = c.sampleRate * 2.2;
    const ir = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = ir.getChannelData(ch);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
    }
    this.verb.buffer = ir;
    const wet = c.createGain();
    wet.gain.value = 0.35;
    this.verb.connect(wet);
    wet.connect(this.master);
    this.noise = c.createBuffer(1, c.sampleRate, c.sampleRate);
    const nd = this.noise.getChannelData(0);
    for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    this.sfxBus = this.makeBus();
    void c.resume();
    this.timer = setInterval(() => this.schedule(), 25);
  }

  /** Tears down the engine. Call on unmount — this app is route-mounted, unlike the source's single-page app. */
  dispose(): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    if (this.ctx) {
      void this.ctx.close().catch(() => {});
    }
    this.ctx = null;
    this.master = null;
    this.verb = null;
    this.bus = null;
    this.sfxBus = null;
    this.parts = {};
    this.step = 0;
  }

  private makeBus(): Bus {
    const g = this.ctx!.createGain() as Bus;
    g.connect(this.master!);
    g.send = this.ctx!.createGain();
    g.send.gain.value = 1;
    g.send.connect(this.verb!);
    return g;
  }

  /** Mirrors the app's global sound setting; call from a `useSettings` subscription, not ad hoc. */
  setMuted(m: boolean): void {
    this.muted = m;
    if (this.ctx && this.master) this.master.gain.setTargetAtTime(m ? 0 : 0.75, this.ctx.currentTime, 0.05);
  }

  /** Switches the playing song (crossfades the previous bus out). */
  play(id: FestivalSongId): void {
    this.songId = id;
    this.step = 0;
    if (!this.ctx) { this.t0 = performance.now() / 1000; return; }
    const c = this.ctx;
    if (this.bus) {
      const old = this.bus;
      old.gain.setTargetAtTime(0, c.currentTime, 0.12);
      old.send.gain.setTargetAtTime(0, c.currentTime, 0.12);
      setTimeout(() => { old.disconnect(); old.send.disconnect(); }, 1500);
    }
    this.bus = this.makeBus();
    this.t0 = c.currentTime + 0.15;
  }

  private schedule(): void {
    const c = this.ctx;
    if (!c || c.state !== 'running') return;
    if (!this.bus) this.play(this.songId);
    const spb = 60 / this.song.bpm;
    const cur = Math.floor(((c.currentTime - this.t0) / spb) * 4);
    if (cur - this.step > 4) this.step = cur;
    while (this.t0 + (this.step * spb) / 4 < c.currentTime + 0.14) {
      this.playStep(this.step, this.t0 + (this.step * spb) / 4, spb);
      this.step++;
    }
  }

  private playStep(step: number, t: number, spb: number): void {
    const s = this.song;
    const bus = this.bus!;
    const bar = Math.floor(step / 16);
    const i = step % 16;
    const ch = s.chords[bar % s.chords.length];
    if (s.drums === 'rock' || s.drums === 'disco') {
      if (i % 4 === 0) this.drumKick(t, bus, 0.8);
      if (i === 4 || i === 12) (s.drums === 'disco' ? this.clap(t, bus) : this.snare(t, bus));
      if (s.drums === 'disco' ? i % 4 === 2 : i % 2 === 0) this.hat(t, bus, s.drums === 'disco' ? 0.16 : 0.07);
      if (bar % 4 === 3 && i > 11) this.snare(t, bus, 0.18);
    } else if (s.drums === 'soft') {
      if (i === 0 || i === 8) this.drumKick(t, bus, 0.35);
      if (i === 4 || i === 12) this.hat(t, bus, 0.08);
    }
    if (s.bass === 'bounce' && i % 4 === 2) this.tone(ch[0] - 12, t, spb * 0.45, 'sawtooth', 0.2, 420, bus);
    if (s.bass === 'bounce' && i % 8 === 0) this.tone(ch[0] - 12, t, spb * 0.4, 'triangle', 0.3, 800, bus);
    if (s.bass === 'octave' && i % 2 === 0) this.tone(ch[0] - (i % 4 ? 0 : 12), t, spb * 0.4, 'sawtooth', 0.15, 600, bus);
    if (s.bass === 'soft' && i % 8 === 0) this.tone(ch[0] - 12, t, spb * 1.8, 'triangle', 0.2, 500, bus);
    if (i === 0) ch.forEach((n) => this.tone(n + 12, t, spb * 3.8, 'sawtooth', 0.022, 1100, bus, 0.35, true));
    if ((s.drums === 'disco' || s.drums === 'rock') && i % 4 === 2) ch.forEach((n) => this.tone(n + 12, t, spb * 0.2, 'square', 0.018, 2200, bus));
    if (s.melody && s.melody !== 'lyrics' && i % 2 === 0) {
      const n = s.melody[bar % s.melody.length]?.[i / 2];
      if (n) this.instrument(s.lead, n, t, spb, bus);
    }
    if (s.vocal) {
      const b = (step % 256) / 4;
      for (let p = 0; p < 4; p++) {
        for (const n of this.vocal(p)) {
          if (n.at >= b && n.at < b + 0.25) {
            const at = t + (n.at - b) * spb;
            this.sing(n.m, vowelOf(n.s), at, n.len * spb, [0.5, 0.25, 0.14, 0.22][p], bus);
            if (p === 0) this.instrument(s.melody === 'lyrics' ? 'brass' : 'bell', n.m + 12, at, spb, bus, s.melody === 'lyrics' ? 0.5 : 0.25);
          }
        }
      }
    }
  }

  private instrument(kind: string, n: number, t: number, spb: number, bus: Bus, v = 1): void {
    if (kind === 'bell') this.bell(n, t, 0.12 * v, bus);
    if (kind === 'brass') {
      this.tone(n, t, spb * 0.55, 'sawtooth', 0.075 * v, 2400, bus, 0.03, true);
      this.tone(n - 12, t, spb * 0.5, 'square', 0.025 * v, 1600, bus);
    }
    if (kind === 'pluck') {
      this.tone(n, t, spb * 0.3, 'square', 0.065 * v, 3200, bus);
      this.bell(n + 12, t, 0.025 * v, bus);
    }
  }

  private tone(m: number, t: number, dur: number, type: OscillatorType, vol: number, cutoff: number, bus: Bus, attack = 0.008, wide = false): void {
    const c = this.ctx!;
    const g = c.createGain();
    const f = c.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = cutoff;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + attack);
    g.gain.setTargetAtTime(0, t + dur * 0.75, dur * 0.18 + 0.02);
    f.connect(g);
    g.connect(bus);
    g.connect(bus.send);
    for (const d of wide ? [-9, 9] : [0]) {
      const o = c.createOscillator();
      o.type = type;
      o.frequency.value = this.hz(m);
      o.detune.value = d;
      o.connect(f);
      o.start(t);
      o.stop(t + dur * 1.6 + 0.1);
    }
  }

  private sing(m: number, vowel: string, t: number, dur: number, vol: number, bus: Bus): void {
    const c = this.ctx!;
    const o = c.createOscillator();
    const g = c.createGain();
    const lfo = c.createOscillator();
    const depth = c.createGain();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(this.hz(m) * 0.96, t);
    o.frequency.exponentialRampToValueAtTime(this.hz(m), t + 0.07);
    lfo.frequency.value = 5.5;
    depth.gain.setValueAtTime(0, t);
    depth.gain.linearRampToValueAtTime(this.hz(m) * 0.014, t + 0.35);
    lfo.connect(depth);
    depth.connect(o.frequency);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.06);
    g.gain.setTargetAtTime(0, t + dur * 0.8, 0.05);
    (FORMANTS[vowel] ?? FORMANTS.a).forEach((fq, i) => {
      const f = c.createBiquadFilter();
      const a = c.createGain();
      f.type = 'bandpass';
      f.frequency.value = fq;
      f.Q.value = 7 + i * 2;
      a.gain.value = [1, 0.6, 0.22][i];
      o.connect(f);
      f.connect(a);
      a.connect(g);
    });
    const body = c.createOscillator();
    const bg = c.createGain();
    body.type = 'sine';
    body.frequency.value = this.hz(m);
    bg.gain.value = 0.22;
    depth.connect(body.frequency);
    body.connect(bg);
    bg.connect(g);
    g.connect(bus);
    g.connect(bus.send);
    [o, lfo, body].forEach((x) => { x.start(t); x.stop(t + dur + 0.3); });
  }

  private bell(m: number, t: number, vol: number, bus: Bus): void {
    const c = this.ctx!;
    ([[1, 1, 1.4], [2.76, 0.3, 0.5], [5.4, 0.12, 0.25]] as const).forEach(([r, a, d]) => {
      const o = c.createOscillator();
      const g = c.createGain();
      o.frequency.value = this.hz(m) * r;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(vol * a, t + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g);
      g.connect(bus);
      g.connect(bus.send);
      o.start(t);
      o.stop(t + d);
    });
  }

  private burst(t: number, dur: number, vol: number, type: BiquadFilterType, freq: number, bus: Bus, q = 1): void {
    const c = this.ctx!;
    const src = c.createBufferSource();
    const f = c.createBiquadFilter();
    const g = c.createGain();
    src.buffer = this.noise;
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f);
    f.connect(g);
    g.connect(bus);
    src.start(t, Math.random() * 0.5);
    src.stop(t + dur);
  }

  private drumKick(t: number, bus: Bus, v: number): void {
    const c = this.ctx!;
    const o = c.createOscillator();
    const g = c.createGain();
    o.frequency.setValueAtTime(140, t);
    o.frequency.exponentialRampToValueAtTime(42, t + 0.14);
    g.gain.setValueAtTime(v, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
    o.connect(g);
    g.connect(bus);
    o.start(t);
    o.stop(t + 0.3);
  }

  private snare(t: number, bus: Bus, v = 0.28): void { this.burst(t, 0.17, v, 'bandpass', 1900, bus); }
  private clap(t: number, bus: Bus): void { [0, 0.012, 0.026].forEach((d) => this.burst(t + d, 0.11, 0.2, 'bandpass', 1400, bus, 1.4)); }
  private hat(t: number, bus: Bus, v: number): void { this.burst(t, 0.05, v, 'highpass', 8000, bus); }

  private ready(): boolean { return !!this.ctx && this.ctx.state === 'running'; }

  /** Plays an instrument note for the Music Garden (bell, drum or crystal timbre). */
  gardenNote(kind: 'bell' | 'drum' | 'crystal', m: number): void {
    if (!this.ready()) return;
    const t = this.ctx!.currentTime + 0.01;
    const b = this.sfxBus!;
    if (kind === 'bell') this.bell(m, t, 0.3, b);
    if (kind === 'drum') { this.tone(m - 24, t, 0.25, 'sine', 0.5, 900, b); this.bell(m, t, 0.07, b); }
    if (kind === 'crystal') { this.tone(m, t, 1.2, 'triangle', 0.16, 5000, b, 0.05, true); this.bell(m + 12, t, 0.09, b); }
  }

  /** A short upward chirp for tap-to-twirl feedback. */
  chirp(): void {
    if (!this.ready()) return;
    const t = this.ctx!.currentTime;
    [76, 79, 84, 88].forEach((m, i) => this.bell(m, t + i * 0.055, 0.13, this.sfxBus!));
  }

  /** A low boom plus a sparkle tail, used for fireworks. */
  boom(): void {
    if (!this.ready()) return;
    const t = this.ctx!.currentTime;
    this.burst(t, 0.7, 0.16, 'lowpass', 380, this.sfxBus!);
    for (let i = 0; i < 12; i++) this.burst(t + 0.15 + Math.random() * 0.6, 0.04, 0.05, 'highpass', 4000 + Math.random() * 4000, this.sfxBus!);
  }

  private hz(m: number): number { return 440 * Math.pow(2, (m - 69) / 12); }

  /**
   * Queues a floating musical note at a world position, with an optional colour hint. Pure data: the
   * visual note-sprite renderer (`festival/world/Effects.tsx`, built in T5) drains this queue every frame.
   * Kept here (not in a three.js/R3F file) so `FestivalCreature.tsx` can emit notes without depending on
   * a component that may not exist yet in build order, and so the queue has exactly one owner.
   */
  emitNote(pos: THREE.Vector3, color?: string): void {
    if (noteQueue.length < 40) noteQueue.push({ x: pos.x, y: pos.y, z: pos.z, color });
  }
}

export const festivalAudio = new FestivalEngine();

export interface QueuedNote { x: number; y: number; z: number; color?: string }
const noteQueue: QueuedNote[] = [];
/** Drains and returns everything queued since the last call. Call once per frame from the note-sprite renderer. */
export function drainNoteQueue(): QueuedNote[] {
  return noteQueue.splice(0);
}

/** Keeps the engine's mute state mirrored to the app's global sound setting. Call once near the festival root. */
export function syncFestivalMuteWithSettings(): () => void {
  const apply = (sound: boolean) => festivalAudio.setMuted(!sound);
  apply(useSettings.getState().sound);
  return useSettings.subscribe((s) => apply(s.sound));
}
