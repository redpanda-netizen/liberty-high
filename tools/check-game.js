// Plays the game logic with a bot, no browser. Run: npm test
// Parts: node tools/check-game.js rules | node tools/check-game.js caught | node tools/check-game.js monday <runs> <first seed>
import { Sim, addTeachers, ESCAPE_TIME } from '../src/sim.js';
import { Monday } from '../src/story.js';
import { FreeRoam } from '../src/campus.js';
import { SPAWN, SPOTS, MAP, roomAt } from '../src/layout.js';

const [part = 'all', runsArg = 6, seedArg = 10] = process.argv.slice(2);
let failed = 0;
const ok = (c, m) => { if (!c) failed++; console.log(`${c ? 'ok  ' : 'FAIL'} ${m}`); };
const rng = s => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const { x: X, z: Z, away: AWAY, lunch: LUNCH, pace: PACE, out: OUT, far: FAR } = SPOTS.test; // X, Z: a clear stretch of hall running to +z
const DT = 1 / 30, idle = { keys: {}, pressed: new Set() };
const make = (seed, o = {}) => { const log = []; const s = new Sim({ spawn: SPAWN.full, rand: rng(seed), on: (n, d) => log.push([n, d]), ...o }); s.log = log; return s; };
const run2 = (s, secs) => { for (let i = 0; i < secs * 30; i++) s.step(DT, idle); };
const count = (s, n) => s.log.filter(e => e[0] === n).length;

