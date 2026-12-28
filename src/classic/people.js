// The original blocky people. They face -z, with their feet at the origin. How they move is in ../people.js
import * as THREE from 'three';
import { meshBoxes, geometry, ps1 } from './render.js';
import { Figure } from '../people.js';
import { asTexture } from './textures.js';

const css = c => '#' + c.toString(16).padStart(6, '0');
function faceTexture(look, angry, asleep) {
  const c = document.createElement('canvas'); c.width = c.height = 16;
  const g = c.getContext('2d'), r = (col, x, y, w, h) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  r(css(look.skin), 0, 0, 16, 16);
  const hair = css(look.hair);
  if (look.silly && !asleep) { // googly, and not looking the same way
    const g2 = look.silly === 'gorlock';
    if (g2) { r('#ffffff', 2, 4, 5, 5); r('#22223a', 2, 6, 2, 2); r('#ffffff', 10, 5, 3, 3); r('#22223a', 12, 5, 1, 2); }
    else { r('#ffffff', 2, 4, 5, 5); r('#22223a', 5, 6, 2, 2); r('#ffffff', 10, 6, 3, 3); r('#22223a', 10, 7, 1, 1); r('#8a5a78', 2, 9, 5, 1); r('#8a5a78', 10, 9, 3, 1); }
    r(hair, 1, angry ? 4 : 2, 6, 1); r(hair, 10, angry ? 5 : 3, 4, 1);
    if (g2) { r('#4a1420', 4, 12, 8, angry ? 3 : 1); r('#ffffff', 4, 10, 2, 3); r('#ffffff', 11, 10, 2, 3); } else if (angry) { r('#6a1420', 5, 12, 6, 3); r('#ffffff', 5, 12, 6, 1); }
    if (!g2) r(hair, 2, 10, 12, 2);
    return asTexture(c);
  }
  if (asleep) for (const x of [3, 10]) r('#22223a', x, 8, 3, 1);
  else for (const x of [3, 10]) { r('#ffffff', x, 6, 3, 3); r('#22223a', x + 1, angry ? 7 : 6, 1, 2); }
  if (angry) { r(hair, 2, 4, 2, 1); r(hair, 4, 5, 2, 1); r(hair, 12, 4, 2, 1); r(hair, 10, 5, 2, 1); r('#6a1420', 5, 11, 6, 4); r('#ffffff', 5, 11, 6, 1); r('#ff8a70', 1, 9, 2, 2); r('#ff8a70', 13, 9, 2, 2); }
  else { r(hair, 3, 4, 3, 1); r(hair, 10, 4, 3, 1); r('#a04a40', 6, 12, 4, 1); }
  if (look.moustache) r(hair, 4, 10, 8, 2);
  if (look.lips && !angry) r(css(look.lips), 5, 12, 6, 2);
  if (look.glasses === 'cat') { const f = '#d83a9a'; for (const x of [2, 9]) { r(f, x, 5, 5, 1); r(f, x, 9, 5, 1); r(f, x, 5, 1, 5); r(f, x + 4, 5, 1, 5); } r(f, 7, 6, 2, 1); r(f, 1, 4, 2, 1); r(f, 0, 3, 1, 1); r(f, 13, 4, 2, 1); r(f, 15, 3, 1, 1); }
  else if (look.glasses) { for (const x of [2, 9]) { r('#22223a', x, 5, 5, 1); r('#22223a', x, 9, 5, 1); r('#22223a', x, 5, 1, 5); r('#22223a', x + 4, 5, 1, 5); } r('#22223a', 7, 6, 2, 1); }
  return asTexture(c);
}
function markTexture(ch, col) {
  const c = document.createElement('canvas'); c.width = c.height = 16;
  const g = c.getContext('2d'); g.font = 'bold 18px "Courier New", monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = '#1b2350'; for (const [x, y] of [[7, 9], [9, 9], [8, 8], [8, 10]]) g.fillText(ch, x, y);
  g.fillStyle = col; g.fillText(ch, 8, 9);
  return asTexture(c);
}

