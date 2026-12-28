// Intro stills, drawn as pixel art on a 240 x 135 canvas.
import { HEROES } from './people.js';
import { VP_LOOK } from './story.js';
import { SCHOOL } from './layout.js';

const css = c => '#' + c.toString(16).padStart(6, '0');
export const W = 240, H = 135;
const box = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
const word = (g, s, x, y, px, c) => { g.fillStyle = c; g.font = `bold ${px}px "Courier New", monospace`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, x, y); };

function person(g, look, x, y, s, { run = 0, angry = false } = {}) { // x, y = feet; s = scale in pixels
  const c = (col, a, b, w, h) => box(g, css(col), Math.round(x + a * s), Math.round(y + b * s), Math.ceil(w * s), Math.ceil(h * s));
  if (run) { c(look.pants, -4, -8, 3, 5); c(look.pants, -7, -5, 4, 3); c(look.pants, 1, -8, 3, 4); c(look.pants, 3, -6, 3, 6); c(look.shirt, 3, -17, 6, 3); c(look.skin, 9, -17, 2, 3); }
  else { c(look.pants, -4, -8, 3, 8); c(look.pants, 1, -8, 3, 8); c(look.shirt, -7, -17, 2, 7); c(look.shirt, 5, -17, 2, 7); c(look.skin, -7, -10, 2, 2); c(look.skin, 5, -10, 2, 2); }
  if (look.skirt && !run) c(look.pants, -5, -8, 10, 4);
  c(look.shirt, -5, -17, 10, 10);
  if (look.tie) c(0xd8344a, -0.5, -17, 1, 6);
  if (look.style === 'long') c(look.hair, -5, -25, 10, 10);
  c(look.skin, -4, -25, 8, 8);
  if (look.style === 'combover') { c(look.hair, -4.5, -24, 1, 4); c(look.hair, 3.5, -24, 1, 4); c(look.hair, -3, -26, 7, 1); } else { c(look.hair, -5, -27, 10, 3); if (look.style === 'spiky') for (const i of [-4, -1, 2]) c(look.hair, i, -29, 2, 2); }
  c(0xffffff, -3, -22, 2, 2); c(0xffffff, 1, -22, 2, 2); c(0x22223a, -2, -22, 1, 2); c(0x22223a, 2, -22, 1, 2);
  if (angry) { c(look.hair, -3, -23, 2, 0.6); c(look.hair, 1, -23, 2, 0.6); c(0x6a1420, -2, -19.5, 4, 2); } else c(0xa04a40, -1, -19, 3, 0.7);
  if (look.moustache) c(look.hair, -2.5, -20.3, 5, 1);
  if (look.lips && !angry) c(look.lips, -1.5, -19.2, 3, 1);
  if (look.glasses === 'cat') { for (const k of [-3.5, 0.5]) { c(0xd83a9a, k, -22.7, 3, 0.7); c(0xd83a9a, k, -20.1, 3, 0.6); } c(0xd83a9a, -4.6, -23.5, 1.4, 0.8); c(0xd83a9a, 3.2, -23.5, 1.4, 0.8); }
  if (look.pearls) c(0xffffff, -2, -16.8, 4, 0.8);
  if (look.style === 'cat') for (const k of [-5, 2]) { c(look.hair, k, -29, 3, 2.2); c(look.hair, k + 0.7, -30.6, 1.6, 1.8); }
}
function lockers(g, col) { for (let x = 0; x < W; x += 16) { box(g, col, x, 20, 15, 88); box(g, '#1b2350', x + 15, 20, 1, 88); for (const y of [28, 32, 36]) box(g, '#1b235066', x + 4, y, 7, 1); box(g, '#1b2350', x + 11, 62, 2, 6); } }

