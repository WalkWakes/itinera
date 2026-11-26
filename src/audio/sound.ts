// All sound is synthesized live with Web Audio, so the game ships no audio files.
type Sfx = 'hover' | 'tap' | 'pop' | 'whoosh' | 'stamp' | 'coin' | 'success' | 'error' | 'squish';

let ctx: AudioContext | null = null;
let sfxGain: GainNode | null = null;
let musicGain: GainNode | null = null;
let sfxVol = 0.6;
let musicVol = 0.35;
let ambientTimer: number | null = null;
let ambientPreset: AmbientId = 'off';

function ac() {
  if (!ctx) {
    ctx = new AudioContext();
    sfxGain = ctx.createGain();
    sfxGain.gain.value = sfxVol;
    sfxGain.connect(ctx.destination);
    musicGain = ctx.createGain();
    musicGain.gain.value = musicVol;
    musicGain.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

function tone(freq: number, dur: number, opts: { type?: OscillatorType; gain?: number; delay?: number; slide?: number; out?: GainNode | null } = {}) {
  const c = ac();
  const t0 = c.currentTime + (opts.delay ?? 0);
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = opts.type ?? 'sine';
  o.frequency.setValueAtTime(freq, t0);
  if (opts.slide) o.frequency.exponentialRampToValueAtTime(opts.slide, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(opts.gain ?? 0.3, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g);
  g.connect(opts.out ?? sfxGain!);
  o.start(t0);
  o.stop(t0 + dur + 0.05);
}

function noise(dur: number, from: number, to: number, gain = 0.15) {
  const c = ac();
  const buf = c.createBuffer(1, Math.floor(c.sampleRate * dur), c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const src = c.createBufferSource();
  src.buffer = buf;
  const f = c.createBiquadFilter();
  f.type = 'bandpass';
  f.Q.value = 1.4;
  f.frequency.setValueAtTime(from, c.currentTime);
  f.frequency.exponentialRampToValueAtTime(to, c.currentTime + dur);
  const g = c.createGain();
  g.gain.setValueAtTime(gain, c.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
  src.connect(f); f.connect(g); g.connect(sfxGain!);
  src.start();
}

let lastHover = 0;
export function play(s: Sfx) {
  if (sfxVol <= 0) return;
  try {
    switch (s) {
      case 'hover': {
        const now = performance.now();
        if (now - lastHover < 60) return;
        lastHover = now;
        tone(1320, 0.05, { type: 'triangle', gain: 0.05 });
        break;
      }
      case 'tap': tone(660, 0.08, { type: 'triangle', gain: 0.18, slide: 880 }); break;
      case 'pop': tone(420, 0.12, { type: 'sine', gain: 0.3, slide: 980 }); break;
      case 'squish': tone(300, 0.16, { type: 'sine', gain: 0.3, slide: 180 }); tone(520, 0.1, { delay: 0.1, gain: 0.15, slide: 760 }); break;
      case 'whoosh': noise(0.35, 400, 2600, 0.12); break;
      case 'stamp': tone(110, 0.18, { type: 'square', gain: 0.12, slide: 60 }); noise(0.08, 2000, 900, 0.2); break;
      case 'coin': tone(988, 0.1, { type: 'square', gain: 0.07 }); tone(1319, 0.25, { type: 'square', gain: 0.07, delay: 0.08 }); break;
      case 'success': [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, { type: 'triangle', gain: 0.16, delay: i * 0.07 })); break;
      case 'error': tone(220, 0.18, { type: 'triangle', gain: 0.2, slide: 160 }); tone(180, 0.22, { type: 'triangle', gain: 0.18, delay: 0.12, slide: 130 }); break;
    }
  } catch { /* audio not available */ }
}

export function setSfxVolume(v: number) { sfxVol = v; if (sfxGain) sfxGain.gain.value = v; }
export function setMusicVolume(v: number) { musicVol = v; if (musicGain) musicGain.gain.value = v; }

export type AmbientId = 'off' | 'meadow' | 'lagoon' | 'starlight';
export const AMBIENTS: { id: AmbientId; name: string }[] = [
  { id: 'off', name: 'Off' },
  { id: 'meadow', name: 'Morning Meadow' },
  { id: 'lagoon', name: 'Lagoon Breeze' },
  { id: 'starlight', name: 'Starlight' },
];

const SCALES: Record<Exclude<AmbientId, 'off'>, { notes: number[]; type: OscillatorType; gap: number }> = {
  meadow: { notes: [523.25, 587.33, 659.25, 783.99, 880, 1046.5], type: 'triangle', gap: 900 },
  lagoon: { notes: [392, 440, 493.88, 587.33, 659.25, 783.99], type: 'sine', gap: 1300 },
  starlight: { notes: [329.63, 392, 440, 523.25, 659.25, 783.99], type: 'sine', gap: 1600 },
};

export function setAmbient(id: AmbientId) {
  ambientPreset = id;
  if (ambientTimer) { clearTimeout(ambientTimer); ambientTimer = null; }
  if (id === 'off') return;
  const s = SCALES[id];
  const step = () => {
    if (ambientPreset !== id) return;
    try {
      if (musicVol > 0) {
        const n = s.notes[Math.floor(Math.random() * s.notes.length)];
        tone(n, 2.6, { type: s.type, gain: 0.07, out: musicGain });
        if (Math.random() < 0.35) tone(n / 2, 3.2, { type: 'sine', gain: 0.05, out: musicGain, delay: 0.2 });
      }
    } catch { /* ignore */ }
    ambientTimer = window.setTimeout(step, s.gap + Math.random() * s.gap);
  };
  step();
}

/** Browsers require a user gesture before audio; call once on first click. */
export function unlockAudio() { try { ac(); } catch { /* ignore */ } }
