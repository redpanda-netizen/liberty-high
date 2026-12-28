// Walkable grid plus A* for anyone who isn't the player. No three.js.
import { roomAt, STAIRS, toWorld } from './layout.js';
const G = 0.5, R = 0.38, WALK = 0.34;
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
const TOPS = STAIRS.map(s => toWorld(s.fr, ...s.at(0.5, 3.5))); // where each staircase meets the hall
const key = (i, j, y) => (i + 200) * 100000 + (j + 200) * 100 + Math.round(y * 2);

export class Nav {
  constructor(physics, spawn, rand = Math.random) {
    this.physics = physics; this.rand = rand;
    this.nodes = []; this.index = new Map();
    const add = (i, j, y) => {
      const n = { id: this.nodes.length, i, j, x: i * G, z: j * G, y, next: [], g: 0, stamp: 0, from: null, shut: 0 };
      this.nodes.push(n); this.index.set(key(i, j, y), n); return n;
    };
    const step = (n, di, dj) => {
      const i = n.i + di, j = n.j + dj, y = physics.ground(i * G, j * G, n.y);
      return y < n.y - 0.5 || physics.hits(i * G, j * G, y, R, 1.6, true) ? null : [i, j, y];
    };
    add(Math.round(spawn.x / G), Math.round(spawn.z / G), spawn.f * 4);
    for (let q = 0; q < this.nodes.length; q++) for (const [di, dj] of DIRS.slice(0, 4)) {
      const s = step(this.nodes[q], di, dj);
      if (s && !this.index.has(key(...s))) add(...s);
    }
    for (const n of this.nodes) DIRS.forEach(([di, dj], k) => {
      if (k > 3 && (!step(n, di, 0) || !step(n, 0, dj))) return;
      const s = step(n, di, dj), m = s && this.index.get(key(...s));
      if (m) n.next.push(m);
    });
    this.halls = [[], []];
    for (const n of this.nodes) {
      n.room = roomAt(n.y > 3 ? 1 : 0, n.x, n.z);
      if (n.room?.kind === 'hall') this.halls[n.room.f].push(n);
    }
    this.stamp = 0;
  }
  nearest(x, z, y) {
    const ci = Math.round(x / G), cj = Math.round(z / G);
    let any = null, best = null, da = 1e9, db = 1e9;
    for (let r = 0; r <= 8; r++) {
      for (let i = ci - r; i <= ci + r; i++) for (let j = cj - r; j <= cj + r; j++) {
        if (Math.max(Math.abs(i - ci), Math.abs(j - cj)) !== r) continue;
        for (const o of [0, -0.5, 0.5]) {
          const n = this.index.get(key(i, j, y + o));
          if (!n) continue;
          const d = Math.hypot(n.x - x, n.z - z);
          if (d < da) { da = d; any = n; }
          if (d < db && this.clear(x, z, y, n)) { db = d; best = n; }
        }
      }
      if (best) return best;
    }
    const floor = any ? y : this.physics.ground(x, z, y); // in mid-air: use the floor below
    return floor === y ? any : this.nearest(x, z, floor);
  }
  // Can someone walk straight from here to there?
  clear(x, z, y, to) {
    const dx = to.x - x, dz = to.z - z, n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.2));
    for (let i = 1; i <= n; i++) {
      const px = x + dx * i / n, pz = z + dz * i / n, g = this.physics.ground(px, pz, y);
      if (g < y - 0.5 || this.physics.hits(px, pz, g, WALK, 1.6, true)) return false;
      y = g;
    }
    return Math.abs(y - to.y) < 0.4;
  }
  path(x, z, y, tx, tz, ty) {
    const a = this.nearest(x, z, y), b = this.nearest(tx, tz, ty);
    if (!a || !b) return [];
    const s = ++this.stamp, N = [], F = [], up = b.y > 3;
    // Estimate: straight there, or by way of the nearer staircase if it's on the other floor
    const far = (x, z, u, v) => Math.sqrt((x - u) * (x - u) + (z - v) * (z - v));
    const rest = TOPS.map(([x, z]) => far(x, z, b.x, b.z));
    const h = n => { if (n.y > 3 === up) return 1.3 * far(n.x, n.z, b.x, b.z); let m = 1e9; for (let i = 0; i < TOPS.length; i++) m = Math.min(m, far(n.x, n.z, TOPS[i][0], TOPS[i][1]) + rest[i]); return 1.3 * m; };
    const push = (n, f) => { // binary heap: N holds nodes, F their scores
      let i = N.length; N.push(n); F.push(f);
      while (i) { const p = (i - 1) >> 1; if (F[p] <= f) break; N[i] = N[p]; F[i] = F[p]; i = p; }
      N[i] = n; F[i] = f;
    };
    const pop = () => {
      const top = N[0], n = N.pop(), f = F.pop(), len = N.length;
      if (len) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= len) break; if (c + 1 < len && F[c + 1] < F[c]) c++; if (F[c] >= f) break; N[i] = N[c]; F[i] = F[c]; i = c; } N[i] = n; F[i] = f; }
      return top;
    };
    a.g = 0; a.stamp = s; a.from = null; push(a, h(a));
    while (N.length) {
      const n = pop();
      if (n === b) break;
      if (n.shut === s) continue;
      n.shut = s;
      for (const m of n.next) {
        if (m.shut === s) continue;
        const g = n.g + (m.i === n.i || m.j === n.j ? G : G * 1.4142);
        if (m.stamp === s && m.g <= g) continue;
        m.stamp = s; m.g = g; m.from = n; push(m, g + h(m));
      }
    }
    if (b.stamp !== s) return [];
    const out = [];
    for (let n = b; n; n = n.from) out.push(n);
    out.reverse();
    const end = { x: tx, z: tz, y: ty };
    if (this.clear(b.x, b.z, b.y, end)) out.push(end);
    return out;
  }
  pick(list) { return list[Math.floor(this.rand() * list.length)]; }
  randomHall(f) { return this.pick(this.halls[f].length ? this.halls[f] : this.halls[0]); }
  randomNear(x, z, y, r) {
    for (let k = 0; k < 20; k++) {
      const a = this.rand() * 6.283, d = r * Math.sqrt(this.rand());
      const n = this.nearest(x + Math.cos(a) * d, z + Math.sin(a) * d, y);
      if (n) return n;
    }
    return this.nearest(x, z, y);
  }
}
