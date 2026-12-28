// Checks the layout rules against the real collision geometry. Run: npm test
import { buildWorld } from '../src/world.js';
import { ROOMS, DOORS, ROUTES, BINS, SPAWN, PHASE1, FLOOR_H, MAP, roomAt, toWorld } from '../src/layout.js';

// What each school is held to
const RULES = {
  square: { hall: 66, exit: 14.5, turns: ['nwStair1', 'neStair1', 'swStair1', 'seStair1', 'nwStair2', 'neStair2', 'swStair2', 'seStair2'], ends: [[1, -28, 0], [1, 28, 0], [1, 0, -28], [1, 0, 28], [1, 0, 0], [0, 0, 33], [1, 0, 33]], two: ['library', 'lounge', 'gym', 'cafeteria', 'court'], bins: ['north hall', 'south hall', 'east hall', 'west hall', 'courtyard', 'cafeteria', 'skybridge'], from: ['n1', 's1'] },
}[MAP];
const R = 0.45, G = 0.25;   // widest staff radius, grid step
let failed = 0;
const ok = (pass, msg) => { if (!pass) failed++; console.log(`${pass ? 'ok  ' : 'FAIL'} ${msg}`); };
const key = (i, j, y) => `${i},${j},${Math.round(y * 2)}`;

function flood(world, [f, x, z], goal) {
  const P = world.physics, start = { i: Math.round(x / G), j: Math.round(z / G), y: f * FLOOR_H, d: 0 };
  const seen = new Map([[key(start.i, start.j, start.y), start]]);
  let layer = [start];
  while (layer.length) {
    const next = [];
    for (const n of layer) {
      if (goal && goal(n)) return { hit: n, seen };
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const i = n.i + di, j = n.j + dj, y = P.ground(i * G, j * G, n.y);
        if (y < n.y - 0.5) continue;               // never fall
        const k = key(i, j, y);
        if (seen.has(k) || P.hits(i * G, j * G, y, R)) continue;
        const m = { i, j, y, d: n.d + G }; seen.set(k, m); next.push(m);
      }
    }
    layer = next;
  }
  return { hit: null, seen };
}
const openAll = w => { for (const d of w.doors) d.open = !d.locked; return w; };
const roomsSeen = seen => {
  const s = new Set();
  for (const n of seen.values()) { const r = roomAt(n.y > 3 ? 1 : 0, n.i * G, n.j * G); if (r) s.add(r.id); }
  return s;
};

const w = openAll(buildWorld());
const sp = SPAWN.full, all = flood(w, [sp.f, sp.x, sp.z]);
const reached = roomsSeen(all.seen), walkable = ROOMS.filter(r => !['solid', 'void'].includes(r.kind));
const missing = walkable.filter(r => !reached.has(r.id)).map(r => r.name);
ok(!missing.length, `every room is reachable on foot (${walkable.length - missing.length}/${walkable.length})${missing.length ? ' missing: ' + missing : ''}`);
const out = [...all.seen.values()].filter(n => ![[0, 0], [0.3, 0], [-0.3, 0], [0, 0.3], [0, -0.3]].some(([a, b]) => roomAt(n.y > 3 ? 1 : 0, n.i * G + a, n.j * G + b)));
ok(!out.length, `no way to walk out of the building${out.length ? `: ${out.length} spots, first ${out[0].i * G},${out[0].j * G}` : ''}`);

// Both sides of every door can be stood on
const reach = (f, x, z) => all.seen.has(key(Math.round(x / G), Math.round(z / G), f * FLOOR_H));
const badDoors = w.doors.filter(d => !d.locked && ![-0.8, 0.8].every(o => reach(d.f, d.x + d.nx * o, d.z + d.nz * o)));
ok(!badDoors.length, `all ${w.doors.length - 1} working doors are clear on both sides ${badDoors.map(d => d.id)}`);

// Hall width: every hall fits the player (0.7 m) plus two staff (0.9 m each)
const halls = ROOMS.filter(r => r.kind === 'hall'), long = h => h.rect[3] - h.rect[1] > h.rect[2] - h.rect[0];
let min = 99, where = '';
for (const h of halls) {
  const [x0, z0, x1, z1] = h.rect, ns = long(h), [a, b, c, d] = ns ? [z0, z1, x0, x1] : [x0, x1, z0, z1];
  for (let u = a + 0.8; u <= b - 0.8; u += 0.25) {
    let run = 0, best = 0;
    for (let v = c; v <= d; v += 0.05) if (w.physics.hits(...toWorld(h.fr, ...(ns ? [v, u] : [u, v])), h.f * FLOOR_H, 0.01)) run = 0; else best = Math.max(best, run += 0.05);
    if (best < min) { min = best; where = `${h.name} (${h.id})`; }
  }
}
ok(min >= 2.5, `narrowest hall gap is ${min.toFixed(2)} m in ${where} (needs 2.50)`);

