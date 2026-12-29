// Tougher staff, items, classes, and a bot that plays Tuesday to Friday. Run: npm test
// Parts: node tools/check-week.js units (or its parts: staff, crowds, clock, items) | node tools/check-week.js day <2-5> <runs> <first seed>
import { Sim, LEVELS, addStudents } from '../src/sim.js';
import { SchoolDay, Finale, PERIODS } from '../src/days.js';
import { FreeRoam, PLACES, classSpot } from '../src/campus.js';
import { CLASSES, Coffee } from '../src/minigames.js';
import { SPAWN, SPOTS, roomAt } from '../src/layout.js';

const [part = 'units', dayArg = 2, runsArg = 2, seedArg = 1] = process.argv.slice(2);
let failed = 0;
const ok = (c, m) => { if (!c) failed++; console.log(`${c ? 'ok  ' : 'FAIL'} ${m}`); };
const rng = s => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const { x: X, z: Z, away: AWAY, lunch: LUNCH, pace: PACE, out: OUT, far: FAR } = SPOTS.test; // X, Z: a clear stretch of hall running to +z
const DT = 1 / 30, idle = { keys: {}, pressed: new Set() }, press = (...k) => ({ keys: {}, pressed: new Set(k) });
const make = (seed, o = {}) => { const log = []; const s = new Sim({ spawn: SPAWN.full, rand: rng(seed), on: (n, d) => log.push([n, d]), ...o }); s.log = log; return s; };
const has = (s, n, f = () => true) => s.log.some(e => e[0] === n && f(e[1]));
const run = (s, secs, stop = () => false, input = idle) => { let i = 0; for (; i < secs * 30 && !stop(); i++) s.step(DT, input); return i * DT; };
const foe = (s, type, dz = 5, o = {}) => s.add({ type, staff: true, mode: 'roam', name: type, x: X, z: Z + dz, f: 0, yaw: 0, ...o });
const ring = (seed, o) => { const s = make(seed, o); s.known = { 1: true, 2: true, 3: true }; s.reinforce = false; s.player.warp(X, Z, 0, Math.PI); return s; };