export class Model extends Figure {
  build(L, mats) {
    const mesh = boxes => new THREE.Mesh(geometry(meshBoxes(boxes.map(([x0, y0, z0, x1, y1, z1, tint]) => ({ x0, y0, z0, x1, y1, z1, tint, tex: 'plain' }))).plain), mats.plain);
    // Half-width of the torso, its depth, and arm thickness
    const [tw, td, aw] = L.build === 'buff' ? [0.42, 0.2, 0.14] : L.build === 'huge' ? [0.46, 0.3, 0.14] : [0.26, 0.14, 0.08];
    const body = [[-tw, 0.78, -td, tw, 1.38, td, L.shirt], [-tw * 0.9, 0.74, -td - 0.01, tw * 0.9, 0.84, td + 0.01, L.pants]];
    body.push([-0.2, 1.38, -0.19, 0.2, 1.76, 0.19, L.skin]);
    if (L.build === 'buff') body.push([-0.3, 1.36, -0.12, 0.3, 1.46, 0.14, L.skin], [-0.36, 1.12, -0.23, -0.03, 1.34, -0.19, L.skin], [0.03, 1.12, -0.23, 0.36, 1.34, -0.19, L.skin]);
    if (L.build === 'huge') body.push([-0.6, 1.26, -0.22, -0.4, 1.46, 0.22, 0xb8c0cc], [0.4, 1.26, -0.22, 0.6, 1.46, 0.22, 0xb8c0cc], [-0.47, 0.92, -0.31, 0.47, 1.0, 0.31, 0xd8a83a]);
    if (L.badge) body.push([0.08, 1.18, -td - 0.02, 0.18, 1.28, -td, 0xffd84d], [-0.27, 0.8, -0.16, 0.27, 0.87, 0.16, 0x111118]);
    if (L.headband) body.push([-0.21, 1.66, -0.2, 0.21, 1.72, 0.2, L.headband]);
    if (L.cap) body.push([-0.22, 1.74, -0.21, 0.22, 1.86, 0.21, L.cap], [-0.18, 1.74, -0.36, 0.18, 1.78, -0.2, L.cap]);
    if (L.horns) body.push([-0.18, 1.76, -0.17, 0.18, 1.88, 0.17, 0xb8c0cc], [-0.42, 1.76, -0.05, -0.23, 1.84, 0.05, L.horns], [0.23, 1.76, -0.05, 0.42, 1.84, 0.05, L.horns], [-0.42, 1.84, -0.04, -0.34, 2.02, 0.04, L.horns], [0.34, 1.84, -0.04, 0.42, 2.02, 0.04, L.horns]);
    if (L.cape) body.push([-0.44, 0.3, 0.31, 0.44, 1.4, 0.36, L.cape]);
    if (L.skirt) body.push([-0.27, 0.46, -0.17, 0.27, 0.8, 0.17, L.pants]);
    if (L.pearls) body.push([-0.13, 1.3, -0.16, 0.13, 1.35, -0.14, 0xffffff], [-0.05, 0.95, -0.155, 0.05, 1.3, -0.14, 0xf4f0ff]);
    if (L.tie) body.push([-0.05, 0.9, -0.16, 0.05, 1.36, -0.14, 0xd8344a]);
    if (L.backpack) body.push([-0.2, 0.85, 0.14, 0.2, 1.34, 0.34, L.backpack]);
    const cap = (y1, back, front = -0.2) => body.push([-0.22, 1.7, front, 0.22, y1, 0.21, L.hair], [-0.22, back, 0.05, 0.22, 1.7, 0.22, L.hair]);
    if (L.style === 'combover') body.push([-0.22, 1.5, -0.05, -0.2, 1.7, 0.21, L.hair], [0.2, 1.5, -0.05, 0.22, 1.7, 0.21, L.hair], [-0.18, 1.76, -0.18, 0.22, 1.79, 0.06, L.hair]);
    else if (L.style === 'cat') { cap(1.86, 1.46); body.push([-0.24, 1.46, -0.06, -0.2, 1.8, 0.22, L.hair], [0.2, 1.46, -0.06, 0.24, 1.8, 0.22, L.hair]); for (const s of [-1, 1]) for (const [w, a, b] of [[0.09, 1.86, 1.95], [0.06, 1.95, 2.03], [0.03, 2.03, 2.1]]) body.push([s * 0.14 - w, a, -0.06, s * 0.14 + w, b, 0.08, L.hair]); }
    else if (L.style === 'bob') { cap(1.88, 1.36, -0.24); body.push([-0.28, 1.36, -0.12, -0.2, 1.84, 0.22, L.hair], [0.2, 1.36, -0.12, 0.28, 1.84, 0.22, L.hair]); }
    else if (L.style === 'long') { cap(1.84, 1.1); body.push([-0.24, 1.24, -0.04, -0.2, 1.8, 0.22, L.hair], [0.2, 1.24, -0.04, 0.24, 1.8, 0.22, L.hair]); }
    else if (L.style === 'spiky') { cap(1.8, 1.5); for (const x of [-0.16, -0.02, 0.1]) body.push([x, 1.8, -0.14, x + 0.09, 1.9, -0.02, L.hair], [x, 1.8, 0.04, x + 0.09, 1.93, 0.16, L.hair]); }
    else cap(1.82, 1.5);
    if (L.beret) body.push([-0.26, 1.84, -0.2, 0.2, 1.94, 0.24, L.beret]);

    if (L.silly === 'janitor') body.push([-0.09, 1.86, -0.09, 0.09, 1.95, 0.09, 0xd84a3a], [-0.02, 1.95, -0.02, 0.02, 2.24, 0.02, 0xd8a860], // a plunger that will not come off
      [-0.22, 1.47, -0.23, 0.22, 1.53, -0.19, L.hair], [-0.28, 1.5, -0.22, -0.2, 1.58, -0.18, L.hair], [0.2, 1.5, -0.22, 0.28, 1.58, -0.18, L.hair], // a moustache with ambitions
      [-0.28, 0.8, -0.16, 0.28, 0.88, 0.16, 0x6a4428], [0.27, 0.66, -0.1, 0.36, 0.86, 0.04, 0x5ac8fa], [-0.36, 0.64, -0.06, -0.27, 0.86, 0.06, 0xffffff], [-0.36, 0.78, -0.061, -0.27, 0.82, 0.061, 0xff5f5f]);
    if (L.silly === 'gorlock') body.push([-0.07, 0.86, -0.33, 0.07, 1.36, -0.3, 0xff5fae], ...[0.92, 1.06, 1.2].map(y => [-0.035, y, -0.34, 0.035, y + 0.07, -0.32, 0xffe14d]), // a tie for the staff meeting
      [0.4, 1.46, -0.12, 0.6, 1.6, 0.14, 0xffe14d], [0.42, 1.58, -0.2, 0.58, 1.74, -0.04, 0xffe14d], [0.46, 1.62, -0.28, 0.54, 1.66, -0.2, 0xff8a2a]); // Sir Quacksworth
    // Whatever is above the collar turns with the head
    const top = body.filter(b => b[1] >= 1.05 && b[4] >= 1.6 && !(L.silly === 'gorlock' && b[0] >= 0.4) || L.silly === 'janitor' && b[1] >= 1.45);
    this.tilt.add(mesh(body.filter(b => !top.includes(b)))); this.head = new THREE.Group(); this.head.position.y = 1.4; this.tilt.add(this.head); const skull = mesh(top); skull.position.y = -1.4; this.head.add(skull);
    const limb = (x, y, boxes) => { const g = new THREE.Group(); g.position.set(x, y, 0); g.add(mesh(boxes)); g.joint = new THREE.Group(); g.add(g.joint); this.tilt.add(g); return g; }; // one piece: the joint bends nothing
    const leg = L.silly === 'gorlock' ? [[-0.09, -0.7, -0.09, 0.09, 0.01, 0.09, L.skin], [-0.13, -0.78, -0.24, 0.13, -0.62, 0.1, 0xff9ec8], [-0.1, -0.62, -0.16, -0.03, -0.44, -0.1, 0xff9ec8], [0.03, -0.62, -0.16, 0.1, -0.44, -0.1, 0xff9ec8]] // bunny slippers
      : [[-0.1, -0.7, -0.1, 0.1, 0.01, 0.1, L.pants], [-0.11, -0.78, -0.18, 0.11, -0.68, 0.1, L.silly ? 0xffd824 : 0x3a3038], ...(L.silly ? [[-0.115, -0.7, -0.115, 0.115, -0.42, 0.115, 0xffd824]] : [])];
    const bare = L.build === 'buff' ? L.skin : L.shirt, arm = [[-aw, -0.5, -aw, aw, 0.02, aw, bare], [-aw * 0.9, -0.62, -aw * 0.9, aw * 0.9, -0.5, aw * 0.9, L.silly === 'janitor' ? 0xffd824 : L.skin], ...(L.silly === 'gorlock' ? [[-0.17, -0.3, -0.17, 0.17, -0.14, 0.17, 0xff7a2a]] : [])]; // rubber gloves, or armbands in case of deep water
    this.legs = [limb(-0.13, 0.78, leg), limb(0.13, 0.78, leg)];
    const held = L.prop === 'mop' ? [[-0.02, -0.7, -1.1, 0.02, -0.66, 0.5, 0xd8a860], [-0.16, -0.78, -1.3, 0.16, -0.58, -1.08, 0xe8e8e0], [-0.09, -0.6, -1.32, -0.02, -0.53, -1.25, 0xffffff], [0.03, -0.6, -1.32, 0.1, -0.53, -1.25, 0xffffff], [-0.06, -0.58, -1.33, -0.03, -0.55, -1.31, 0x14141c], [0.05, -0.58, -1.33, 0.08, -0.55, -1.31, 0x14141c]] : L.prop === 'taser' ? [[-0.04, -0.7, -0.22, 0.04, -0.58, 0, 0xffd020]] : [];
    this.mop = L.prop === 'mop'; this.arms = [limb(-tw - aw - 0.01, 1.34, arm), limb(tw + aw + 0.01, 1.34, [...arm, ...held])];
    const ride = boxes => { const g = mesh(boxes); g.visible = false; this.root.add(g); return g; };
    if (L.build === 'huge') this.chair = ride([[-0.42, 0.42, -0.35, 0.42, 0.5, 0.35, 0x2a2a3a], [-0.42, 0.5, 0.3, 0.42, 1.15, 0.38, 0x2a2a3a], [-0.52, 0.02, -0.3, -0.45, 0.74, 0.42, 0x9098a8], [0.45, 0.02, -0.3, 0.52, 0.74, 0.42, 0x9098a8], [-0.4, 0.02, -0.62, -0.33, 0.2, -0.44, 0x9098a8], [0.33, 0.02, -0.62, 0.4, 0.2, -0.44, 0x9098a8]]);
    if (L.prop === 'mop') this.cart = ride([[-0.42, 0.18, -0.95, 0.42, 0.7, -0.2, 0xffd020], [-0.42, 0.12, -0.2, 0.42, 0.24, 0.55, 0x3a3a4a], [-0.36, 0.7, -0.85, 0.36, 0.76, -0.3, 0x5a8ad8], [-0.42, 0.7, -0.24, 0.42, 1.0, -0.18, 0x3a3a4a], ...[-0.46, 0.38].flatMap(x => [[x, 0, -0.85, x + 0.08, 0.2, -0.65, 0x18181c], [x, 0, 0.3, x + 0.08, 0.2, 0.5, 0x18181c]])]);
    this.faces = [faceTexture(L, false), faceTexture(L, true), faceTexture(L, false, true)];
    this.face = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.38), ps1({ map: this.faces[0] }));
    this.face.position.set(0, 0.17, -0.196); this.face.rotation.y = Math.PI; this.head.add(this.face);
    this.shade = new THREE.MeshBasicMaterial({ color: 0x101830, transparent: true, opacity: 0.28, depthWrite: false });
    this.marks = [markTexture('?', '#ffe14d'), markTexture('!', '#ff4050'), markTexture('Z', '#9ad0ff')];
  }
}

