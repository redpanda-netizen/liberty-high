// Janitors on mop carts and Gorlocks in wheelchairs rolling round the halls. Run: npm test
import { readFileSync } from 'node:fs';
import { Sim, addRollers } from '../src/sim.js';
import { Monday } from '../src/story.js';
import { SchoolDay, Finale } from '../src/days.js';
import { FreeRoam } from '../src/campus.js';
import { SPAWN, SPOTS } from '../src/layout.js';

let failed = 0;
const ok = (c, m) => { if (!c) failed++; console.log(`${c ? 'ok  ' : 'FAIL'} ${m}`); };
const rng = s => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const DT = 1 / 30, { x: X, z: Z } = SPOTS.test, press = (...k) => ({ keys: {}, pressed: new Set(k) }), idle = press();
const make = seed => { const log = [], s = new Sim({ spawn: SPAWN.full, rand: rng(seed), on: (n, d) => log.push([n, d]) }); s.log = log; s.known = { 1: true, 2: true, 3: true }; s.reinforce = false; s.player.warp(X, Z, 0, Math.PI); return s; };
const wheels = q => q.ride === (q.type === 'gorlock' ? 'chair' : 'cart');
const roller = (s, type, dz) => { addRollers(s); const q = s.people.find(p => p.type === type); s.people = [q]; q.warp(X, Z + dz, 0); q.yaw = 0; q.wait = 99; q.donut = 0; return q; };

{ const s = make(1); addRollers(s); const far = new Map(s.staff.map(q => [q, 0])); let off = 0, wall = 0, spins = 0;
  for (let i = 0; i < 30 * 90; i++) { const was = s.staff.map(q => [q, q.pos.x, q.pos.z, q.yaw, q.moving]); s.step(DT, idle);
    for (const [q, x, z, yaw] of was) { far.set(q, far.get(q) + Math.hypot(q.pos.x - x, q.pos.z - z)); if (!wheels(q)) off++; if (s.world.physics.hits(q.pos.x, q.pos.z, q.y, 0.2, 1)) wall++; if (!q.moving && Math.abs(q.yaw - yaw) > 0.1) spins++; } }
  ok(s.staff.length === 4 && [0, 1].every(f => ['janitor', 'gorlock'].every(t => s.staff.some(q => q.type === t && q.floor === f))), 'a Janitor and a Gorlock on each floor');
  ok([...far.values()].every(d => d > 120), `all of them keep rolling: ${[...far.values()].map(d => d.toFixed(0)).join(', ')} m in 90 s`); ok(!off && !wall && spins > 30, `always on wheels, never in a wall, and they do doughnuts (${off}, ${wall}, ${spins})`); }
for (const [name, day] of [['Monday', s => new Monday(s)], ['Tuesday', s => new SchoolDay(s, { day: 2 })], ['Friday', s => new Finale(s, { day: 5 })], ['free roam', s => new FreeRoam(s, 0, SPAWN.full)]]) { const s = make(2); day(s); ok(s.people.filter(q => q.rolls).length === 4, `${name}: four of them about`); }
{ const s = make(3); new Monday(s); ok(s.people.filter(q => q.rolls).every(q => q.excused === Infinity), 'Monday: only there for the view'); }
const watched = (type, level) => { const s = make(4), q = roller(s, type, 4); for (let i = 0; i < 240 && !s.chase; i++) { s.offence = { level, why: 'x', left: 9 }; s.step(DT, idle); } return !!s.chase; };
ok(!watched('janitor', 1) && watched('janitor', 2), 'the Janitor ignores small stuff and chases you for food fights'); ok(!watched('gorlock', 3), 'Gorlock is not bothered below level 4');
{ const s = make(5), q = roller(s, 'gorlock', 1.6), z = q.pos.z; s.step(DT, press('Digit2')); const flew = q.fall === 'fly'; let top = 0; for (let i = 0; i < 200 && q.fly; i++) { s.step(DT, idle); top = Math.max(top, q.lift); }
  ok(flew && top > 1 && q.pos.z > z + 2, `hit-stick: Gorlock flies out of the wheelchair, ${(q.pos.z - z).toFixed(1)} m ahead of you`);
  if (s.chase) s.join(q); else s.startChase(4, [q], '', true); s.player.safe = 99; for (let i = 0; i < 400 && !s.log.some(e => e[0] === 'stands'); i++) s.step(DT, idle); ok(s.log.some(e => e[0] === 'stands'), 'and gets up on foot if the chase is on');
  if (s.chase) s.endChase(); q.stun = 0; q.fall = null; s.step(DT, idle); s.step(DT, idle); ok(wheels(q), 'back in the wheelchair once it is over'); }
{ const s = make(6), q = roller(s, 'janitor', 1.6); s.step(DT, press('Digit2')); ok(q.fall === 'fly' && !q.ride, 'the Janitor flies off the mop cart'); }
{ const src = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8').split('\n').filter(l => /comic\(/.test(l) && !/function comic/.test(l)); ok(src.length === 3 && src.every(l => /if \(!(q|who)\.staff\) comic/.test(l) || /^\s*smack:/.test(l)), 'comic words only ever appear for students'); }

console.log(failed ? `\n${failed} check(s) failed` : '\nAll checks passed');
process.exit(failed ? 1 : 0);