export const PANELS = [
  { text: `${SCHOOL}. Monday, 7:38 AM.`, draw(g) {
    ['#ffb36b', '#ffc98a', '#ffe0a8', '#bfe8ff'].forEach((c, i) => box(g, c, 0, 66 - i * 22, W, 22));
    box(g, '#fff2b0', 186, 30, 20, 20); box(g, '#5fae48', 0, 88, W, 47);
    box(g, '#c4654a', 24, 40, 192, 50); box(g, '#8a3a30', 24, 36, 192, 5);
    for (let x = 32; x < 208; x += 14) if (x < 100 || x > 130) for (const y of [48, 68]) { box(g, '#ffe9a0', x, y, 8, 10); box(g, '#8a3a30', x, y + 10, 8, 1); }
    box(g, '#d8344a', 84, 42, 72, 11); word(g, SCHOOL.split(' ')[0].toUpperCase(), 120, 48, 10, '#ffe14d'); box(g, '#2f7a58', 108, 66, 24, 24); box(g, '#1b2350', 119, 66, 2, 24);
    box(g, '#d8d0c0', 104, 90, 32, 45); box(g, '#ffc020', 10, 92, 70, 26); for (let x = 16; x < 70; x += 13) box(g, '#a8e0ff', x, 96, 9, 8); for (const x of [18, 58]) box(g, '#22223a', x, 114, 10, 10);
  } },
  { text: 'Vice Principal Dr. Cat runs this place. Nobody remembers hiring her.', draw(g) {
    box(g, '#5a3428', 0, 0, W, H); for (let x = 0; x < W; x += 24) box(g, '#4a2a20', x, 0, 2, H);
    box(g, '#ffe0a0', 20, 14, 40, 44); box(g, '#5a3428', 39, 14, 2, 44); box(g, '#e0b040', 178, 12, 40, 36); person(g, VP_LOOK, 198, 58, 1.3);
    person(g, VP_LOOK, 120, 118, 3.4, { angry: true }); box(g, '#7a4020', 30, 92, 180, 43); box(g, '#96582c', 30, 90, 180, 5);
    for (let i = 0; i < 15; i++) { const x = 44 + (i * 37) % 60 + (i > 8 ? 90 : 0), y = 84 - (i % 3) * 5; box(g, '#22223a', x, y, 9, 6); box(g, ['#5fffe0', '#ff8ad0', '#ffe14d'][i % 3], x + 1, y + 1, 7, 4); }
  } },
  { text: 'No phones. No running. No carrots. She will not say why carrots.', draw(g, hero) {
    lockers(g, '#a89c90'); box(g, '#f4e4b8', 0, 0, W, 20); box(g, '#f0ead8', 0, 108, W, 27); for (let x = 0; x < W; x += 24) box(g, x % 48 ? '#2a2a30' : '#d8b878', x, 108, 12, 13);
    person(g, { shirt: 0xff6fae, pants: 0xf4f0e0, hair: 0xffd860, skin: 0xf2c09a, style: 'long' }, 46, 124, 2.6, { run: 1, angry: true });
    person(g, { shirt: 0x58b878, pants: 0x4a4a5a, hair: 0x3a2418, skin: 0xc88a5a, tie: true }, 98, 126, 2.6, { run: 1, angry: true });
    person(g, HEROES[hero], 184, 126, 2.6, { run: 1 }); for (const [x, y] of [[212, 60], [220, 90], [150, 100]]) box(g, '#ff8a2a', x, y, 8, 3);
    for (const y of [70, 84, 98]) box(g, '#ffffff', 128 + y % 5, y, 22, 2);
  } },
  { text: 'You have one school week to take down Dr. Cat.', draw(g, hero) {
    box(g, '#1b2350', 0, 0, W, H); for (let i = 0; i < 12; i++) { g.save(); g.translate(120, 84); g.rotate(i * Math.PI / 6); g.fillStyle = '#d8344a'; g.beginPath(); g.moveTo(0, 0); g.lineTo(220, -28); g.lineTo(220, 28); g.fill(); g.restore(); }
    person(g, HEROES[hero], 120, 150, 4.4); ['M', 'T', 'W', 'T', 'F'].forEach((d, i) => { box(g, i ? '#fff6dc' : '#ffe14d', 14 + i * 44, 8, 36, 20); word(g, d, 32 + i * 44, 19, 14, '#1b2350'); });
  } },
];

const crowd = (g, y, s, n = 9) => { const C = [0xff7a5a, 0x5ac8fa, 0xffd84d, 0x9be07a, 0xc89cff], K = [0xf2c09a, 0xc88a5a, 0x8a5a3a]; for (let i = 0; i < n; i++) person(g, { shirt: C[i % 5], pants: 0x3a5a9a, hair: [0x3a2418, 0x222228, 0xb05020][i % 3], skin: K[i % 3], style: i % 2 ? 'long' : 'spiky' }, 14 + i * 27, y + (i % 2) * 6, s); };
export const ENDING = [
  { text: 'The whole school heard it. So did the parking lot. So did the school board.', draw(g) {
    lockers(g, '#a89c90'); box(g, '#f4e4b8', 0, 0, W, 20); box(g, '#f0ead8', 0, 108, W, 27); box(g, '#5a6478', 98, 4, 44, 26); for (let y = 8; y < 26; y += 4) box(g, '#1b2350', 104, y, 32, 2);
    for (const [x, w] of [[70, 20], [150, 20]]) for (const d of [0, 9, 18]) box(g, '#d8344a', x + (x < 100 ? -d : d), 16 - d / 3, 3, 8 + d * 0.7); crowd(g, 124, 2.1);
  } },
  { text: 'Dr. Cat left through the front doors, carrying one very large portrait.', draw(g) {
    ['#7fd4ff', '#a8e0ff', '#d0f0ff'].forEach((c, i) => box(g, c, 0, i * 30, W, 30)); box(g, '#5fae48', 0, 88, W, 47); box(g, '#c4654a', 0, 20, 90, 72); box(g, '#2f7a58', 34, 54, 26, 38); box(g, '#d8d0c0', 34, 92, 206, 24);
    person(g, VP_LOOK, 150, 116, 2.4); box(g, '#e0b040', 166, 52, 46, 54); box(g, '#506080', 170, 56, 38, 46); person(g, VP_LOOK, 189, 102, 1.5);
  } },
  { text: 'Every phone went home. Every bathroom got dividers. Nobody ever explained the carrots.', draw(g, hero) {
    box(g, '#1b2350', 0, 0, W, H); for (let i = 0; i < 12; i++) { g.save(); g.translate(120, 70); g.rotate(i * Math.PI / 6 + 0.2); g.fillStyle = i % 2 ? '#ffe14d' : '#ff8a2a'; g.beginPath(); g.moveTo(0, 0); g.lineTo(220, -58); g.lineTo(220, 58); g.fill(); g.restore(); }
    crowd(g, 134, 1.9); person(g, HEROES[hero], 104, 118, 3); person(g, { shirt: 0x2fc0a0, pants: 0x3a4a7a, hair: 0x2a1a14, skin: 0xb87a4a, style: 'spiky' }, 142, 118, 3);
    for (let i = 0; i < 26; i++) box(g, ['#ff5f5f', '#5fa8ff', '#6fe07a', '#ffffff'][i % 4], (i * 47) % 236, (i * 31) % 80, 4, 4);
  } },
];