function staff() {
  { const s = ring(1), t = foe(s, 'janitor', 1.6); s.startChase(2, [t], '', true); run(s, 3, () => s.health < 100); ok(s.health < 100 && s.player.slow > 0, 'Janitor: the mop hurts and slows you'); s.chase.level = 4; run(s, 0.2); ok(t.ride === 'cart', 'Janitor: rides the mop cart from level 4'); }
  { const s = ring(2), t = foe(s, 'buff', 1.5); s.startChase(3, [t], '', true); s.step(DT, press('Digit2')); ok(t.stun <= 0 && t.hp === 120, 'Super Buff: shrugs off the hit-stick'); const z = s.player.pos.z; run(s, 4, () => s.health < 100); ok(s.health <= 80, `Super Buff: a punch takes ${Math.round(100 - s.health)} health`); run(s, 0.3); }
  { let fooled = 0; for (let i = 0; i < 40; i++) { const s = ring(100 + i), t = foe(s, 'gorlock', 3); s.startChase(4, [t], '', true); s.step(DT, press('Digit1')); if (t.fall === 'stumble') fooled++; } ok(fooled > 4 && fooled < 24, `Gorlock: jukes work ${fooled} times in 40`); }
  { const s = ring(3), t = foe(s, 'gorlock', 12); s.startChase(4, [t], '', true); ok(t.ride === 'chair', 'Gorlock: arrives by wheelchair'); let top = 0, up = false; run(s, 10, () => { if (has(s, 'stands')) up = true; top = Math.max(top, s.player.y); return s.health < 100 && !s.player.air; }); ok(up, 'Gorlock: gets up and charges'); ok(top > 0.6, `Gorlock: launches you ${top.toFixed(1)} m into the air`); ok(!s.world.physics.hits(s.player.pos.x, s.player.pos.z, 0, 0.3), '  and you land somewhere sensible'); }
  { const s = ring(4), t = foe(s, 'officer', 7); s.startChase(5, [t], '', true); let zap = false, spray = false; run(s, 12, () => { zap ||= s.player.stunned > 0; if (zap && t.dist(s.player) < 2.8) s.player.safe = 0; spray ||= s.player.blind > 0; return zap; }); ok(zap, 'Resource Officer: tases you from range');
    const u = ring(5), o = foe(u, 'officer', 2.4); u.startChase(5, [o], '', true); run(u, 3, () => u.player.blind > 0 || !u.chase); ok(u.player.blind > 0, 'Resource Officer: pepper spray up close');
    const w = ring(6), v = foe(w, 'officer', 1.4); w.startChase(5, [v], '', true); v.hp = 8; v.attackIn = 9; w.step(DT, press('Click')); ok(w.bag.taser === 3 && w.bag.spray === 3 && v.fall === 'flat', 'Resource Officer: beaten, drops the taser and spray');
    const x = foe(w, 'buff', 5); w.join(x); x.attackIn = 9; w.step(DT, press('Digit7')); ok(x.fall === 'trip' && w.bag.taser === 2, 'your taser drops even Super Buff'); }
}
// Never late, and no evidence without getting away with it
function clock() {
  const day = (d, seed = 31) => { const s = make(seed), m = new SchoolDay(s, { day: d, fitness: 0, schedule: { 1: 'English', 2: 'Art', 3: 'Science' } }); return [s, m]; };
  const sit = (s, m, n) => { const who = s.people.find(q => q.name === CLASSES[m.schedule[n]].who); m.talkTeacher(m.schedule[n], who); while (s.dialog) s.advance(); s.game.points = 1; s.game.over = true; s.step(DT, idle); }; // one right, so the teacher stays calm
  { const [s, m] = day(2); s.people = s.people.filter(q => !q.staff); s.minutes = 509.9; run(s, 1); const t = s.minutes; run(s, 180); ok(m.period.block === 1 && Math.abs(t - 510) < 0.1 && Math.abs(s.minutes - 510) < 0.1 && !s.rules.skip && !s.rules.phone, 'the clock waits at the bell, and standing in the hall or using your phone breaks no rule');
    sit(s, m, 1); const a = s.minutes; run(s, 10); ok(m.done[1] && a >= 570 && s.minutes > a + 3, 'it starts again after class');
    s.minutes = 625; m.marched(); s.step(DT, idle); ok(m.period.block === 2 && s.minutes < 630.1 && !m.done[2] && m.lesson === 2, 'a lecture cannot make you miss a class'); }
  for (const d of [2, 3, 4]) { const [s, m] = day(d); const away = s.staff; s.people = s.people.filter(q => !q.staff);
    m.unlock(d === 3 ? 'records' : 'janitor'); m.go('search'); m.grab(); s.caught(); const none = m.step === 'search' && s.minutes === 480 && Math.hypot(s.player.pos.x - SPAWN.full.x, s.player.pos.z - SPAWN.full.z) < 0.1;
    s.minutes = 510; s.step(DT, idle); sit(s, m, 1); s.bag.disguise = 1; m.checkpoint('English'); s.bag.disguise = 0; s.minutes = 600; m.grab(); const ran = m.step === 'flee'; s.caught(); const r = classSpot(CLASSES.English.room).front; s.step(DT, idle);
    ok(none && ran && m.step === 'search' && m.item.shown && s.bag.disguise === 1 && Math.abs(s.minutes - 570) < 0.1 && Math.hypot(s.player.pos.x - r.x, s.player.pos.z - r.z) < 0.5 && !s.staff.some(q => q.extra) && has(s, 'busted'), `day ${d}: caught with the evidence, back to the end of the last class without it`);
    s.minutes = 900; s.step(DT, idle); ok(!!m.door('entrance').locked && !m.door('entrance').exit, '  and the front doors stay shut'); m.grab(); s.endChase(); m.escaped(); m.done = { 1: true, 2: true, 3: true }; s.step(DT, idle); ok(m.step === 'done' && m.door('entrance').exit, '  until you get away with it'); }
  { const [s, m] = day(2, 33); s.people = s.people.filter(q => !q.staff); m.go('search'); m.grab(); s.endChase(); s.step(DT, idle); ok(m.step === 'done', 'a hall pass that ends the chase counts as getting away'); }
}
function crowds() {
  { const s = make(7); s.known = { 1: true, 2: true, 3: true }; s.player.warp(X, Z, 0, 0); const t = foe(s, 'average', 10); s.startChase(5, [t], ''); s.caught = () => {}; s.health = 1e6; s.maxHealth = 1e6; let peak = 0; run(s, 120, () => { peak = Math.max(peak, s.staff.filter(q => q.mode === 'chase').length); s.health = 1e6; return s.chase.t > 40; }); // 40 s of chase, however long the grabs and slow motion stretch it
    const types = new Set(s.staff.map(q => q.type)); ok(['officer', 'gorlock', 'buff', 'janitor'].every(q => types.has(q)) && peak <= LEVELS[5].max + 1, `level 5 brings everyone: ${[...types].join(', ')} (${peak} at once)`); ok(has(s, 'burst'), 'Gorlock bursts through a door');
    s.endChase(); s.player.warp(AWAY.x, AWAY.z, 0, 0); run(s, 60, () => !s.people.some(q => q.extra)); ok(!s.people.some(q => q.extra), 'reinforcements leave when it is over'); }
  { const s = ring(21); let all = true; for (const t of ['average', 'gorlock', 'officer']) for (const y of [0.6, 1, 1.4, 4.9, 5.3]) { s.player.warp(X, Z, y > 3 ? 1 : 0, 0); s.player.y = y; s.player.air = true; const q = s.chase ? s.spawn(t) : (s.startChase(5, [], '', true), s.spawn(t)); all &&= q.floor === (y > 3 ? 1 : 0) && q.path !== undefined; }
    ok(all, 'reinforcements can arrive while you are in mid-air'); s.player.y = 1; ok(s.nav.path(X, Z, 1, X, Z + 8, 0).length > 0 && s.nav.path(X, Z + 8, 0, X, Z, 1.2).length > 0, 'staff can track you in mid-air'); }
  { const s = ring(22); s.health = 1e4; for (const t of ['gorlock', 'buff', 'officer', 'average', 'karen', 'janitor']) s.startChase ? (s.chase ? s.join(foe(s, t, 4 + s.staff.length)) : s.startChase(5, [foe(s, t, 4)], '', true)) : 0; let near = 9, stuck = 0; for (let i = 0; i < 300; i++) { s.player.safe = 5; s.step(DT, idle); if (i > 90) for (const q of s.staff) if (q.mode === 'chase' && q.stun <= 0) { near = Math.min(near, q.dist(s.player)); if (s.world.physics.hits(q.pos.x, q.pos.z, q.y, 0.3, 1.6, true)) stuck++; } }
    ok(near > 0.5 && !stuck, `a crowd of six never stands inside you (closest ${near.toFixed(2)} m) or in a wall`); }
}

