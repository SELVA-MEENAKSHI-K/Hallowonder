/**
 * Tiny procedural ambient sound engine (Web Audio). No audio files, nothing to download.
 * Sound is OFF by default; it only starts after the explorer turns it on (a user gesture).
 */
export interface AmbientPreset {
  id: string;
  pad: number[]; // MIDI notes held softly
  scale: number[]; // MIDI notes used for gentle melody
  wind: number; // 0..1
  voice: 'bell' | 'pluck' | 'whistle' | 'arp' | 'chime';
  every: [number, number]; // ms range between notes
  tempoLfo: number;
}

const midi = (n: number) => 440 * Math.pow(2, (n - 69) / 12);

export const AMBIENT_PRESETS: Record<string, AmbientPreset> = {
  wonder: { id: 'wonder', pad: [48, 55, 64], scale: [72, 74, 76, 79, 81], wind: 0.2, voice: 'chime', every: [1800, 3600], tempoLfo: 0.08 },
  london: { id: 'london', pad: [50, 57, 65], scale: [62, 65, 69, 72], wind: 0.45, voice: 'bell', every: [2600, 5200], tempoLfo: 0.05 },
  dublin: { id: 'dublin', pad: [50, 57, 62], scale: [74, 76, 78, 81, 83], wind: 0.5, voice: 'whistle', every: [2200, 4600], tempoLfo: 0.06 },
  salem: { id: 'salem', pad: [45, 52, 60], scale: [64, 67, 69, 72], wind: 0.35, voice: 'bell', every: [2400, 4800], tempoLfo: 0.05 },
  mexico: { id: 'mexico', pad: [48, 55, 60], scale: [67, 69, 72, 74, 76], wind: 0.12, voice: 'pluck', every: [900, 2100], tempoLfo: 0.1 },
  tokyo: { id: 'tokyo', pad: [53, 60, 67], scale: [72, 75, 77, 79, 82], wind: 0.05, voice: 'arp', every: [380, 900], tempoLfo: 0.15 },
  festival: { id: 'festival', pad: [48, 55, 64], scale: [72, 76, 79, 81, 84], wind: 0.08, voice: 'pluck', every: [500, 1100], tempoLfo: 0.2 },
  garden: { id: 'garden', pad: [45, 52, 59], scale: [69, 72, 74, 76, 79], wind: 0.3, voice: 'chime', every: [2000, 4200], tempoLfo: 0.06 },
};

class AmbientEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private nodes: AudioNode[] = [];
  private timer: ReturnType<typeof setTimeout> | null = null;
  private current: string | null = null;

  private ensure(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    if (!this.ctx) {
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0;
      this.master.connect(this.ctx.destination);
    }
    return this.ctx;
  }

  play(id: string) {
    const ctx = this.ensure();
    if (!ctx || !this.master) return;
    if (this.current === id) return;
    this.stopVoices();
    this.current = id;
    void ctx.resume();
    const p = AMBIENT_PRESETS[id] ?? AMBIENT_PRESETS.wonder;
    const m = this.master;
    m.gain.cancelScheduledValues(ctx.currentTime);
    m.gain.setTargetAtTime(0.5, ctx.currentTime, 1.2);

    // pad
    const padGain = ctx.createGain();
    padGain.gain.value = 0.05;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 900;
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = p.tempoLfo;
    lfoGain.gain.value = 300;
    lfo.connect(lfoGain).connect(filter.frequency);
    lfo.start();
    filter.connect(padGain).connect(m);
    p.pad.forEach((n, i) => {
      const o = ctx.createOscillator();
      o.type = i === 0 ? 'sine' : 'triangle';
      o.frequency.value = midi(n);
      o.detune.value = (i - 1) * 4;
      o.connect(filter);
      o.start();
      this.nodes.push(o);
    });
    this.nodes.push(lfo, lfoGain, filter, padGain);

    // wind (filtered noise)
    if (p.wind > 0) {
      const len = ctx.sampleRate * 2;
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 500;
      bp.Q.value = 0.6;
      const wl = ctx.createOscillator();
      wl.frequency.value = 0.07;
      const wg = ctx.createGain();
      wg.gain.value = 220;
      wl.connect(wg).connect(bp.frequency);
      wl.start();
      const g = ctx.createGain();
      g.gain.value = 0.035 * p.wind;
      src.connect(bp).connect(g).connect(m);
      src.start();
      this.nodes.push(src, bp, wl, wg, g);
    }

    const tick = () => {
      this.note(p);
      const [a, b] = p.every;
      this.timer = setTimeout(tick, a + Math.random() * (b - a));
    };
    this.timer = setTimeout(tick, 600);
  }

  private note(p: AmbientPreset) {
    const ctx = this.ctx;
    const m = this.master;
    if (!ctx || !m || ctx.state !== 'running') return;
    const n = p.scale[Math.floor(Math.random() * p.scale.length)];
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    const now = ctx.currentTime;
    let attack = 0.01;
    let decay = 1.6;
    let peak = 0.07;
    switch (p.voice) {
      case 'bell':
        o.type = 'sine';
        decay = 3.2;
        break;
      case 'pluck':
        o.type = 'triangle';
        decay = 0.7;
        peak = 0.09;
        break;
      case 'whistle':
        o.type = 'sine';
        attack = 0.15;
        decay = 1.8;
        peak = 0.05;
        break;
      case 'arp':
        o.type = 'square';
        decay = 0.25;
        peak = 0.025;
        break;
      default:
        o.type = 'sine';
        decay = 2.2;
    }
    o.frequency.value = midi(n);
    g.gain.setValueAtTime(0, now);
    g.gain.linearRampToValueAtTime(peak, now + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, now + attack + decay);
    o.connect(g).connect(m);
    o.start(now);
    o.stop(now + attack + decay + 0.1);
  }

  private stopVoices() {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
    for (const n of this.nodes) {
      try {
        (n as OscillatorNode).stop?.();
      } catch {
        /* already stopped */
      }
      try {
        n.disconnect();
      } catch {
        /* already disconnected */
      }
    }
    this.nodes = [];
  }

  stop() {
    const ctx = this.ctx;
    if (!ctx || !this.master) return;
    this.master.gain.setTargetAtTime(0, ctx.currentTime, 0.3);
    const old = this.current;
    this.current = null;
    setTimeout(() => {
      if (this.current === null && old) this.stopVoices();
    }, 900);
  }
}

export const ambient = new AmbientEngine();
