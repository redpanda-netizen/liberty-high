// Silent knockouts, breaking out of a teacher's grip, slow motion, and no money anywhere. Run: npm test
import { readFileSync, readdirSync } from 'node:fs';
import { Sim } from '../src/sim.js';
import { Monday } from '../src/story.js';
import { SchoolDay, Finale } from '../src/days.js';
import { FreeRoam } from '../src/campus.js';
import { CLASSES } from '../src/minigames.js';
import { ROOMS, SPAWN, SPOTS } from '../src/layout.js';
import { GRIP, FOCUS } from '../src/grip.js';

let failed = 0;
const ok = (c, m) => { if (!c) failed++; console.log(`${c ? 'ok  ' : 'FAIL'} ${m}`); };
const rng = s => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const { x: X, z: Z, far: FAR } = SPOTS.test, DT = 1 / 30, press = (...k) => ({ keys: {}, pressed: new Set(k) }), idle = press(), CROUCH = { KeyC: true };
const make = seed => { const log = [], s = new Sim({ spawn: SPAWN.full, rand: rng(seed), on: (n, d) => log.push([n, d]) }); s.log = log; s.known = { 1: true, 2: true, 3: true }; s.reinforce = false; s.player.warp(X, Z, 0, Math.PI); return s; };
const teacher = (s, dz, yaw, o = {}) => s.add({ type: 'average', name: 'T', staff: true, mode: 'stand', x: X, z: Z + dz, f: 0, yaw, ...o }); // yaw PI looks away from you, 0 looks at you
const has = (s, n) => s.log.some(e => e[0] === n);