if (['all', 'rules'].includes(part)) {
{ // Teachers roam the halls and never get stuck in anything
  const s = make(1); addTeachers(s, [['average', 0], ['karen', 0], ['average', 0], ['average', 1], ['karen', 1], ['average', 1]]);
  s.player.warp(AWAY.x, AWAY.z, 0, 0);
  const halls = new Set(); let stuck = 0, walked = 0, floors = 0; const last = s.staff.map(q => q.floor);
  for (let i = 0; i < 30 * 240; i++) {
    const was = s.staff.map(q => ({ ...q.pos })); s.step(DT, idle);
    s.staff.forEach((q, k) => { walked += Math.hypot(q.pos.x - was[k].x, q.pos.z - was[k].z); if (q.floor !== last[k]) { floors++; last[k] = q.floor; }
      if (s.world.physics.hits(q.pos.x, q.pos.z, q.y, 0.25, 1.6, true)) stuck++; const r = roomAt(q.floor, q.pos.x, q.pos.z); if (r) halls.add(r.id); });
  }
  const H = [1, 2].flatMap(n => (MAP === 'square' ? ['n', 'e', 's', 'w'] : ['cw', 'cn', 'cs', 'nIn', 'nOut', 'wIn', 'wOut']).map(h => h + n));
  ok(H.every(h => halls.has(h)), `6 teachers visit all ${H.length} long halls in 4 minutes (${walked.toFixed(0)} m walked, ${floors} trips between floors)`);
  ok(!stuck, 'no teacher walks through walls or furniture'); ok(!s.chase, 'nobody gets chased for nothing');
}
{ // Notice bar: seen skipping in front, ignored behind, slower when far
  const spot = (dz, yaw, crouch) => { const s = make(2); s.rules.skip = true; s.player.warp(X, Z, 0, 0);
    const t = s.add({ staff: true, type: 'average', mode: 'stand', name: 'T', x: X, z: Z + dz, f: 0, yaw });
    for (let i = 0; i < 300; i++) { s.step(DT, { keys: crouch ? { KeyC: true } : {}, pressed: new Set() }); if (s.chase) return (i * DT); } return 0; };
  const near = spot(3, 0), far = spot(12, 0);
  ok(near > 0.5 && far > near, `notice bar fills in ${near.toFixed(1)} s up close, ${far.toFixed(1)} s from 12 m`);
  ok(!spot(6, Math.PI), 'a teacher facing away does not notice'); ok(!spot(12, 0, true), 'crouching at 12 m goes unseen');
}
{ // Moves
  for (const [n, kind, cd] of [[1, 'stumble', 8], [2, 'fly', 20], [3, 'trip', 12]]) {
    const s = make(3); s.known = { 1: true, 2: true, 3: true }; s.rules.skip = true; s.player.warp(X, Z, 0, Math.PI);
    const t = s.add({ staff: true, type: 'average', mode: 'roam', name: 'T', x: X, z: Z + 2.6, f: 0, yaw: 0 });
    s.startChase(1, [t]); s.step(DT, { keys: {}, pressed: new Set(['Digit' + n]) });
    ok(t.fall === kind && Math.abs(s.cool[n] - cd) < 0.1, `move ${n}: ${kind}, ${cd} s cooldown`);
    for (let i = 0; i < 60; i++) s.step(DT, idle);
    ok(!s.world.physics.hits(t.pos.x, t.pos.z, 0, 0.3) && !s.world.physics.hits(s.player.pos.x, s.player.pos.z, 0, 0.3), '  nobody ends up inside a wall');
  }
}
{ // The hit-stick throws them out in front of you, even from behind
  for (const [name, dz] of [['in front', 1.6], ['behind you', -1.6]]) {
    const s = make(6); s.known[2] = true; s.player.warp(X, Z + 2, 0, Math.PI); const t = s.add({ staff: true, type: 'average', mode: 'roam', name: 'T', x: X, z: Z + 2 + dz, f: 0, yaw: 0 });
    s.startChase(1, [t], '', true); s.step(DT, { keys: {}, pressed: new Set(['Digit2']) }); let top = 0, air = 0;
    for (let i = 0; i < 120 && t.fly; i++) { s.step(DT, idle); top = Math.max(top, t.lift || 0); air += DT; }
    const dx = t.pos.x - s.player.pos.x, ddz = t.pos.z - s.player.pos.z, d = Math.hypot(dx, ddz);
    ok(top > 1.2 && d > 2.5 && ddz / d > 0.5 && ['slam', 'flat'].includes(t.fall) && t.stun > 3, `hit-stick, teacher ${name}: flies ${top.toFixed(1)} m high for ${air.toFixed(1)} s, lands ${d.toFixed(1)} m ahead (${t.fall})`);
    ok(count(s, 'crash') === 1 && !s.world.physics.hits(t.pos.x, t.pos.z, 0, 0.3), '  and hits something without going through it');
  }
}
{ // One press of E: open, still open while held, second press shuts
  const s = make(7), d = s.world.doors.find(q => q.id === 'coffee'), e = { keys: { KeyE: true }, pressed: new Set(['KeyE']) }, held = { keys: { KeyE: true }, pressed: new Set() };
  s.player.warp(d.x, d.z + 1.2, 0, 0); s.step(DT, idle); s.step(DT, e); const once = d.open; for (let i = 0; i < 60; i++) s.step(DT, held); const still = d.open; s.step(DT, e);
  ok(once && still && !d.open, 'one press of E opens a door, holding it does nothing more, another press shuts it');
  const h = s.world.hides.find(q => q.type === 'bin' && q.f === 0); s.player.warp(h.x + h.look[0] * 1.3, h.z + h.look[1] * 1.3, 0, Math.atan2(h.look[0], h.look[1])); s.step(DT, idle); s.step(DT, e); const inside = s.player.hiding === h; s.step(DT, e); ok(inside && !s.player.hiding, 'one press gets into a trash bin, one gets out');
}
}
if (['all', 'caught'].includes(part)) {
{ // Standing still through the getaway: all three lessons still happen
  let good = 0;
  for (let seed = 1; seed <= 5; seed++) {
    const s = make(seed), m = new Monday(s); const o = SPOTS.byDesk; s.player.warp(o.x, o.z, 1, 0); m.vp = s.add({ type: 'vp', staff: true, mode: 'roam', name: 'VP', ...SPOTS.vpStart, f: 1 }); m.grabPhone();
    for (let i = 0; i < 30 * 40 && m.id === 'getaway' && !m.busted; i++) s.step(DT, { keys: {}, pressed: new Set(s.lesson && i % 10 === 0 ? ['Digit' + s.lesson.n] : []) });
    if (m.id === 'escape' && m.lessonsDone === 3) good++;
  }
  ok(good === 5, `standing still in the getaway still teaches all three moves (${good}/5)`);
}
{ // Getting caught, and hiding
  const s = make(4); new FreeRoam(s, 0, SPAWN.full); s.player.warp(X, Z, 0, 0);
  s.staff[0].warp(X, Z + 8, 0); s.staff[0].yaw = 0; s.startChase(1, [s.staff[0]]);
  for (let i = 0; i < 300 && s.chase; i++) s.step(DT, idle);
  ok(count(s, 'grab') === 1 && count(s, 'caught') === 1 && s.minutes > 470, 'standing still gets you caught, and the lecture costs ten minutes');
  const hide = seen => { const s = make(5); s.rules.skip = true; const h = s.world.hides.find(q => q.type === 'locker' && q.f === 0 && q.fr === 'm' && q.face === 's'), dir = h.x < (MAP === 'square' ? 0 : 32) ? 1 : -1;
    s.player.warp(h.x, h.z + 1.1, 0, 0); const t = s.add({ staff: true, type: 'average', mode: 'roam', name: 'T', x: h.x + 9 * dir, z: h.z + 1.5, f: 0, yaw: (seen ? 1 : -1) * dir * Math.PI / 2 });
    s.startChase(1, [t]); if (!seen) { t.warp(FAR.x, FAR.z, 0); }
    s.use({ kind: 'hide', spot: h }); let i = 0; for (; i < 30 * 45 && s.chase; i++) s.step(DT, idle); return [s, i * DT]; };
  const [a] = hide(true); ok(count(a, 'caught') === 1, 'staff who see you get into a locker pull you out');
  const [b, t] = hide(false); ok(count(b, 'escaped') === 1 && Math.abs(t - ESCAPE_TIME) < 3, `hiding unseen shakes them off after ${t.toFixed(0)} s`);
  ok(b.player.fitness === 1, 'escaping raises athleticism');
}

}

