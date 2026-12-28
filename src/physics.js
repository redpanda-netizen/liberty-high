// Collision for a flat-floored, two-storey building. No three.js here, so tools can use it too.
// Each piece of the building (see FRAMES in layout.js) keeps its own straight grid. Points are turned onto it to test.
import { FRAMES } from './layout.js';
const CELL = 4, STEP = 0.35;
const key = (i, j) => i * 1000 + j;

export class Physics {
  constructor(colliders, surfaces) {
    this.frames = Object.entries(FRAMES).map(([fr, { c, s }]) => ({ fr, c, s, grid: new Map(), surfaces: surfaces.filter(q => q.fr === fr) }));
    for (const c of colliders) this.add(c);
  }
  add(c) {
    const { grid } = this.frames.find(q => q.fr === c.fr);
    for (let i = Math.floor((c.x0 - 1) / CELL); i <= Math.floor((c.x1 + 1) / CELL); i++)
      for (let j = Math.floor((c.z0 - 1) / CELL); j <= Math.floor((c.z1 + 1) / CELL); j++) {
        const k = key(i, j);
        if (!grid.has(k)) grid.set(k, []);
        grid.get(k).push(c);
      }
  }

  // throughDoors: staff open doors as they go, so unlocked ones never block them
  static active(c, y, h, throughDoors) {
    return !(c.door && (c.door.open || (throughDoors && (!c.door.locked || c.door.keyed)))) && c.y0 < y + h && c.y1 > y + STEP;
  }
  // Is a standing circle here overlapping anything solid?
  hits(wx, wz, y, r, h = 1.6, throughDoors = false) {
    for (const F of this.frames) {
      const x = wx * F.c - wz * F.s, z = wx * F.s + wz * F.c, list = F.grid.get(key(Math.floor(x / CELL), Math.floor(z / CELL)));
      if (list) for (const c of list) {
        if (!Physics.active(c, y, h, throughDoors)) continue;
        const dx = x - Math.max(c.x0, Math.min(x, c.x1)), dz = z - Math.max(c.z0, Math.min(z, c.z1));
        if (dx * dx + dz * dz < r * r - 1e-9) return c;
      }
    }
    return null;
  }
  // Push a circle out of solids. Mutates p {x, z}.
  resolve(p, y, r, h = 1.6) {
    for (let pass = 0; pass < 4; pass++) {
      let moved = false;
      for (const F of this.frames) {
        let x = p.x * F.c - p.z * F.s, z = p.x * F.s + p.z * F.c, here = false;
        const list = F.grid.get(key(Math.floor(x / CELL), Math.floor(z / CELL)));
        if (list) for (const c of list) {
          if (!Physics.active(c, y, h)) continue;
          const cx = Math.max(c.x0, Math.min(x, c.x1)), cz = Math.max(c.z0, Math.min(z, c.z1));
          const dx = x - cx, dz = z - cz, d2 = dx * dx + dz * dz;
          if (d2 >= r * r) continue;
          here = true;
          if (d2 > 1e-10) {
            const d = Math.sqrt(d2);
            x = cx + dx / d * r; z = cz + dz / d * r;
          } else { // centre is inside the box: leave by the nearest face
            const o = [x - c.x0, c.x1 - x, z - c.z0, c.z1 - z], m = Math.min(...o);
            if (m === o[0]) x = c.x0 - r; else if (m === o[1]) x = c.x1 + r;
            else if (m === o[2]) z = c.z0 - r; else z = c.z1 + r;
          }
        }
        if (here) { moved = true; p.x = x * F.c + z * F.s; p.z = z * F.c - x * F.s; }
      }
      if (!moved) break;
    }
  }
  solidAt(wx, y, wz) {
    return this.frames.some(F => {
      const x = wx * F.c - wz * F.s, z = wx * F.s + wz * F.c;
      return F.grid.get(key(Math.floor(x / CELL), Math.floor(z / CELL)))?.some(c => !(c.door && c.door.open) && x > c.x0 && x < c.x1 && y > c.y0 && y < c.y1 && z > c.z0 && z < c.z1);
    });
  }
  // Clear line of sight between two points? Windows only block below the sill.
  sight(wax, ay, waz, wbx, by, wbz) {
    const dy = by - ay, n = Math.max(1, Math.ceil(Math.hypot(wbx - wax, wbz - waz) / 2));
    for (const F of this.frames) {
      const ax = wax * F.c - waz * F.s, az = wax * F.s + waz * F.c, dx = wbx * F.c - wbz * F.s - ax, dz = wbx * F.s + wbz * F.c - az, done = new Set();
      for (let i = 0; i <= n; i++) {
        const list = F.grid.get(key(Math.floor((ax + dx * i / n) / CELL), Math.floor((az + dz * i / n) / CELL)));
        if (list) for (const c of list) {
          if (done.has(c)) continue;
          done.add(c);
          if (c.door && c.door.open) continue;
          let t0 = 0, t1 = 1;
          for (const [o, d, lo, hi] of [[ax, dx, c.x0, c.x1], [ay, dy, c.y0, c.glass ? c.y0 + 0.9 : c.y1], [az, dz, c.z0, c.z1]]) {
            if (Math.abs(d) < 1e-9) { if (o < lo || o > hi) t1 = -1; continue; }
            const p = (lo - o) / d, q = (hi - o) / d;
            t0 = Math.max(t0, Math.min(p, q)); t1 = Math.min(t1, Math.max(p, q));
          }
          if (t0 <= t1) return false;
        }
      }
    }
    return true;
  }
  // Highest floor or ramp we could be standing on, given our current height. Ramps run along x, or z if s.z.
  ground(wx, wz, y) {
    let best = 0;
    for (const F of this.frames) {
      const x = wx * F.c - wz * F.s, z = wx * F.s + wz * F.c;
      for (const s of F.surfaces) {
        if (x < s.x0 || x > s.x1 || z < s.z0 || z > s.z1) continue;
        const h = s.ya + (s.yb - s.ya) * (s.z ? (z - s.z0) / (s.z1 - s.z0) : (x - s.x0) / (s.x1 - s.x0));
        if (h <= y + 0.5 && h > best) best = h;
      }
    }
    return best;
  }
}