// Long halls are hard to win a chase in, so there is always a way off close by
const longest = halls.map(h => [Math.max(h.rect[2] - h.rect[0], h.rect[3] - h.rect[1]), h.name]).sort((a, b) => b[0] - a[0])[0];
ok(longest[0] <= RULES.hall, `longest hall is ${longest[0]} m (${longest[1]})`);
const spots = [...all.seen.values()].map(n => ({ x: n.i * G, z: n.j * G, f: n.y > 3 ? 1 : 0, y: n.y })).filter(n => Number.isInteger(n.x) && Number.isInteger(n.z) && Math.abs(n.y - n.f * 4) < 0.1).map(n => ({ ...n, room: roomAt(n.f, n.x, n.z) })).filter(n => n.room?.kind === 'hall' && !n.room.id.startsWith('link'));
const furthest = list => spots.map(s => [Math.min(...list.filter(q => q.f === s.f).map(q => Math.hypot(q.x - s.x, q.z - s.z))), s]).sort((a, b) => b[0] - a[0])[0];
const [exit, ea] = furthest([...w.doors.filter(d => !d.locked), ...(RULES.ends || []).map(([f, x, z]) => ({ f, x, z })), ...RULES.turns.map(id => { const h = ROOMS.find(q => q.id === id), [x, z] = toWorld(h.fr, (h.rect[0] + h.rect[2]) / 2, (h.rect[1] + h.rect[3]) / 2); return { f: h.f, x, z }; })]), [hide, ha] = furthest(w.hides.filter(h => h.type !== 'zone'));
ok(exit <= RULES.exit, `nowhere in a hall is more than ${exit.toFixed(1)} m from a door or a turn (${ea.room.name})`);
ok(hide <= 9, `nowhere in a hall is more than ${hide.toFixed(1)} m from a hiding spot (${ha.room.name})`);

// No dead-end halls: block any one hall and everywhere is still connected, with every door shut
{
  const shut = extra => { const c = buildWorld(); if (extra) c.physics.add(extra); return c; }, mid = h => toWorld(h.fr, (h.rect[0] + h.rect[2]) / 2 + 1.2, (h.rect[1] + h.rect[3]) / 2 + 1.2);
  const cut = halls.filter(h => {
    const [x0, z0, x1, z1] = h.rect, ns = long(h), m = ns ? (z0 + z1) / 2 : (x0 + x1) / 2, bar = { fr: h.fr, y0: h.f * 4, y1: h.f * 4 + 3, ...(ns ? { x0, x1, z0: m - 0.1, z1: m + 0.1 } : { z0, z1, x0: m - 0.1, x1: m + 0.1 }) };
    const o = halls.find(q => q.id === (h.id === RULES.from[0] ? RULES.from[1] : RULES.from[0])), seen = flood(shut(bar), [o.f, ...mid(o)]).seen, far = roomsSeen(seen);
    return halls.some(q => !far.has(q.id));
  });
  ok(!cut.length, `no dead ends: with every door shut you can still get round any blocked hall ${cut.map(h => h.id)}`);
}

for (const id of RULES.two) { const n = DOORS.filter(d => d.room === id).length; ok(n >= 2, `${id} has ${n} exits`); }
for (const h of halls) if (!h.id.startsWith('bridge') && Math.max(h.rect[2] - h.rect[0], h.rect[3] - h.rect[1]) > 20) ok(w.lockers.byHall[h.id] >= 3, `${h.name}: ${w.lockers.byHall[h.id] || 0} open lockers`);
ok(w.lockers.open < w.lockers.total / 4, `${w.lockers.open} of ${w.lockers.total} lockers open`);
ok(RULES.bins.every(p => BINS.some(b => b.place === p)), `${BINS.length} trash bins, some in every hall`);
const badHides = w.hides.filter(h => h.type === 'zone' ? !reach(0, h.x, h.z) : ![0.95, 1.2, 1.45].some(o => reach(h.f, h.x + h.look[0] * o, h.z + h.look[1] * o)));
ok(!badHides.length, `all ${w.hides.length} hiding spots can be walked up to ${badHides.map(h => `${h.name}@${h.at},${h.fr}${h.f}`)}`);

for (const r of ROUTES) {
  let total = 0, good = true; const legs = [];
  for (let i = 1; i < r.stops.length; i++) {
    const [, { f: f0, x: x0, z: z0 }] = r.stops[i - 1], [n1, { f: f1, x: x1, z: z1 }] = r.stops[i];
    const gi = Math.round(x1 / G), gj = Math.round(z1 / G);
    const { hit } = flood(w, [f0, x0, z0], n => n.i === gi && n.j === gj && Math.abs(n.y - f1 * FLOOR_H) < 0.3);
    if (!hit) { good = false; legs.push(`${n1}: BLOCKED`); } else { total += hit.d; legs.push(`${n1} ${hit.d.toFixed(0)}m`); }
  }
  ok(good, `route ${r.name}: ${legs.join(' > ')} (total ${total.toFixed(0)} m)`);
}

const p1 = openAll(buildWorld({ phase: 1 })), s1 = SPAWN.phase1;
const got = roomsSeen(flood(p1, [s1.f, s1.x, s1.z]).seen);
ok(got.size === PHASE1.rooms.length && PHASE1.rooms.every(r => got.has(r)), `practice is sealed to: ${[...got].join(', ')}`);

console.log(failed ? `\n${failed} check(s) failed` : '\nAll checks passed');
process.exit(failed ? 1 : 0);
