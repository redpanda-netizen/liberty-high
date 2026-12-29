// Placeholder sounds and music, all synthesised. Swap in real files later.
let ctx, out, musicBus, timer, song = null, step = 0, next = 0, on = true;
const hz = n => 440 * 2 ** ((n - 69) / 12);

export function wake() {
  if (!ctx) {
    ctx = new AudioContext(); out = ctx.createGain(); out.connect(ctx.destination);
    musicBus = ctx.createGain(); musicBus.gain.value = 0.35; musicBus.connect(out);
    timer = setInterval(schedule, 40);
  }
  ctx.resume(); out.gain.value = on ? 0.5 : 0;
}
export const toggle = () => { on = !on; if (out) out.gain.value = on ? 0.5 : 0; return on; };

function tone(freq, t, len, type = 'square', vol = 0.2, to = freq, bus = out) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + len);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + len);
  o.connect(g).connect(bus); o.start(t); o.stop(t + len + 0.02);
}
function noise(t, len, vol, freq, bus = out) {
  const b = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * len), ctx.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = b; f.type = 'bandpass'; f.frequency.value = freq; g.gain.value = vol; s.connect(f).connect(g).connect(bus); s.start(t);
}
const SFX = {
  door: t => { noise(t, 0.12, 0.5, 500); tone(150, t, 0.1, 'triangle', 0.3, 90); },
  step: t => noise(t, 0.05, 0.16, 900),
  buzz: t => { for (const d of [0, 0.22]) tone(110, t + d, 0.14, 'sawtooth', 0.2); },
  bell: t => { for (let i = 0; i < 22; i++) tone(i % 2 ? 1320 : 1180, t + i * 0.06, 0.07, 'square', 0.14); },
  pickup: t => { tone(660, t, 0.08); tone(990, t + 0.08, 0.14); },
  talk: t => { for (let i = 0; i < 4; i++) tone(220 + Math.random() * 160, t + i * 0.06, 0.05, 'square', 0.08); },
  shout: t => { for (let i = 0; i < 5; i++) tone(330 + Math.random() * 260, t + i * 0.07, 0.07, 'sawtooth', 0.13); },
  alarm: t => { for (const n of [0, 0.12, 0.24]) tone(880, t + n, 0.1, 'square', 0.2, 1300); },
  1: t => tone(500, t, 0.2, 'triangle', 0.4, 1100),
  2: t => { noise(t, 0.4, 1.4, 300); tone(120, t, 0.35, 'square', 0.4, 40); for (const d of [0.05, 0.13]) tone(1700, t + d, 0.12, 'triangle', 0.15, 1200); },
  crash: t => { noise(t, 0.5, 2, 420); noise(t + 0.02, 0.25, 1.2, 1900); tone(95, t, 0.4, 'square', 0.5, 30); for (let i = 0; i < 6; i++) tone(2100 - i * 190, t + 0.06 + i * 0.05, 0.09, 'triangle', 0.13, 1300); },
  whoosh: t => { noise(t, 0.35, 0.9, 1400); tone(260, t, 0.45, 'triangle', 0.35, 1250); },
  3: t => { tone(300, t, 0.45, 'triangle', 0.4, 1500); noise(t + 0.4, 0.2, 0.6, 250); },
  caught: t => [392, 370, 349, 294].forEach((f, i) => tone(f, t + i * 0.2, 0.22, 'sawtooth', 0.2)),
  punch: t => noise(t, 0.09, 0.5, 700),
  thump: t => { noise(t, 0.12, 1.2, 260); tone(170, t, 0.12, 'square', 0.3, 60); },
  throw: t => tone(420, t, 0.12, 'triangle', 0.25, 800),
  splat: t => { noise(t, 0.14, 0.8, 1100); tone(300, t, 0.1, 'triangle', 0.2, 90); },
  hurt: t => { tone(240, t, 0.18, 'sawtooth', 0.3, 90); noise(t, 0.1, 0.7, 400); },
  zap: t => { for (let i = 0; i < 7; i++) tone(i % 2 ? 1900 : 900, t + i * 0.035, 0.04, 'sawtooth', 0.18); },
  hiss: t => noise(t, 0.5, 0.7, 5200),
  boom: t => { noise(t, 0.6, 1.8, 140); tone(80, t, 0.5, 'square', 0.5, 28); },
  hush: t => { noise(t, 0.3, 0.35, 3200); tone(300, t + 0.12, 0.5, 'sine', 0.3, 120); },
  grab: t => { noise(t, 0.15, 1.2, 300); tone(200, t, 0.3, 'sawtooth', 0.3, 420); },
  strain: t => tone(170 + Math.random() * 90, t, 0.06, 'square', 0.16, 260),
  free: t => { noise(t, 0.2, 1, 900); [392, 587, 880].forEach((f, i) => tone(f, t + i * 0.06, 0.12, 'square', 0.2)); },
  slow: t => { tone(700, t, 0.6, 'sine', 0.35, 90); noise(t, 0.4, 0.4, 400); },
  camera: t => { noise(t, 0.03, 0.8, 3500); noise(t + 0.09, 0.05, 0.6, 2200); },
  tick: t => tone(900, t, 0.04, 'square', 0.1),
  right: t => { tone(784, t, 0.08); tone(1175, t + 0.08, 0.14); },
  wrong: t => { tone(196, t, 0.16, 'sawtooth', 0.22); tone(165, t + 0.14, 0.22, 'sawtooth', 0.22); },
  win: t => [523, 659, 784, 1047].forEach((f, i) => tone(f, t + i * 0.11, 0.2, 'square', 0.16)),
};
export const play = name => { if (ctx && on) SFX[name]?.(ctx.currentTime); };