function items() {
  { const s = ring(8); s.bag.carrot = 1; const t = foe(s, 'average', 6, { mode: 'stand' }); s.player.pitch = 0; s.step(DT, press('Click')); run(s, 1.2, () => has(s, 'carroted')); ok(has(s, 'carroted') && s.chase?.level === 2 && s.bag.carrot === 0, 'a carrot to the face starts a level 2 chase'); }
  { const s = make(9); s.player.warp(LUNCH.x, LUNCH.z, 0, -Math.PI / 2); s.bag.carrot = 5; const k = s.add({ name: 'kid', student: true, mode: 'stand', x: LUNCH.x + 3, z: LUNCH.z, f: 0 }); s.add({ name: 'kid2', student: true, mode: 'stand', x: LUNCH.x + 2, z: LUNCH.z - 3.4, f: 0 }); s.step(DT, press('Click')); run(s, 1, () => s.foodfight > 0); const n = s.log.filter(e => e[0] === 'throw').length; run(s, 12); ok(s.foodfight > 0 && s.log.filter(e => e[0] === 'throw').length > n + 3, 'hitting a student starts a food fight, and they throw back'); }
  { const s = ring(10); s.bag.pass = 1; const t = foe(s, 'average', 3); s.startChase(1, [t], '', true); s.step(DT, press('Digit5')); ok(!s.chase && t.excused > 0, 'a forged hall pass ends a one-teacher chase'); }
  { const time = d => { const s = ring(11); s.rules.skip = true; s.bag.disguise = 1; if (d) s.step(DT, press('Digit6')); foe(s, 'average', 5, { mode: 'stand' }); return run(s, 30, () => s.chase); }; const a = time(false), b = time(true); ok(b > a * 2.5, `a disguise slows the notice bar from ${a.toFixed(1)} s to ${b.toFixed(1)} s`);
    const s = ring(12); s.bag.disguise = 1; s.step(DT, press('Digit6')); run(s, 1, () => !s.disguised, { keys: { KeyW: true, ShiftLeft: true }, pressed: new Set() }); ok(!s.disguised && s.bag.disguise === 1, 'running makes the disguise slip off, but you keep it'); run(s, 0.5); s.step(DT, press('Digit6')); ok(s.disguised, '  and can put it back on'); s.offend(3, 'Fighting'); ok(!s.disguised && s.bag.disguise === 0, '  fighting in it still ruins it'); }
  { const s = make(13), m = new FreeRoam(s, 0, SPAWN.full); const t = s.staff[0]; s.player.warp(X, Z, 0, Math.PI); t.warp(X, Z + 4, 0); t.knock('trip', 9); s.step(DT, press('KeyF')); run(s, 0.4); s.player.pitch = -0.25; s.step(DT, press('Click')); ok(/grout/.test(s.photos[0]?.caption), `candid photo: "${s.photos[0]?.caption}"`);
    m.showPhotos(m.yoder); while (s.dialog) s.advance(); ok(!s.photos.length, 'Mr. Yoder takes it for his collection');
    ok(m.contacts.join() === 'Arjun,Nick' && !m.notes.length && !m.bet && !s.spots.some(q => q.q) && !m.goods().some(g => /divider/.test(g.name)), 'side quests are switched off: no Zoe, Beto, contests or dividers'); }
  { // Paxton: a shift counts whenever you work it, she always says something after it, and she does not start over as if nothing happened
    const day = () => { const s = make(31), m = new SchoolDay(s, { day: 2, hero: 'girl', fitness: 0, schedule: {} }); s.minutes = 600; m.done = { 1: true, 2: true, 3: true }; m.i = 2; m.coffeeOpen = () => true; return [s, m]; };
    const talk = (s, pick = 0) => { let said = ''; while (s.dialog) { const l = s.dialog.lines[s.dialog.i]; said += l.text + ' '; s.advance(l.choices ? pick : undefined); } return said; };
    const shift = (s, m, good = true) => { m.talkPaxton(); talk(s); for (let t = 0; s.game && t < 200; t += DT) { const k = good && s.game.good(); s.step(DT, k ? press(k) : idle); } return talk(s); };
    const shut = m => !!m.door('janitor').locked;
    { const [s, m] = day(); m.go('shift'); const after = shift(s, m); ok(!shut(m) && m.step === 'search' && /closet/.test(after), 'Paxton hands over the key after a shift'); m.talkPaxton(); const again = talk(s, 1); ok(!/^Want a shift/.test(again) && m.step === 'search', `and knows you already worked: "${again.trim()}"`); }
    { const [s, m] = day(); const after = shift(s, m); ok(after && shut(m) && m.step === 'meet', 'a shift before meeting Arjun: she thanks you'); m.talkArjun(); talk(s); ok(!/Work a shift/.test(m.goal) && !m.waiting, `and it still counts: "${m.goal}"`); m.talkPaxton(); talk(s); ok(!s.game && !shut(m) && m.step === 'search', 'so she gives you the key without a second one'); }
    { const [s, m] = day(); ok(shift(s, m, false), 'a bad shift gets an answer too'); m.talkArjun(); talk(s); m.talkPaxton(); talk(s); ok(!shut(m), 'and still earns the key'); }
  }
  { // Nothing right in class: the teacher crashes out, and you have to beat them to move on. No chase
    const talk = s => { while (s.dialog) s.advance(s.dialog.lines[s.dialog.i].choices ? 0 : undefined); };
    const sit = (seed, right, name = 'Room 201: History') => { const s = make(seed), m = new SchoolDay(s, { day: 3, hero: 'girl', fitness: 0, schedule: { 1: name, 2: 'Art', 3: 'Science' } }), at = classSpot(CLASSES[name].room), who = s.people.find(q => q.name === CLASSES[name].who);
      s.minutes = PERIODS[1].start; s.step(DT, idle); s.player.warp(at.front.x, at.front.z, at.f, at.yaw + Math.PI); const w = s.staff.find(q => q.type === 'karen'); w.warp(at.front.x + 1.5, at.front.z + 1.5, at.f); w.mode = 'stand'; w.home = Math.atan2(1.5, 1.5);
      who.talk(); talk(s); let got = 0; for (let t = 0; s.game && t < 200; t += DT) { const k = s.game.good(), use = k && got < right; const was = s.game.points; s.step(DT, use ? press(k) : k?.startsWith('Digit') && !use && s.game.options ? press('Digit' + (+k[5] % 4 + 1)) : idle); if (s.game && s.game.points > was) got++; } talk(s); return { s, m, who, at }; };
    const fight = ({ s, who }, hit = true) => { let t = 0; for (; t < 120 && who.duel && who.mode === 'fight'; t += DT) { const p = s.player; p.yaw = Math.atan2(p.pos.x - who.pos.x, p.pos.z - who.pos.z); s.step(DT, { keys: { KeyW: hit && who.dist(p) > 1.6 }, pressed: new Set(hit && Math.round(t / DT) % 13 === 0 ? ['Click'] : []) }); } return t; };
    const calm = s => !s.chase && !s.log.some(e => e[0] === 'chase');
    { const c = sit(41, 1), { m, who } = c; ok(m.done[1] && !m.duel && who.mode !== 'fight', 'one right answer is enough to keep the teacher calm'); }
    for (const name of ['Room 201: History', 'English', 'Science']) { const c = sit(42, 0, name), { s, m, who } = c; const on = who.mode === 'fight' && !m.done[1] && m.goal === `Beat ${who.name}`; run(s, 1); const held = s.minutes === PERIODS[1].start; const t = fight(c); ok(on && held && m.done[1] && !m.duel && s.minutes >= PERIODS[1].end && calm(s), `${name}: nothing right, so ${who.name} fights you. Beaten in ${t.toFixed(0)} s, with a teacher watching and no chase`); run(s, 14); ok(who.mode === 'stand' && Math.hypot(who.pos.x - c.at.x, who.pos.z - c.at.z) < 1 && calm(s), '  and then goes back to the desk'); }
    { const c = sit(43, 0), { s, m, who } = c; s.health = 5; fight(c, false); ok(!m.done[1] && m.duel && s.health > 0 && s.log.some(e => e[0] === 'lost') && calm(s), 'lose and you have not passed'); run(s, 8); who.talk(); talk(s); ok(who.mode === 'fight' && who.hp < who.full, 'ask for a rematch: they start a little tired'); s.health = s.maxHealth; fight(c); ok(m.done[1], '  and winning that one counts'); }
    { const c = sit(44, 0), { s, m, who } = c; s.player.warp(X, Z, 0, 0); run(s, 20); ok(who.mode === 'stand' && m.duel && s.minutes === PERIODS[1].start && m.target && calm(s), 'walk out and they wait for you, and so does the clock'); }
  }
  for (const [name, c] of [...Object.entries(CLASSES), ['Coffee shop', { make: s => new Coffee(s) }]]) {
    const play = good => { const s = make(20); let g = null; s.play(c.make(s, name), q => { g = q; }); let t = 0; for (; t < 200 && !g; t += DT) { const k = good && s.game.good(); s.step(DT, k ? press(k) : idle); } return [g, t]; };
    const [a, t] = play(true), [b] = play(false); ok(a?.score === 1 && b && b.score === 0, `${name}: can be aced in ${t.toFixed(0)} s, and ignored${b?.failed ? ' (thrown out)' : ''}`);
  }
}