// A bot that plays Monday from the lobby to the front doors
// It sneaks a little: if a teacher is looking its way during the heist, it ducks into the nearest room
function monday(seed) {
  const s = make(seed, { spawn: { ...SPAWN.full } }), m = new Monday(s), p = s.player, times = {};
  let tick = 0, path = null, re = 0, lastStep = null, spot = null, days = 1;
  const held = {}; let duck = 0, den = null;
  const PUBLIC = ['hall', 'stairs', 'lobby', 'balcony'], safe = s.nav.nodes.filter(n => n.room && !PUBLIC.includes(n.room.kind) && !n.room.staffOnly);
  for (; tick < 30 * 600; tick++) {
    if (m.id !== lastStep) { times[m.id] = tick * DT; lastStep = m.id; path = null; }
    const keys = {}, pressed = new Set();
    if (tick * DT - times[m.id] > (['heist', 'escape'].includes(m.id) ? 240 : 100)) return { t: tick * DT, times, s, m }; // stuck
    if (s.log.some(e => e[0] === 'dayDone')) return { done: true, t: tick * DT, times, s, m };
    let goal = m.target;
    if (s.struggle) { if (tick % 5 === 0) pressed.add('Space'); }
    else if (s.dialog) { if (tick % 15 === 0) pressed.add(s.dialog.lines[s.dialog.i].choices ? 'Digit' + (1 + seed % 3) : 'Space'); }
    else if (s.lesson) { if (tick % 20 === 0) pressed.add('Digit' + s.lesson.n); }
    else if (m.id === 'text') { if (tick % 30 === 0) pressed.add('KeyP'); }
    else if (m.id === 'crouch') keys.KeyC = true;
    else if (p.hiding) { if (!s.chase && m.id !== 'escape') { if (tick % 40 === 0) pressed.add('KeyE'); } }
    else {
      if (s.chase && m.id !== 'getaway') { // run for a locker nobody is watching
        const foes = s.staff.filter(q => q.mode === 'chase');
        const far = (h, q) => Math.hypot(h.x - q.pos.x, h.z - q.pos.z) + (h.f !== q.floor ? 30 : 0);
        const worth = h => Math.min(25, ...foes.map(q => far(h, q))) - 0.6 * far(h, p) - (far(h, p) < 9 ? 20 : 0);
        if (!spot || (tick % 30 === 0 && foes.some(q => far(spot, q) < far(spot, p)))) spot = s.world.hides.filter(h => h.type !== 'zone').map(h => [worth(h), h]).sort((a, b) => b[0] - a[0])[0][1];
        goal = { x: spot.x, z: spot.z, f: spot.f };
        const danger = foes.find(q => q.stun <= 0 && q.dist(p) < 3);
        if (danger) for (const n of [1, 3, 2]) if (s.known[n] && s.cool[n] <= 0) { pressed.add('Digit' + n); break; }
        if (s.focus.use?.kind === 'hide' && !foes.some(q => q.canSee(p))) pressed.add('KeyE');
      } else if (['look', 'sprint'].includes(m.id)) goal = { ...PACE[tick % 200 < 100 ? 0 : 1], f: 0 };
      else if (m.id === 'heist') {
        const looking = s.staff.some(q => { const d = q.dist(p); return d < 16 && (p.pos.x - q.pos.x) * -Math.sin(q.yaw) + (p.pos.z - q.pos.z) * -Math.cos(q.yaw) > 0.2 * d && s.world.physics.sight(q.pos.x, q.y + 1.6, q.pos.z, p.pos.x, p.y + 1.4, p.pos.z); });
        if (looking && !duck) { let b = 1e9; for (const n of safe) { const d = Math.hypot(n.x - p.pos.x, n.z - p.pos.z) + Math.abs(n.y - p.y) * 10; if (d < b) { b = d; den = n; } } path = null; }
        duck = looking ? 90 : Math.max(0, duck - 1);
        if (!m.phoneItem.shown && s.staff.some(q => q.type === 'vp' && q.dist(p) < 18)) goal = { x: p.pos.x, z: p.pos.z, f: p.floor }; // let her get ahead
        if (duck) goal = { x: den.x, z: den.z, f: den.room.f };
      }
      else if (m.id === 'getaway') goal = SPOTS.flee;
      if (goal && (re-- <= 0 || !path)) { path = s.nav.path(p.pos.x, p.pos.z, p.y, goal.x, goal.z, goal.f * 4); re = 10; held.i = 0; }
      while (path?.length && held.i < path.length - 1 && s.nav.clear(p.pos.x, p.pos.z, p.y, path[held.i + 1]) && held.i < 14) held.i++;
      const w = path?.[held.i];
      if (w) {
        p.yaw = Math.atan2(p.pos.x - w.x, p.pos.z - w.z); keys.KeyW = true; keys.ShiftLeft = m.id !== 'heist' || !!s.chase || true;
        const u = s.focus.use; if (u?.kind === 'door' && !u.door.open && !u.door.locked) pressed.add('KeyE');
      }
      if (goal && Math.hypot(p.pos.x - goal.x, p.pos.z - goal.z) < 2.4 && p.floor === goal.f) {
        const who = s.people.filter(q => q.talk).sort((a, b) => a.dist(p) - b.dist(p))[0], it = s.items.find(q => q.shown);
        const at = m.id === 'exit' ? OUT : it && Math.hypot(it.x - p.pos.x, it.z - p.pos.z) < 3 ? it : who && who.dist(p) < 3 ? who.pos : goal;
        p.yaw = Math.atan2(p.pos.x - at.x, p.pos.z - at.z);
        if (tick % 10 === 0) { if (s.focus.item) pressed.add('KeyQ'); else if (s.focus.talk) pressed.add('Space'); }
        if (s.focus.use?.door?.exit) pressed.add('KeyE');
      }
    }
    s.step(DT, { keys, pressed });
  }
  return { t: tick * DT, times, s, m };
}
if (['all', 'caught'].includes(part)) { // Monday: nobody chases you until the phone is in your hand, because you do not know any moves yet
  const s = make(9), m = new Monday(s), o = SPOTS.byDesk, t = s.staff[0], p = s.player; m.vp = s.add({ type: 'vp', staff: true, mode: 'roam', name: 'VP', ...SPOTS.vpStart, f: 1 }); m.bell = true; m.phoneItem.shown = true; m.go('heist');
  let noticed = 0; const stare = (x, z, f) => { p.warp(x, z, f, 0); for (let i = 0; i < 30 * 12; i++) { t.warp(x, z + 2, f); t.yaw = 0; t.mode = 'stand'; s.step(DT, idle); noticed = Math.max(noticed, s.notice); } };
  stare(X, Z, 0); stare(o.x, o.z, 1);
  ok(m.id === 'heist' && !s.chase && !noticed && !s.log.some(e => e[0] === 'chase'), 'on Monday staff leave you alone in the halls and in the office');
  m.grabPhone(); ok(s.chase?.level === 3 && s.rules.staff && s.rules.skip, 'taking the phone starts the chase');
}
if (['all', 'caught'].includes(part)) { // Caught stealing the phone: back to the bell, phone back on the desk
  for (const where of ['getaway', 'escape']) {
    const s = make(8), m = new Monday(s), o = SPOTS.byDesk; m.vp = s.add({ type: 'vp', staff: true, mode: 'roam', name: 'VP', ...SPOTS.vpStart, f: 1 }); m.schedule = { 1: 'Art' }; m.bell = true; m.phoneItem.shown = false; s.player.warp(o.x, o.z, 1, 0); m.grabPhone(); if (where === 'escape') m.go('escape'); s.caught();
    const back = m.id === 'heist' && !s.phone.has && m.phoneItem.shown && m.target === SPOTS.byDesk && s.minutes === 480 && m.schedule[1] === 'Art' && s.log.some(e => e[0] === 'busted') && !s.chase; run2(s, 1);
    s.player.warp(o.x, o.z, 1, 0); m.grabPhone(); ok(back && m.id === 'getaway' && s.phone.has, `caught during the ${where}: the phone is back on the desk, and you can take it again`);
  }
}
if (['all', 'monday'].includes(part)) {
const N = +runsArg, runs = Array.from({ length: N }, (_, i) => monday(i + +seedArg));
const done = runs.filter(r => r.done), lost = runs.filter(r => !r.done);
console.log(`     Monday x${N}: ${done.length} finished, caught and sent back ${runs.map(r => r.m.busted).join(', ')} times, ${lost.length} never ended ${lost.map(r => r.m.id)}`);
ok(lost.every(r => ['heist', 'escape'].includes(r.m.id)), 'no playthrough gets stuck (still sneaking or running after 4 minutes is fine)');
if (N > 3) ok(done.length >= N / 2, 'a bot that sneaks a little usually finishes Monday');
ok(runs.every(r => r.times.heist), 'the tutorial always leads into the heist');
ok(runs.filter(r => r.times.getaway).every(r => r.times.escape), 'the getaway always teaches all three moves');
for (const r of done.slice(0, 2)) console.log('     steps:', Object.entries(r.times).map(([k, v]) => `${k} ${v.toFixed(0)}s`).join(', '), `| day ${r.t.toFixed(0)}s, ${JSON.stringify(r.m.schedule)}`);
}
console.log(failed ? `\n${failed} check(s) failed` : '\nAll checks passed');
process.exit(failed ? 1 : 0);