// Loose boxes: carrots, splats, your own hands
export function blocks(list, mats) {
  return new THREE.Mesh(geometry(meshBoxes(list.map(([x0, y0, z0, x1, y1, z1, tint]) => ({ x0, y0, z0, x1, y1, z1, tint, tex: 'plain' }))).plain), mats.plain);
}
export function makeItem(item, mats) {
  const boxes = item.kind === 'crate' ? [[-0.24, 0, -0.18, 0.24, 0.24, 0.18, 0xb07a48], [-0.2, 0.24, -0.14, -0.05, 0.28, 0.06, 0x22223a], [0, 0.24, -0.1, 0.16, 0.29, 0.12, 0x5fffe0], [0.08, 0.12, -0.2, 0.22, 0.2, -0.18, 0xffffff]]
    : item.kind === 'file' ? [[-0.12, 0, -0.16, 0.12, 0.05, 0.16, 0xe8c878], [-0.1, 0.05, -0.14, 0.1, 0.06, 0.14, 0xffffff], [-0.06, 0.06, -0.05, 0.08, 0.065, 0.02, 0xd8344a]]
    : item.kind === 'tape' ? [[-0.14, 0, -0.09, 0.14, 0.07, 0.09, 0x3a3a4a], [-0.1, 0.07, -0.05, -0.02, 0.08, 0.05, 0xffffff], [0.02, 0.07, -0.05, 0.1, 0.08, 0.05, 0xffffff], [0.11, 0.07, 0.03, 0.14, 0.1, 0.07, 0xff3030]]
    : item.kind === 'key' ? [[-0.12, 0, -0.02, 0.06, 0.03, 0.02, 0xffc830], [0.04, 0, -0.06, 0.14, 0.03, 0.06, 0xffc830], [-0.12, 0, 0.02, -0.09, 0.03, 0.06, 0xffc830]]
    : item.kind === 'phone'
    ? [[-0.09, 0, -0.17, 0.09, 0.03, 0.17, 0x22223a], [-0.075, 0.03, -0.14, 0.075, 0.035, 0.14, 0x5fffe0]]
    : [[-0.09, 0, -0.09, 0.09, 0.05, 0.09, 0x22222a], [-0.05, 0.05, -0.05, 0.05, 0.06, 0.05, 0xff5f5f]];
  const m = new THREE.Mesh(geometry(meshBoxes(boxes.map(([x0, y0, z0, x1, y1, z1, tint]) => ({ x0, y0, z0, x1, y1, z1, tint, tex: 'plain' }))).plain), mats.glow);
  m.position.set(item.x, item.f * 4 + item.y, item.z); m.scale.setScalar(1.6);
  return m;
}
// Your own arm, reaching away from you with the fist at the far end
export const forearm = (skin, sleeve, side, mats) => blocks([[-0.05, -0.06, 0.02, 0.05, 0.04, 0.34, sleeve], [-0.045, -0.05, -0.1, 0.045, 0.045, 0.02, skin], [side > 0 ? -0.06 : 0.04, -0.02, -0.08, side > 0 ? -0.04 : 0.06, 0.03, -0.01, skin]], mats);
export const makeCarrot = mats => blocks([[-0.035, -0.035, -0.06, 0.035, 0.035, 0.1, 0xff8a2a], [-0.022, -0.022, -0.16, 0.022, 0.022, -0.06, 0xff9d3d], [-0.03, -0.01, 0.1, 0.03, 0.05, 0.18, 0x5fc84a]], mats);