// ---- The bot ----
const PUBLIC = ['hall', 'stairs', 'lobby', 'balcony'];
function play(day, seed) {
  const save = { day, hero: 'girl', fitness: day - 1, schedule: { 1: ['English', 'French', 'German'][seed % 3], 2: ['Photography', 'Art', 'Computer Lab'][seed % 3], 3: ['Science', 'Room 201: History', 'Room 204: Math'][seed % 3] } };
  const s = make(seed, { fitness: save.fitness }), m = day === 5 ? new Finale(s, save) : new SchoolDay(s, save), p = s.player, notes = [];
  const safe = s.nav.nodes.filter(n => n.room && !PUBLIC.includes(n.room.kind) && !n.room.staffOnly);
  let path = null, re = 0, i = 0, duck = 0, den = null, spot = null, stepWas = '', shopped = false, stuckAt = 0;
  for (let tick = 0; tick < 30 * 1500; tick++) {
    if (has(s, 'dayDone') || has(s, 'ending')) return { done: true, t: tick * DT, s, m, notes };
    if (m.step !== stepWas) { notes.push(`${m.step} ${(tick * DT).toFixed(0)}s`); stepWas = m.step; path = null; stuckAt = tick; }
    if (tick - stuckAt > 30 * 700) return { t: tick * DT, s, m, notes };
    const keys = {}, pressed = new Set(), foes = s.staff.filter(q => q.mode === 'chase'); let goal = m.target, run = true;
    if (s.struggle) { if (tick % 5 === 0) pressed.add('Space'); s.step(DT, { keys, pressed }); continue; } // six presses a second, like a person
    if (s.game) { const k = s.game.good(); if (k) pressed.add(k); s.step(DT, { keys, pressed }); continue; }
    if (s.dialog) {
      if (tick % 6 === 0) { const c = s.dialog.lines[s.dialog.i].choices; if (!c) pressed.add('Space'); else { let k = c.findIndex(q => /key|Work a shift/.test(q)); if (k < 0 && (day === 4 || day === 5) && !s.bag.disguise) k = c.findIndex(q => /disguise/i.test(q)); if (k < 0) k = c.length - 1; if (k === c.length - 1 || /disguise/i.test(c[k])) shopped = true; pressed.add('Digit' + (k + 1)); } }
      s.step(DT, { keys, pressed }); continue;
    }
    if (day >= 4 && !shopped && m.step === (day === 5 ? 'meet' : 'search') && !s.chase) goal = PLACES.nick;
    const threat = foes.filter(q => q.stun <= 0 && q.dist(p) < 3.4).sort((a, b) => a.dist(p) - b.dist(p))[0];
    if (threat) for (const n of [3, 1, 2]) if (s.cool[n] <= 0 && !(n === 2 && threat.type === 'buff')) { pressed.add('Digit' + n); break; }
    if (s.health < 45 && s.bag.drink) pressed.add('Digit4');
    if (threat && s.bag.taser) { p.yaw = Math.atan2(p.pos.x - threat.pos.x, p.pos.z - threat.pos.z); pressed.add('Digit7'); }
    if (p.hiding) { if (!s.chase || s.chase.exposed) { if (tick % 40 === 0) pressed.add('KeyE'); } s.step(DT, { keys, pressed }); continue; }
    if (s.chase && m.step !== 'run') {
      const far = (h, q) => Math.hypot(h.x - q.pos.x, h.z - q.pos.z) + (h.f !== q.floor ? 30 : 0), worth = h => Math.min(25, ...foes.map(q => far(h, q))) - 0.6 * far(h, p) - (far(h, p) < 9 ? 20 : 0);
      if (!spot || (tick % 30 === 0 && foes.some(q => far(spot, q) < far(spot, p)))) spot = s.world.hides.filter(h => h.type !== 'zone').map(h => [worth(h), h]).sort((a, b) => b[0] - a[0])[0][1];
      goal = { x: spot.x, z: spot.z, f: spot.f }; if (s.focus.use?.kind === 'hide' && !foes.some(q => q.canSee(p))) pressed.add('KeyE');
    } else if (!s.chase && (s.rules.skip || m.step === 'search' || m.step === 'office')) {
      const looking = s.staff.some(q => { const d = q.dist(p); return !q.excused && d < 15 && (p.pos.x - q.pos.x) * -Math.sin(q.yaw) + (p.pos.z - q.pos.z) * -Math.cos(q.yaw) > 0.3 * d && s.world.physics.sight(q.pos.x, q.y + 1.6, q.pos.z, p.pos.x, p.y + 1.4, p.pos.z); });
      const inStaff = goal && roomAt(goal.f, goal.x, goal.z)?.staffOnly && p.floor === 1 && Math.hypot(p.pos.x - goal.x, p.pos.z - goal.z) < 18;
      if (inStaff && s.bag.disguise && !s.disguised) pressed.add('Digit6');
      if (s.disguised) run = false;
      if (looking && !duck && !s.disguised && s.rules.skip && PUBLIC.includes(roomAt(p.floor, p.pos.x, p.pos.z)?.kind)) { let b = 1e9; for (const n of safe) { const d = Math.hypot(n.x - p.pos.x, n.z - p.pos.z) + Math.abs(n.y - p.y) * 10; if (d < b) { b = d; den = n; } } path = null; duck = 1; }
      if (duck) { duck = looking ? 60 : Math.max(0, duck - 1); goal = { x: den.x, z: den.z, f: den.room.f }; }
    }
    if (goal && (re-- <= 0 || !path)) { path = s.nav.path(p.pos.x, p.pos.z, p.y, goal.x, goal.z, goal.f * 4); re = 10; i = 0; }
    while (path?.length && i < path.length - 1 && i < 14 && s.nav.clear(p.pos.x, p.pos.z, p.y, path[i + 1])) i++;
    const w = goal && path?.[i];
    if (w) { p.yaw = Math.atan2(p.pos.x - w.x, p.pos.z - w.z); keys.KeyW = true; keys.ShiftLeft = run; const u = s.focus.use; if (u?.kind === 'door' && !u.door.open && !s.shut(u.door) && !u.door.exit) pressed.add('KeyE'); }
    if (goal && Math.hypot(p.pos.x - goal.x, p.pos.z - goal.z) < 2.2 && p.floor === goal.f && !duck) {
      const it = s.items.find(q => q.shown && Math.hypot(q.x - p.pos.x, q.z - p.pos.z) < 2.8 && q.f === p.floor), sp = s.spots.find(q => q.shown && Math.hypot(q.x - p.pos.x, q.z - p.pos.z) < 2.6 && q.f === p.floor && !q.q);
      const who = s.people.filter(q => q.talk && q.dist(p) < 3).sort((a, b) => a.dist(p) - b.dist(p))[0], face = m.step === 'done' && goal === PLACES.door ? OUT : it || sp || who?.pos || goal;
      p.yaw = Math.atan2(p.pos.x - face.x, p.pos.z - face.z); if (sp) { keys.KeyW = s.focus.use?.kind !== 'spot'; if (!keys.KeyW) pressed.add('KeyE'); }
      if (tick % 8 === 0) { if (s.focus.item) pressed.add('KeyQ'); else if (s.focus.talk && !s.chase) pressed.add('Space'); }
      if (s.focus.use?.door?.exit) pressed.add('KeyE');
    }
    s.step(DT, { keys, pressed });
  }
  return { t: 1500, s, m, notes };
}

if (part === 'staff') staff();
else if (part === 'crowds') crowds();
else if (part === 'clock') clock();
else if (part === 'items') items();
else if (part === 'units') { staff(); crowds(); clock(); items(); }
else {
  const runs = Array.from({ length: +runsArg }, (_, i) => play(+dayArg, i + +seedArg));
  for (const r of runs) console.log(`     day ${dayArg}: ${r.done ? 'finished' : `STUCK at ${r.m.step}`} in ${r.t.toFixed(0)} s, caught ${r.s.log.filter(e => e[0] === 'caught').length}x, broke free ${r.s.log.filter(e => e[0] === 'free').length} of ${r.s.log.filter(e => e[0] === 'grab').length}, ${Math.round(r.s.health)} hp | ${r.notes.join(', ')}`);
  ok(runs.every(r => r.done), `day ${dayArg}: every playthrough finishes`);
}
console.log(failed ? `\n${failed} check(s) failed` : '\nAll checks passed');
process.exit(failed ? 1 : 0);
