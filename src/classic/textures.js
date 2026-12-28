// The original low-res textures drawn in code. SIZE is how many metres one tile covers [u, v];
// 'fit' stretches the texture once over each face instead.
import * as THREE from 'three';
import { SCHOOL } from '../layout.js';

let seed = 7;
const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const noise = (g, w, h, base, amt) => {
  for (let x = 0; x < w; x++) for (let y = 0; y < h; y++) {
    const n = (R() - 0.5) * amt;
    g.fillStyle = `rgb(${base.map(c => Math.max(0, Math.min(255, c + n)) | 0)})`; g.fillRect(x, y, 1, 1);
  }
};
const rect = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
const grid = (g, c, w, h, sx, sy) => { for (let x = 0; x < w; x += sx) rect(g, c, x, 0, 1, h); for (let y = 0; y < h; y += sy) rect(g, c, 0, y, w, 1); };
const text = (g, s, x, y, px, c) => { g.fillStyle = c; g.font = `bold ${px}px "Courier New", monospace`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, x, y); };

const DEFS = {
  plain: [[4, 4], 8, 8, (g, w, h) => noise(g, w, h, [246, 246, 246], 14)],
  wall: [[4, 4], 64, 64, (g, w, h) => {
    noise(g, w, h, [244, 242, 236], 10);
    for (let y = 0; y < h; y += 8) { rect(g, '#dcd8ce', 0, y, w, 1); for (let x = (y / 8) % 2 * 8; x < w; x += 16) rect(g, '#dcd8ce', x, y, 1, 8); }
    rect(g, '#8f8a98', 0, 44, w, 2); rect(g, '#00000022', 0, 46, w, 18); rect(g, '#55506a', 0, 61, w, 3);
  }],
  brick: [[2, 2], 32, 32, (g, w, h) => {
    noise(g, w, h, [214, 112, 84], 26);
    for (let y = 0; y < h; y += 4) { rect(g, '#e8c8b0', 0, y, w, 1); for (let x = (y / 4) % 2 * 4; x < w; x += 8) rect(g, '#e8c8b0', x, y, 1, 4); }
  }],
  tile: [[2, 2], 32, 32, (g) => { noise(g, 32, 32, [240, 238, 226], 12); g.globalAlpha = 0.85; rect(g, '#7fb4d8', 0, 0, 16, 16); rect(g, '#7fb4d8', 16, 16, 16, 16); g.globalAlpha = 1; }],
  lino: [[2, 2], 32, 32, (g) => { noise(g, 32, 32, [226, 214, 186], 22); grid(g, '#c8b890', 32, 32, 16, 16); }],
  planks: [[2, 2], 32, 32, (g) => { noise(g, 32, 32, [206, 146, 88], 24); for (let y = 0; y < 32; y += 8) { rect(g, '#96603a', 0, y, 32, 1); rect(g, '#96603a', (y * 5) % 32, y, 1, 8); } }],
  carpet: [[2, 2], 32, 32, (g) => { noise(g, 32, 32, [98, 122, 178], 34); }],
  ceiling: [[2.4, 2.4], 32, 32, (g) => { noise(g, 32, 32, [232, 232, 224], 16); grid(g, '#b4b4b4', 32, 32, 16, 16); rect(g, '#ffffff', 18, 3, 12, 10); }],
  grass: [[3, 3], 32, 32, (g) => noise(g, 32, 32, [112, 198, 82], 60)],
  concrete: [[1.4, 1.4], 16, 16, (g) => { noise(g, 16, 16, [222, 218, 208], 20); grid(g, '#b8b4a8', 16, 16, 16, 16); }],
  wood: [[1, 1], 16, 16, (g) => { noise(g, 16, 16, [240, 232, 220], 22); for (let y = 2; y < 16; y += 5) rect(g, '#c8b8a4', 0, y, 16, 1); }],
  metal: [[1, 1], 16, 16, (g) => { noise(g, 16, 16, [236, 238, 242], 12); grid(g, '#a8b0b8', 16, 16, 16, 8); }],
  leaf: [[1.6, 1.6], 16, 16, (g) => noise(g, 16, 16, [220, 236, 200], 90)],
  court: [[4, 4], 32, 32, (g) => { noise(g, 32, 32, [224, 168, 104], 16); for (let y = 0; y < 32; y += 4) rect(g, '#b88048', 0, y, 32, 1); }],
  railing: ['fitV', 16, 16, (g) => { rect(g, '#5a5468', 0, 0, 16, 16); rect(g, '#ffffff', 0, 0, 16, 3); for (let x = 1; x < 16; x += 4) rect(g, '#f0f0f0', x, 0, 2, 16); }],
  locker: ['fit', 16, 48, (g) => { rect(g, '#ffffff', 0, 0, 16, 48); rect(g, '#7c7888', 0, 0, 1, 48); rect(g, '#7c7888', 15, 0, 1, 48); for (const y of [5, 8, 11, 39, 42]) rect(g, '#8c8898', 4, y, 8, 1); rect(g, '#444', 11, 23, 2, 5); }],
  lockerOpen: ['fit', 16, 48, (g) => { rect(g, '#ffffff', 0, 0, 16, 48); rect(g, '#14142a', 2, 1, 14, 46); rect(g, '#ff5f5f', 0, 0, 3, 48); rect(g, '#8c8ca8', 4, 10, 12, 1); rect(g, '#5fa8ff', 7, 12, 5, 9); }],
  books: [[1, 1], 32, 32, (g) => { rect(g, '#6a4428', 0, 0, 32, 32); for (const y of [1, 17]) for (let x = 0; x < 32; x += 3) { const h = 9 + (R() * 4 | 0); rect(g, ['#e05050', '#50a0e0', '#f0d050', '#60c070', '#b070d0', '#f0f0e0'][R() * 6 | 0], x, y + 13 - h, 3 - (R() > 0.5), h); } }],
  board: ['fit', 64, 24, (g) => { rect(g, '#2f7a58', 0, 0, 64, 24); text(g, '2+2=5?', 32, 12, 12, '#eafff0'); }],
  screen: ['fit', 16, 12, (g) => { rect(g, '#333340', 0, 0, 16, 12); rect(g, '#5fd8ff', 1, 1, 14, 9); rect(g, '#ffffff', 3, 3, 6, 1); rect(g, '#ffffff', 3, 5, 9, 1); }],
  vending: ['fit', 32, 64, (g) => { rect(g, '#ffffff', 0, 0, 32, 64); rect(g, '#1c2440', 3, 6, 19, 42); for (let y = 0; y < 5; y++) for (let x = 0; x < 3; x++) rect(g, ['#ff6060', '#60d0ff', '#ffe060', '#70e080'][(x + y) % 4], 5 + x * 6, 9 + y * 8, 4, 5); rect(g, '#222', 25, 20, 4, 8); rect(g, '#222', 5, 52, 15, 6); }],
  bin: ['fit', 16, 16, (g) => { rect(g, '#ffffff', 0, 0, 16, 16); for (let x = 2; x < 16; x += 4) rect(g, '#c0d8c4', x, 3, 1, 13); rect(g, '#1a3a24', 4, 2, 8, 4); }],
  trophy: ['fit', 48, 32, (g) => { rect(g, '#7a4a28', 0, 0, 48, 32); rect(g, '#bfe8ff', 2, 2, 44, 28); rect(g, '#7a4a28', 2, 15, 44, 2); for (let i = 0; i < 6; i++) for (const y of [6, 20]) { rect(g, '#ffc830', 5 + i * 7, y, 4, 5); rect(g, '#d89820', 6 + i * 7, y + 5, 2, 4); } }],
  banner: ['fit', 128, 24, (g) => { rect(g, '#d8344a', 0, 0, 128, 24); text(g, SCHOOL.toUpperCase(), 64, 13, 14, '#ffe14d'); }],
  menu: ['fit', 96, 24, (g) => { rect(g, '#2a2030', 0, 0, 96, 24); text(g, 'COFFEE', 48, 13, 16, '#ffe9b0'); }],
  portrait: ['fit', 32, 24, (g) => { rect(g, '#e0b040', 0, 0, 32, 24); rect(g, '#506080', 2, 2, 28, 20); rect(g, '#f0c0a0', 12, 6, 8, 9); rect(g, '#402818', 12, 4, 8, 3); rect(g, '#402818', 13, 11, 6, 1); rect(g, '#303040', 9, 15, 14, 7); }],
  intercom: ['fit', 32, 16, (g) => { rect(g, '#b0b8c8', 0, 0, 32, 16); for (let x = 2; x < 14; x += 2) rect(g, '#404858', x, 3, 1, 10); for (let i = 0; i < 6; i++) rect(g, i === 2 ? '#ff4040' : '#40d060', 17 + (i % 3) * 5, 4 + (i / 3 | 0) * 5, 3, 3); }],
  paint: ['fit', 16, 16, (g) => { noise(g, 16, 16, [250, 244, 224], 10); for (let i = 0; i < 14; i++) rect(g, ['#ff5f5f', '#5fa8ff', '#ffd84d', '#6fe07a', '#c27aff'][i % 5], R() * 12 + 1 | 0, R() * 12 + 1 | 0, 3, 3); }],
  mirror: ['fit', 16, 8, (g) => { rect(g, '#c8ecf8', 0, 0, 16, 8); rect(g, '#ffffff', 3, 1, 2, 6); }],
  shutter: [[2, 1], 32, 16, (g) => { rect(g, '#aab4c0', 0, 0, 32, 16); for (let y = 0; y < 16; y += 4) rect(g, '#78828e', 0, y, 32, 1); }],
  door: ['fit', 32, 64, (g) => { rect(g, '#ffffff', 0, 0, 32, 64); rect(g, '#d8c8b8', 2, 2, 28, 60); rect(g, '#a8e0ff', 9, 7, 14, 18); rect(g, '#ffffff', 11, 8, 2, 16); rect(g, '#fff0a0', 25, 34, 4, 5); rect(g, '#b8a898', 4, 54, 24, 7); }],
};

export const SIZE = {};
export function makeTextures() {
  const out = {};
  for (const [name, [size, w, h, draw]] of Object.entries(DEFS)) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    out[name] = asTexture(c); SIZE[name] = size;
  }
  return out;
}
export function asTexture(c) {
  const t = new THREE.CanvasTexture(c);
  t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestMipmapLinearFilter;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
export function signTexture(s, staff) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 20;
  const g = c.getContext('2d');
  rect(g, staff ? '#d8344a' : '#1b2350', 0, 0, 128, 20);
  text(g, (staff ? s + ' - STAFF' : s).toUpperCase(), 64, 11, staff ? 10 : 12, '#fff');
  return asTexture(c);
}