const only = process.argv[2], part = n => !only || only === n; // sneak, free or rest: leave it out for all three
if (part('sneak')) {
// ---- Silent knockout ----
const sneak = (seed, dz, yaw, keys = CROUCH, extra = () => {}, o) => { const s = make(seed), t = teacher(s, dz, yaw, o); extra(s); for (let i = 0; i < 6; i++) s.step(DT, { keys, pressed: new Set() }); const offered = s.focus.sleeper === t; s.step(DT, { keys, pressed: new Set(['Click']) }); return [s, t, offered]; };
{ const [s, t, offered] = sneak(1, 1.3, Math.PI); ok(offered && t.asleep && t.fall === 'flat' && has(s, 'sleep'), 'crouched behind a teacher, a left click puts them to sleep');
  for (let i = 0; i < 30 * 20; i++) s.step(DT, idle); ok(!s.chase && !has(s, 'chase') && t.asleep, 'nobody comes, and they are still asleep 20 s later');
  for (let i = 0; i < 30 * 30; i++) s.step(DT, idle); ok(!t.asleep && t.stun <= 0 && !t.fall && !s.chase, 'they wake up in the end, none the wiser'); }
{ const [s, t] = sneak(2, 1.3, 0, CROUCH, s => { s.rules = {}; }); ok(!t.asleep && s.chase, 'from the front it is just a punch, and they chase you'); }
{ const [s, t] = sneak(3, 1.3, Math.PI, {}); ok(!t.asleep && s.chase, 'standing up it is just a punch too'); }
{ const [, t] = sneak(4, 2.6, Math.PI); ok(!t.asleep, 'too far away: nothing happens'); }
for (const type of ['vp', 'buff', 'gorlock']) { const [, t] = sneak(5, 1.3, Math.PI, CROUCH, () => {}, { type }); ok(!t.asleep, `${t.T.name} cannot be put to sleep`); }
{ let w; const [s, t] = sneak(6, 1.3, Math.PI, CROUCH, s => { w = teacher(s, 6, 0); }); for (let i = 0; i < 90 && !s.chase; i++) s.step(DT, { keys: CROUCH, pressed: new Set() }); ok(t.asleep && s.chase && w.mode === 'chase', 'if another teacher watches you do it, they come for you'); }
{ // Can you actually creep up on somebody who is walking their rounds?
  let got = 0; for (let k = 0; k < 6; k++) { const s = make(20 + k), t = teacher(s, 4, Math.PI, { mode: 'roam' }); s.rules = { skip: true }; const n = s.nav.nearest(FAR.x, FAR.z, 0); t.goTo(n.x, n.z, 0);
    for (let i = 0; i < 30 * 40 && !t.asleep && !s.chase; i++) { const p = s.player; p.yaw = Math.atan2(p.pos.x - t.pos.x, p.pos.z - t.pos.z); s.step(DT, { keys: { KeyW: true, KeyC: true }, pressed: new Set(s.focus.sleeper ? ['Click'] : []) }); } if (t.asleep && !s.chase) got++; }
  ok(got >= 3, `creeping up on a teacher on the move works more often than not (${got} of 6)`); }
{ const s = make(7), m = new Monday(s); const before = s.canSneak; m.phoneItem.shown = true; m.toOffice = () => {}; m.go('heist'); ok(!before && s.canSneak, 'Monday: only once the heist starts'); }

}
if (part('free')) {
// ---- Breaking free ----
const held = (seed, every, level = 1, before = 0) => { const s = make(seed), t = teacher(s, 0.8, 0); s.known = { 1: false, 2: false, 3: false }; s.startChase(level, [t], '', true); s.chase.grabs = before; let i = 0; for (; i < 120 && !s.struggle; i++) s.step(DT, idle); const g = s.struggle; for (let k = 0; k < 200 && s.struggle; k++) s.step(DT, every && k % every === 0 ? press('Space') : idle); return [s, g, t]; };
// One school, sixty struggles: building a school each time would take minutes
const lab = make(100), rate = (every, level, before = 0) => {
  let n = 0; for (let k = 0; k < 60; k++) {
    const s = lab; s.people = []; s.log.length = 0; if (s.chase) s.endChase(); s.player.warp(X, Z, 0, Math.PI); s.player.safe = 0; s.focusIn = 99; s.slowFor = 0; s.known = {}; s.cap = 5;
    const t = teacher(s, 0.8, 0); s.startChase(level, [t], '', true); s.chase.grabs = before; for (let i = 0; i < 120 && !s.struggle; i++) s.step(DT, idle);
    for (let i = 0; i < 200 && s.struggle; i++) s.step(DT, i % every === 0 ? press('Space') : idle); if (has(s, 'free')) n++;
  } return n / 60; };
{ const [s, g] = held(1, 0); ok(g && has(s, 'caught') && !has(s, 'free') && g.odds === 0, 'being grabbed starts a struggle; do nothing and you are caught'); }
{ const fast = rate(4, 1), slow = rate(10, 1), late = rate(4, 1, 2), hard = rate(4, 5); ok(fast > 0.7 && fast < 1, `mashing 7 times a second breaks free ${(fast * 100).toFixed(0)}% of the time, never a sure thing`); ok(slow < fast - 0.2, `tapping 3 times a second: ${(slow * 100).toFixed(0)}%`);
  ok(late < fast && hard < fast, `harder the third time in one chase (${(late * 100).toFixed(0)}%) and at five stars (${(hard * 100).toFixed(0)}%)`); }
{ let s, t; for (let k = 0; k < 20 && !(s && has(s, 'free')); k++) [s, , t] = held(200 + k, 4); ok(s.chase && t.fall === 'stumble' && s.player.safe > 1, 'breaking free leaves them stumbling, with the chase still on'); const d0 = t.dist(s.player); for (let i = 0; i < 40; i++) s.step(DT, idle); ok(t.dist(s.player) > d0 && !s.world.physics.hits(s.player.pos.x, s.player.pos.z, s.player.y, 0.3), 'and shoves you clear of them, not into a wall'); }
{ const s = make(9), t = teacher(s, 0.8, 0); s.startChase(1, [t], '', true); s.known = {}; for (let i = 0; i < 60 && !s.struggle; i++) s.step(DT, idle); const { x, z } = s.player.pos; for (let i = 0; i < 20; i++) s.step(DT, { keys: { KeyS: true, ShiftLeft: true }, pressed: new Set(['Digit4', 'KeyE']) }); ok(s.struggle && Math.hypot(s.player.pos.x - x, s.player.pos.z - z) < 0.05, 'you cannot just walk out of it'); }

}
if (part('rest')) {
// ---- Slow motion ----
{ const s = make(11), t = teacher(s, 9, 0); s.startChase(1, [t], '', true); let at = null, real = 0, dist = 0; for (let i = 0; i < 300 && !s.struggle; i++) { s.step(DT, idle); if (s.focusFor > 0) { at ??= t.dist(s.player); real += DT; } } dist = at;
  ok(dist > 2 && dist <= FOCUS.reach && real > FOCUS.time - 0.2 && real < FOCUS.time + 0.2, `time slows when a chaser is ${dist?.toFixed(1)} m away, for ${real.toFixed(1)} s`); }
{ const s = make(12), t = teacher(s, 9, 0); s.startChase(1, [t], '', true); for (let i = 0; i < 300 && !(s.focusFor > 0); i++) s.step(DT, idle); const pace = s.pace, d = t.dist(s.player); s.step(DT, idle); const crept = d - t.dist(s.player); s.step(DT, press('Digit1')); ok(pace < 0.4 && crept < 0.08 && t.fall === 'stumble' && s.focusFor === 0, 'long enough to juke, and time speeds up again once you do'); }
{ const s = make(13), t = teacher(s, 3, 0); s.cool = { 1: 9, 2: 9, 3: 9 }; s.startChase(1, [t], '', true); s.step(DT, idle); s.step(DT, idle); ok(!has(s, 'focus'), 'not when every move is still recharging'); }
{ const s = make(14); teacher(s, 3, 0); for (let i = 0; i < 10; i++) s.step(DT, idle); ok(!has(s, 'focus'), 'not outside a chase'); }

// ---- No money, and the right three languages ----
{ const src = new URL('../src/', import.meta.url), all = readdirSync(src, { recursive: true }).filter(f => f.endsWith('.js')).map(f => [f, readFileSync(new URL(f, src), 'utf8')]).concat([['index.html', readFileSync(new URL('../index.html', import.meta.url), 'utf8')]]);
  const hits = all.flatMap(([f, t]) => t.split('\n').filter(l => /\bmoney\b|\bprice\b|\bbribe|\bpaid\b|\$\$\{/.test(l) && !/found the money|price tags/.test(l)).map(l => `${f}: ${l.trim().slice(0, 80)}`)); ok(!hits.length, `no money left in the game ${hits.join(' | ')}`); }
{ const s = make(15), m = new SchoolDay(s, { day: 3, schedule: { 1: 'Spanish', 2: 'Art', 3: 'Science' } }); ok(m.schedule[1] === 'English', 'an older save with Spanish on it now has English');
  m.step = 'key'; m.shop(); const first = s.dialog.lines[0].choices[0]; s.advance(0); while (s.dialog && !s.dialog.lines[s.dialog.i].choices) s.advance(); ok(/key/.test(first) && m.step === 'search', 'Wednesday: Nick simply hands over the key'); s.dialog = null;
  m.shop(); s.advance(0); ok(m.favours === 0 && s.bag.disguise === 1, 'and lends you one thing'); while (s.dialog) s.advance(); m.shop(); ok(!s.dialog.lines[0].choices, 'but only one a day'); }
{ const s = make(16), m = new Finale(s, { day: 5 }); ok(m.favours === 3, 'three on Friday'); }
{ const langs = Object.keys(CLASSES).slice(0, 3); ok(langs.join() === 'English,French,German' && langs.every(l => ROOMS.find(r => r.id === CLASSES[l].room).name.startsWith(l)) && !ROOMS.some(r => /Spanish|Japanese/.test(r.name)), 'the languages are English, French and German, each in its own room'); }
{ const s = make(17), m = new FreeRoam(s, 0, SPAWN.full); ok(m.cast && s.people.length > 5, 'free roam still starts'); }
}

console.log(failed ? `\n${failed} check(s) failed` : '\nAll checks passed');
process.exit(failed ? 1 : 0);
