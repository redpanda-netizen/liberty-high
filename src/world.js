// Turns the floor plan into boxes, colliders, walkable surfaces, doors and hiding spots.
// Everything carries fr, the grid it was drawn on (see FRAMES in layout.js). Hiding spots and doors also get world positions.
// Still no three.js: tools/check-map.js runs this same code.
import { ROOMS, DOORS, STAIRS, BINS, COLUMNS, RAILS, PHASE1, OPEN_LOCKER_EVERY, CLASSIC, FLOOR_H, SLAB, WALL, DOOR_H, roomAt, toWorld, toLocal } from './layout.js';
import { Physics } from './physics.js';
import { furnish } from './classic/furniture.js';

const T = WALL / 2, EPS = 0.002;
const FACE = { n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] };
const FLOOR_TEX = { hall: 'tile', library: 'carpet', vp: 'carpet', lounge: 'carpet', coffee: 'planks', art: 'planks', club: 'carpet', balcony: 'tile', lobby: 'tile', gym: 'court', music: 'planks' };
export const BLUE = CLASSIC ? 0x8ab4ff : 0x2a55d0, SLATE = 0x9fb0c8, RAIL = CLASSIC ? 0xffd84d : 0xb8c0cc;

export function buildWorld({ phase = 0 } = {}) {
  const boxes = [], colliders = [], surfaces = [], glass = [], signs = [], hides = [];

  // Render a box, make it solid, or both. tex null = collider only.
  // floor: how a floor texture runs, or { shape } for something rounder (see shapes.js). While soft is on, everything gets rounded edges.
  let soft = false;
  const box = (fr, x0, y0, z0, x1, y1, z1, tex, tint = 0xffffff, solid = false, faces, floor) => {
    if (tex) { const q = { fr, x0, y0, z0, x1, y1, z1, tex, tint, faces, floor: floor?.shape ? undefined : floor }, shape = floor?.shape || (soft && !floor && !faces && 'soft'); if (shape && !CLASSIC) q.shape = shape; boxes.push(q); }
    if (solid) colliders.push({ fr, x0, y0, z0, x1, y1, z1 });
  };
  const doors = DOORS.map(d => ({ ...d, y: d.f * FLOOR_H, open: false,
    locked: d.locked || (phase === 1 && PHASE1.lockDoors.includes(d.id) ? 'Locked for practice' : null) }));

  // ---- Floors, ceilings, furniture ----
  for (const r of ROOMS) {
    if (r.kind === 'solid') continue;
    const y = r.f * FLOOR_H, tex = r.floor || FLOOR_TEX[r.kind] || 'lino', hall = r.kind === 'hall';
    // Hall floors and ceilings are drawn once across the hall and repeat along it
    const lay = { o: [r.rect[0], r.rect[1]], turn: r.rect[2] - r.rect[0] > r.rect[3] - r.rect[1], over: !!r.over };
    // A backing sheet just behind each floor and ceiling, a little wider, so hairline gaps between slabs never show daylight
    const back = ([x0, z0, x1, z1], a, b) => CLASSIC || box(r.fr, x0 - 0.05, a, z0 - 0.05, x1 + 0.05, b, z1 + 0.05, 'plain', 0xb4aa98);
    if (r.kind === 'courtyard') { furnish((a, b0, ...m) => box(r.fr, a, b0, ...m), r); continue; } // open to the sky; its ground is laid in furniture.js
    if (r.f === 0) back(r.rect, -0.18, -0.02); else { if (r.floorRect !== null) back(r.floorRect || r.rect, y - SLAB + 0.02, y - 0.02); back(r.rect, 2 * FLOOR_H - SLAB + 0.02, 2 * FLOOR_H - 0.02); }
    const roof = Array.isArray(r.roof) ? r.roof : r.rect;
    if (r.roof) back(roof, FLOOR_H - SLAB + 0.02, FLOOR_H - 0.02);
    const top = r.kind === 'hall' && !r.floor && !CLASSIC ? 'hallCeiling' : 'ceiling';
    if (r.f === 0) box(r.fr, r.rect[0], -0.2, r.rect[1], r.rect[2], 0, r.rect[3], tex, 0xffffff, false, null, lay);
    else {
      if (r.floorRect !== null) {
        const [x0, z0, x1, z1] = r.floorRect || r.rect;
        box(r.fr, x0, y - SLAB, z0, x1, y, z1, tex, 0xffffff, false, { ny: [top, 0xffffff] }, lay);
        surfaces.push({ fr: r.fr, x0, z0, x1, z1, ya: y, yb: y });
      }
      box(r.fr, r.rect[0], 2 * FLOOR_H - SLAB, r.rect[1], r.rect[2], 2 * FLOOR_H, r.rect[3], top, 0xffffff, false, null, lay);
    }
    if (r.roof) box(r.fr, roof[0], FLOOR_H - SLAB, roof[1], roof[2], FLOOR_H, roof[3], 'ceiling');
    soft = true; furnish((a, b0, c, d, b1, e, ...m) => box(r.fr, a, b0 + y, c, d, b1 + y, e, ...m), r); soft = false;
  }

  // ---- Walls ----
  const lines = new Map(); // "grid|f|line|at" -> breakpoints
  for (const r of ROOMS) {
    const [x0, z0, x1, z1] = r.rect;
    for (const [side, line, at, a, b] of [['w', 'x', x0, z0, z1], ['e', 'x', x1, z0, z1], ['n', 'z', z0, x0, x1], ['s', 'z', z1, x0, x1]]) {
      if (r.noWall === side) continue;
      const k = `${r.fr}|${r.f}|${line}|${at}`;
      if (!lines.has(k)) lines.set(k, new Set());
      lines.get(k).add(a).add(b);
    }
  }
  const sides = (fr, f, line, at, m) => [-0.5, 0.5].map(o => roomAt(f, ...(line === 'x' ? toWorld(fr, at + o, m) : toWorld(fr, m, at + o))));
  const hallish = r => r && (r.kind === 'hall' || r.open);
  const wallNeeded = (fr, f, line, at, m) => {
    const [a, b] = sides(fr, f, line, at, m);
    if (!a && !b || a === b) return false;
    return !(hallish(a) && hallish(b));
  };
  const lockerWalls = [];

  for (const [k, set] of lines) {
    const [fr, fs, line, ats] = k.split('|'), f = +fs, at = +ats, y = f * FLOOR_H;
    const pts = [...set].sort((a, b) => a - b), need = (l, p, m) => wallNeeded(fr, f, l, p, m);
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1], mid = (a + b) / 2;
      if (!need(line, at, mid)) continue;
      const [A, B] = sides(fr, f, line, at, mid);
      const outdoors = r => !r || r.kind === 'courtyard', outside = outdoors(A) || outdoors(B);
      // Fill the notch at L-shaped corners, but not at T junctions
      const cross = line === 'x' ? 'z' : 'x';
      const ext = p => line === 'z' && !(need(cross, p, at - 0.5) && need(cross, p, at + 0.5)) ? T - EPS : 0;
      const lo = a - (i === 0 || !need(line, at, a - 0.5) ? ext(a) : 0);
      const hi = b + (i === pts.length - 2 || !need(line, at, b + 0.5) ? ext(b) : 0);

      const skin = (r, accent) => outdoors(r) ? ['brick', 0xffffff] : ['wall', accent && !CLASSIC && hallish(r) ? accent : r.color];
      const [n, p] = line === 'x' ? ['nx', 'px'] : ['nz', 'pz'];
      const put = (u0, y0, u1, y1, solid, accent) => {
        if (u1 - u0 < 0.001) return;
        const faces = { [n]: skin(A, accent), [p]: skin(B, accent) };
        line === 'x' ? box(fr, at - T, y + y0, u0, at + T, y + y1, u1, 'plain', 0xe8e0d0, solid, faces)
          : box(fr, u0, y + y0, at - T, u1, y + y1, at + T, 'plain', 0xe8e0d0, solid, faces);
      };

      const cuts = doors.filter(d => d.fr === fr && d.f === f && d.line === line && d.at === at && d.pos > a && d.pos < b)
        .map(d => ({ a: d.pos - d.w / 2, b: d.pos + d.w / 2, door: d }));
      // Windows to the outside, and from the upstairs halls down into the library
      const inner = outdoors(A) ? B || A : A, look = [A, B].some(r => r?.id === 'library2') && [A, B].some(r => r?.kind === 'hall');
      const tall = inner.kind === 'library' || inner.id === 'library2' && outside;
      const [sill, head] = tall ? [f ? 0 : 0.4, f ? 3.4 : FLOOR_H] : look ? [0.95, 3.3] : [0.9, 2.8];
      const noWin = ['boys', 'girls', 'janitor', 'records', 'stairs', 'storage', CLASSIC || 'kitchen', 'gym', 'choir'].includes(inner.kind);
      if (look || outside && !noWin) {
        const step = look || tall ? 2.4 : 2.9;
        for (let u = a + 1; u + 2 <= b - 0.9; u += step)
          if (!cuts.some(c => c.door && u < c.b + 0.4 && u + 2 > c.a - 0.4)) cuts.push({ a: u, b: u + 2 });
      }
      cuts.sort((p, q) => p.a - q.a);
      // Painted blue round the doors, cream everywhere else
      const paint = (u0, u1) => {
        const marks = cuts.filter(c => c.door && !c.door.noSign).flatMap(c => [[c.a - 0.65, c.a], [c.b, c.b + 0.65]]);
        let u = u0;
        for (const [m0, m1] of marks) {
          if (m1 <= u || m0 >= u1) continue;
          put(u, 0, Math.max(u, m0), FLOOR_H, false); put(Math.max(u, m0), 0, Math.min(u1, m1), FLOOR_H, false, BLUE); u = Math.min(u1, m1);
        }
        put(u, 0, u1, FLOOR_H, false);
        if (u1 - u0 > 0.001) line === 'x' ? box(fr, at - T, y, u0, at + T, y + FLOOR_H, u1, null, 0, true) : box(fr, u0, y, at - T, u1, y + FLOOR_H, at + T, null, 0, true);
      };
      let u = lo;
      for (const c of cuts) {
        paint(u, c.a);
        if (c.door) put(c.a, DOOR_H, c.b, FLOOR_H, false, c.door.noSign ? null : BLUE);
        else {
          put(c.a, 0, c.b, sill, false); put(c.a, head, c.b, FLOOR_H, false);
          const g = line === 'x' ? { x0: at - 0.02, x1: at + 0.02, z0: c.a, z1: c.b } : { x0: c.a, x1: c.b, z0: at - 0.02, z1: at + 0.02 };
          glass.push({ fr, ...g, y0: y + sill, y1: y + head });
          colliders.push({ fr, ...g, y0: y, y1: y + FLOOR_H, glass: true });
          if (tall) for (const h of [1.4, 2.6]) line === 'x' ? box(fr, at - 0.05, y + h, c.a, at + 0.05, y + h + 0.06, c.b, 'plain', 0xd8dce4) : box(fr, c.a, y + h, at - 0.05, c.b, y + h + 0.06, at + 0.05, 'plain', 0xd8dce4);
        }
        u = c.b;
      }
      paint(u, hi);

      // Remember hall walls with a room behind them: that is where lockers go
      const hall = A?.kind === 'hall' ? A : B?.kind === 'hall' ? B : null, other = hall === A ? B : A;
      if (hall && !outdoors(other) && !look) lockerWalls.push({ fr, f, line, at, a, b, cuts, dir: hall === A ? -1 : 1, hall, other });
    }
  }

  // ---- Lockers: fill the free wall between doors ----
  soft = true;
  const LW = 0.5, LD = 0.45, LH = 1.95;
  let count = 0, runs = 0;
  const lockers = { total: 0, open: 0, byHall: {} };
  for (const w of lockerWalls) {
    const y = w.f * FLOOR_H, near = w.at + w.dir * T;
    // Work in (along the wall, height, out from the wall)
    const on = (p0, y0, q0, p1, y1, q1, ...m) => {
      const [a, b] = [near + w.dir * q0, near + w.dir * q1].sort((i, j) => i - j);
      return w.line === 'x' ? box(w.fr, a, y + y0, p0, b, y + y1, p1, ...m) : box(w.fr, p0, y + y0, a, p1, y + y1, b, ...m);
    };
    const face = w.line === 'x' ? (w.dir > 0 ? 'e' : 'w') : (w.dir > 0 ? 's' : 'n');
    let u = w.a + 0.6, prev = null;
    for (const c of [...w.cuts, { a: w.b - 0.6 + 0.95, b: 0 }]) {
      const room = c.a - 0.95 - u, n = Math.min(14, Math.floor(room / LW)), start = u + (room - n * LW) / 2;
      if (n >= 3) {
        on(start, 0, 0, start + n * LW, LH, LD, null, 0, true);
        colliders[colliders.length - 1].locker = true;
        for (let i = 0; i < n; i++) {
          const p = start + i * LW, isOpen = count++ % OPEN_LOCKER_EVERY === 4;
          lockers.total++;
          on(p + 0.01, 0, 0, p + LW - 0.01, LH, LD, isOpen ? 'lockerOpen' : 'locker', isOpen ? 0xffffff : w.hall.lockers);
          boxes[boxes.length - 1].out = face; // which way the door faces
          if (!isOpen) continue;
          lockers.open++;
          lockers.byHall[w.hall.id] = (lockers.byHall[w.hall.id] || 0) + 1;
          const m = p + LW / 2, c2 = near + w.dir * LD / 2;
          hides.push({ type: 'locker', name: 'locker', fr: w.fr, f: w.f, x: w.line === 'x' ? c2 : m, z: w.line === 'x' ? m : c2, y, eye: 1.5, face });
        }
        // Painted pillars at each end of the run, flush with the lockers
        const tint = runs++ % 3 === 1 ? SLATE : BLUE;
      }
      if (!CLASSIC && c.door && !c.door.noSign) dressDoor(on, c, c.door);
      prev = c; u = c.b + 0.95;
    }
  }

  soft = false;
  // ---- Stairs: two flights, a landing, and a nook underneath ----
  for (const { fr, at: spot, name, rail } of STAIRS) {
    const rect = (p0, q0, p1, q1) => { const [a, b] = spot(p0, q0), [c, d] = spot(p1, q1); return [Math.min(a, c), Math.min(b, d), Math.max(a, c), Math.max(b, d)]; };
    const put = (p0, y0, q0, p1, y1, q1, ...m) => { const [x0, z0, x1, z1] = rect(p0, q0, p1, q1); box(fr, x0, y0, z0, x1, y1, z1, ...m); };
    const [ox, oz] = spot(0, 0), [ex, ez] = spot(1, 0), along = ez !== oz, back = ex + ez < ox + oz;
    const surf = (p0, q0, p1, q1, ya, yb) => { const [x0, z0, x1, z1] = rect(p0, q0, p1, q1); surfaces.push({ fr, x0, z0, x1, z1, ya: back ? yb : ya, yb: back ? ya : yb, z: along }); };
    const E = 7 - T;
    for (let i = 0; i < 10; i++) {
      const p = i * 0.7, h = (i + 1) * 0.2, tint = i % 2 ? 0xc8ccd8 : 0xe8e8f0;
      put(1.5 + p, 0, 3.5, 2.2 + p, h, E, 'concrete', tint);
      put(7.8 - p, 1.6 + h, T, 8.5 - p, 2 + h, 3.5, 'concrete', tint);
    }
    put(8.5, 1.8, T, 11 - T, 2, E, 'concrete', 0xd8d8e4);
    surf(1.5, 3.5, 8.5, 7, 0, 2); surf(8.5, 0, 11, 7, 2, 2); surf(1.5, 0, 8.5, 3.5, 4, 2);
    put(1.5, 0, 3.4, 8.5, 5, 3.6, 'wall', BLUE, true);       // spine between flights
    put(8.5, 0, 3.5, 8.6, 1.79, E, 'wall', BLUE, true);      // closes the solid flight
    put(1.5, 4, 3.5, 1.6, 5, E, 'railing', RAIL, true);  // upstairs guard rail
    if (rail) put(-0.05, 4, 3, 0.05, 5.05, E, 'railing', 0xb8c0cc, true);
    const [x, z] = spot(9.7, 1.8);
    hides.push({ type: 'zone', name, fr, f: 0, zone: rect(3, 0, 11, 7), x, z, y: 0 });
  }

  // ---- Rails where the upstairs looks down on something ----
  for (const [x0, z0, x1, z1] of RAILS) box('m', x0, FLOOR_H, z0, x1, FLOOR_H + 1.05, z1, 'railing', RAIL, true);

  soft = true;
  // ---- Brick columns with stone bands ----
  for (const [fr, f, x, z, w] of COLUMNS) {
    const y = f * FLOOR_H;
    box(fr, x - w, y, z - w, x + w, y + FLOOR_H - SLAB, z + w, CLASSIC ? 'brick' : 'darkbrick', 0xffffff, true);
  }

  // ---- Trash bins ----
  for (const b of BINS) {
    const y = b.f * FLOOR_H, side = b.face === 'e' || b.face === 'w', [w, d] = side ? [0.55, 0.8] : [0.8, 0.55];
    box(b.fr, b.x - w, y, b.z - d, b.x + w, y + 1.15, b.z + d, 'bin', 0x5fd07a, true);
    box(b.fr, b.x - w - 0.05, y + 1.15, b.z - d - 0.05, b.x + w + 0.05, y + 1.25, b.z + d + 0.05, 'plain', 0x2f8a4a, false, null, { shape: 'plush' });
    hides.push({ type: 'bin', name: 'trash bin', fr: b.fr, f: b.f, x: b.x, z: b.z, y, eye: 1.0, face: b.face, place: b.place });
  }

  // ---- Practice shutters ----
  if (phase === 1) for (const [fr, x0, z0, x1, z1] of PHASE1.shutters) box(fr, x0, 0, z0, x1, 3.7, z1, 'shutter', 0xffffff, true);

  // ---- Doors and signs ----
  for (const d of doors) {
    const h = d.w / 2;
    colliders.push(d.line === 'x'
      ? { fr: d.fr, x0: d.at - 0.05, x1: d.at + 0.05, z0: d.pos - h, z1: d.pos + h, y0: d.y, y1: d.y + DOOR_H, door: d }
      : { fr: d.fr, z0: d.at - 0.05, z1: d.at + 0.05, x0: d.pos - h, x1: d.pos + h, y0: d.y, y1: d.y + DOOR_H, door: d });
    // World position, the direction through the doorway (n) and along the wall (t)
    [d.x, d.z] = toWorld(d.fr, ...(d.line === 'x' ? [d.at, d.pos] : [d.pos, d.at]));
    [d.nx, d.nz] = toWorld(d.fr, ...(d.line === 'x' ? [1, 0] : [0, 1])); [d.tx, d.tz] = toWorld(d.fr, ...(d.line === 'x' ? [0, 1] : [1, 0]));
    if (d.noSign) continue;
    const r = ROOMS.find(q => q.id === d.room), c = [(r.rect[0] + r.rect[2]) / 2, (r.rect[1] + r.rect[3]) / 2];
    const into = Math.sign((d.line === 'x' ? c[0] : c[1]) - d.at);
    d.into = into;
    signs.push({ fr: d.fr, text: r.name.replace(' (2F)', ''), staff: !!r.staffOnly, line: d.line, at: d.at - into * (T + 0.02), pos: d.pos, y: d.y + 2.68, dir: -into });
  }
  soft = false;

  for (const h of hides) {
    h.at = [h.x, h.z]; [h.x, h.z] = toWorld(h.fr, h.x, h.z);
    if (h.face) h.look = toWorld(h.fr, ...FACE[h.face]);
  }
  const physics = new Physics(colliders, surfaces);
  return { boxes, glass, signs, hides, doors, colliders, lockers, physics, phase };
}

// How far a point is through a doorway (0 in the opening, positive on the +n side) and along it (0 in the middle)
export const through = (d, x, z) => (x - d.x) * d.nx + (z - d.z) * d.nz;
export const along = (d, x, z) => (x - d.x) * d.tx + (z - d.z) * d.tz;
// Under a staircase?
export const inZone = (h, x, z) => { const [u, v] = toLocal(h.fr, x, z); return u > h.zone[0] && u < h.zone[2] && v > h.zone[1] && v < h.zone[3]; };