// 16-step loops. Numbers are MIDI notes, 0 is a rest.
const SONGS = {
  intro: { bpm: 100, bass: [40, 0, 0, 40, 0, 0, 43, 0, 45, 0, 0, 45, 0, 43, 0, 38], lead: [64, 0, 67, 0, 71, 0, 69, 67, 0, 64, 0, 62, 64, 0, 0, 0, 64, 0, 67, 0, 71, 0, 74, 71, 0, 69, 0, 67, 69, 0, 0, 0], drums: 'k.h.s.h.k.k.s.hh' },
  chase: { bpm: 168, bass: [36, 36, 48, 36, 39, 36, 48, 36, 41, 41, 53, 41, 42, 41, 39, 38], lead: [72, 0, 0, 75, 0, 0, 72, 0, 77, 0, 78, 77, 75, 0, 72, 0, 72, 0, 0, 75, 0, 0, 79, 0, 78, 0, 77, 0, 75, 74, 72, 0], drums: 'k.hhs.h.k.k.s.hh' },
};
// The credits: 96 beats a minute, so a bar is 2.5 seconds and the cuts land on it
SONGS.credits = { bpm: 96, stab: [[0, [57, 60, 64]], [6, [57, 60, 64]], [16, [53, 57, 60]], [22, [53, 57, 60]], [32, [50, 53, 57]], [38, [50, 53, 57]], [48, [52, 56, 59]], [54, [52, 56, 59]], [60, [52, 56, 62]]],
  bass: [33, 0, 0, 33, 0, 45, 0, 33, 0, 0, 36, 0, 40, 0, 43, 0, 29, 0, 0, 29, 0, 41, 0, 29, 0, 0, 33, 0, 36, 0, 40, 0, 38, 0, 0, 38, 0, 50, 0, 38, 0, 0, 41, 0, 45, 0, 41, 0, 40, 0, 0, 40, 0, 52, 0, 40, 0, 44, 0, 47, 0, 44, 40, 0],
  lead: [0, 0, 0, 0, 0, 0, 0, 0, 76, 0, 74, 72, 0, 69, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 72, 0, 74, 72, 0, 69, 67, 69, 0, 0, 0, 0, 0, 0, 0, 0, 77, 0, 76, 74, 0, 72, 0, 74, 0, 0, 76, 0, 0, 80, 0, 76, 0, 0, 83, 0, 80, 0, 76, 0],
  drums: 'k.hhs.hkh.khs.hh' };
export function music(name) { if (song !== name) { song = name; step = 0; next = 0; } }
function schedule() {
  if (!song || ctx.state !== 'running') return;
  const s = SONGS[song], len = 15 / s.bpm;
  if (next < ctx.currentTime) next = ctx.currentTime + 0.05;
  while (next < ctx.currentTime + 0.15) {
    const b = s.bass[step % s.bass.length], l = s.lead[step % s.lead.length], d = s.drums[step % s.drums.length];
    if (b) tone(hz(b), next, len * 1.6, 'triangle', 0.6, hz(b), musicBus);
    if (l) tone(hz(l), next, len * 1.8, 'square', 0.2, hz(l), musicBus);
    if (d === 'k') tone(130, next, 0.12, 'sine', 0.8, 45, musicBus); else if (d === 's') noise(next, 0.12, 0.7, 1800, musicBus); else if (d === 'h') noise(next, 0.04, 0.4, 7000, musicBus);
    for (const [at, notes] of s.stab || []) if (step % 64 === at) for (const n of notes) tone(hz(n), next, len * 2.4, 'sawtooth', 0.09, hz(n), musicBus);
    next += len; step++;
  }
}
