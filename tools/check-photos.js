// The camera: framing, zoom, stars, every moment in the album, the flash, and what Mr. Yoder gives you. Run: npm test
import { readFileSync } from 'node:fs';
import { Sim, addRollers } from '../src/sim.js';
import { FreeRoam } from '../src/campus.js';
import { Monday } from '../src/story.js';
import { SPAWN, SPOTS, MAP } from '../src/layout.js';
import { MOMENTS, REWARDS, finder, found, maxZoom } from '../src/photo.js';

let failed = 0;
const ok = (c, m) => { if (!c) failed++; console.log(`${c ? 'ok  ' : 'FAIL'} ${m}`); };
const rng = s => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const { x: X, z: Z } = SPOTS.test, DT = 1 / 30, press = (...k) => ({ keys: {}, pressed: new Set(k) }), idle = press();
const make = (seed = 1, o = {}) => { const log = [], s = new Sim({ spawn: SPAWN.full, rand: rng(seed), on: (n, d) => log.push([n, d]), ...o }); s.log = log; s.known = { 1: true, 2: true, 3: true }; s.reinforce = false; s.player.warp(X, Z, 0, Math.PI); return s; };
const has = (s, n) => s.log.some(e => e[0] === n), run = (s, secs) => { for (let i = 0; i < secs * 30; i++) s.step(DT, idle); };
const who = (s, dz, o = {}) => s.add({ type: 'average', name: 'T', staff: true, mode: 'stand', x: X, z: Z + dz, f: 0, yaw: Math.PI, ...o });
const pose = { fly: q => { q.knock('fly', 9); q.lift = 0.5; q.fly = { from: { ...q.pos }, to: { ...q.pos, bow: [0, 0], end: 0 }, t: 0, time: 9, land() {} }; }, trip: q => q.knock('trip', 9), flat: q => q.knock('flat', 9), slam: q => q.knock('slam', 9), stumble: q => q.knock('stumble', 9), chase: q => { q.mode = 'chase'; } };
const up = s => { s.step(DT, press('KeyF')); run(s, 0.3); };

{ const s = make(); up(s); const a = s.phone.camera; s.step(DT, press('KeyP')); const b = s.phone.open && !s.phone.camera; s.step(DT, press('Click')); ok(a && b && s.phone.camera && !s.phone.open, 'F raises the camera, P swaps to messages, a click there brings the camera back'); s.step(DT, press('KeyF')); ok(!s.phone.camera, 'and F puts it away'); }
{ const s = make(); up(s); for (let i = 0; i < 9; i++) s.step(DT, press('Equal')); const far = s.phone.zoom; for (let i = 0; i < 9; i++) s.step(DT, press('Minus')); ok(far === 3 && s.phone.zoom === 1, 'it zooms to 3x and back'); s.gear.add('zoom'); ok(maxZoom(s) === 6, 'or 6x with the long lens'); }
{ const s = make(), t = who(s, 3); t.knock('trip', 99); up(s); s.player.pitch = -0.4; const near = finder(s); s.player.yaw += 0.62; const edge = finder(s); s.player.yaw += 1.5; const none = finder(s); ok(near.id === 'trip' && near.stars >= 4 && edge.stars < near.stars && !none, `centred is better than off to one side (${near.stars} and ${edge.stars} stars), and nobody in view is nobody`);
  s.player.yaw = Math.PI; t.warp(X, Z + 13, 0); s.player.pitch = -0.1; const small = finder(s); s.phone.zoom = 3; const big = finder(s); ok(small.tip.startsWith('Too far') && big.stars > small.stars, `zooming in helps from 13 m (${small.stars} to ${big.stars} stars)`); }
{ const s = make(), t = who(s, 3); up(s); const calm = finder(s); t.yaw = 0; t.home = 0; ok(calm.id === null && calm.stars <= 2, 'somebody just standing there is never a good photo'); s.step(DT, press('Click')); ok(s.photos.length === 1 && !found(s), 'and does not go in the album'); }
{ const s = make(), side = MAP === 'square' ? -6 : 9, t = who(s, 3, { x: X + side }); t.knock('trip', 99); s.player.yaw = Math.atan2(-side, -3); up(s); ok(!finder(s), 'the camera cannot see through walls'); }

{ const s = make(), t = who(s, 3); pose.fly(t); up(s); s.player.pitch = 0; const all = finder(s); s.player.pitch = -0.55; const cut = finder(s); ok(all.stars > cut.stars && /cut off|Centre/.test(cut.tip), `cutting their head off costs stars (${all.stars} to ${cut.stars})`); }

// Every moment can really happen, and is recognised as itself
const SET = { vpFly: ['vp', 'fly'], vpDown: ['vp', 'flat'], vpDizzy: ['vp', 'stumble'], gorFly: ['gorlock', 'fly'], gorDown: ['gorlock', 'flat'], takeoff: ['average', 'fly'], slam: ['average', 'slam'], trip: ['average', 'trip'], flat: ['karen', 'flat'], dance: ['average', 'stumble'], buff: ['buff', 'chase'], officer: ['officer', 'chase'], vpRun: ['vp', 'chase'], yell: ['average', 'chase'],
  asleep: q => { q.knock('flat', 9); q.asleep = true; }, gorStands: q => { q.type = 'gorlock'; q.mode = 'chase'; q.ride = null; }, gorWheelie: q => { q.type = 'gorlock'; q.rolls = q.showing = true; q.ride = 'chair'; q.mode = 'roam'; q.moving = 2; }, janTwo: q => { q.type = 'janitor'; q.rolls = q.showing = true; q.ride = 'cart'; q.mode = 'roam'; q.moving = 2; }, doughnut: q => { q.type = 'janitor'; q.rolls = true; q.ride = 'cart'; q.mode = 'roam'; q.wait = 2; },
  gloat: q => { q.staff = false; q.student = true; q.gloat = 3; }, kidDown: q => { q.staff = false; q.student = true; q.knock('flat', 9); }, scuffle: q => { q.staff = false; q.student = true; q.mode = 'fight'; }, crowd: q => { q.staff = false; q.student = true; q.mode = 'watch'; }, foodfight: (q, s) => { q.staff = false; q.student = true; s.foodfight = 9; } };
{ const wrong = [], dull = []; const s = make(2); s.phone.camera = true; s.player.eye = 1.6;
  for (const m of MOMENTS) { s.people = []; s.foodfight = 0; s.player.pitch = -0.2; const d = SET[m.id], q = who(s, 3, Array.isArray(d) ? { type: d[0] } : {}); if (Array.isArray(d)) { q.ride = null; pose[d[1]](q); } else d(q, s); const f = finder(s); if (f?.id !== m.id) wrong.push(`${m.id} gave ${f?.id}`); else if (f.stars < 3 && m.worth >= 1.5) dull.push(`${m.id} ${f.stars}`); }
  ok(!wrong.length, `all ${MOMENTS.length} moments are recognised ${wrong.join(', ')}`); ok(!dull.length, `and well framed, each is worth at least 3 stars ${dull.join(', ')}`); }
{ const s = make(3); addRollers(s); const saw = new Set(); for (let i = 0; i < 30 * 60; i++) { s.step(DT, idle); for (const q of s.staff) { if (q.stunt) saw.add(q.type); if (q.spinning) saw.add('spin'); } } ok(saw.size === 3, `the rolling staff do show off within a minute: ${[...saw].join(', ')}`); }

{ const s = make(4), t = who(s, 3); t.knock('trip', 99); up(s); s.player.yaw += 0.45; s.step(DT, press('Click')); const a = s.log.filter(e => e[0] === 'photo').at(-1)[1]; run(s, 1); s.player.yaw = Math.PI; s.player.pitch = -0.4; s.step(DT, press('Click')); const b = s.log.filter(e => e[0] === 'photo').at(-1)[1]; run(s, 1); s.player.yaw += 0.45; s.step(DT, press('Click')); const c = s.log.filter(e => e[0] === 'photo').at(-1)[1];
  ok(a.fresh && a.best && !b.fresh && b.best && !c.best && s.album.trip === b.stars, 'the album keeps the best picture of each moment'); }
{ const s = make(5), t = who(s, 4, { yaw: 0 }); s.gear.add('flash'); s.cap = 5; s.startChase(1, [t], '', true); s.step(DT, press('KeyF')); s.clickIn = 0; s.step(DT, press('Click')); const hit = t.fall === 'stumble', left = s.flashIn; t.stun = 0; t.fall = null; s.clickIn = 0; s.step(DT, press('Click')); ok(hit && left > 10 && !t.fall, 'the flash dazzles whoever is chasing you, then has to charge'); }
{ const s = make(6), t = who(s, 4, { yaw: 0 }); s.startChase(1, [t], '', true); s.step(DT, press('KeyF')); s.clickIn = 0; s.step(DT, press('Click')); ok(!t.fall && s.photos[0]?.id === 'yell', 'no flash until you have earned it, but the photo counts'); }
{ const s = make(7), t = who(s, 5, { yaw: 0 }); s.rules = { phone: true }; up(s); run(s, 5); ok(s.chase, 'holding up the camera in front of a teacher counts as having your phone out'); }

{ const s = make(8), m = new FreeRoam(s, 0, SPAWN.full), got = []; const visit = () => { m.showPhotos(m.yoder); while (s.dialog) s.advance(); };
  visit(); const none = s.gear.size; for (const q of MOMENTS) { s.album[q.id] = 3; const n = s.gear.size; visit(); if (s.gear.size > n) got.push(found(s)); } visit();
  ok(!none && got.join() === REWARDS.map(r => r.at).join() && s.player.fitness === 5, `Mr. Yoder gives something at ${got.join(', ')} moments, once each`); }
{ const s = make(9), m = new Monday(s); m.vp = { mode: 'stand' }; m.toOffice = () => {}; m.takePhone(); while (s.dialog) s.advance(); s.step(DT, press('KeyF')); ok(!s.phone.camera, 'no camera while Dr. Cat has your phone'); }
{ const src = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8'); ok(/pic\.best\) keepPhoto/.test(src) && !/photo.*\$\d/.test(src), 'photos are kept, and earn no money'); }

console.log(failed ? `\n${failed} check(s) failed` : '\nAll checks passed');
process.exit(failed ? 1 : 0);
