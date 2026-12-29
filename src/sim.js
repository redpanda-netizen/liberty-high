// The whole game minus drawing and sound: rules, notice bar, chases, moves, talking, items.
// tools/check-game.js plays this with a bot.
import { fighters, disperse, beaten, stepBrawl, settle, scraps } from './brawl.js';
import { buildWorld, through, along } from './world.js';
import { Nav } from './nav.js';
import { Player } from './player.js';
import { Person, TYPES } from './staff.js';
import { stepCamera, putAway } from './photo.js';
import { ITEMS, click, hitStaff, stepShots, useItem } from './combat.js';
import { roomAt } from './layout.js';
import { sleeper, putToSleep, grab, stepGrip, stepFocus } from './grip.js';

export const MOVES = {
  1: { id: 'juke', name: 'Juke', cooldown: 8, reach: 4 },
  2: { id: 'hit', name: 'Hit-stick', cooldown: 20, reach: 3.4 },
  3: { id: 'spin', name: 'Spin', cooldown: 12, reach: 4 },
};
export const ESCAPE_TIME = 15; // seconds out of sight to end a chase
export const LEVEL_UP = 35;
// How many chase you at each wanted level, seconds between reinforcements, and who they are (toughest first)
export const LEVELS = [null,
  { max: 2, every: 18, types: ['average', 'karen'] },
  { max: 3, every: 14, types: ['janitor', 'average', 'karen'] },
  { max: 4, every: 11, types: ['buff', 'janitor', 'average', 'karen'] },
  { max: 5, every: 9, types: ['gorlock', 'buff', 'janitor', 'karen', 'average'] },
  { max: 6, every: 7, types: ['officer', 'gorlock', 'buff', 'janitor', 'karen', 'average'] },
];
const REACH = 2.1;
const girth = q => q.type === 'gorlock' ? 0.8 : q.type === 'buff' ? 0.5 : 0.4;
const PUBLIC = ['hall', 'stairs', 'lobby', 'balcony'];

export class Sim {
  constructor({ phase = 0, spawn, rand = Math.random, on = () => {}, hero = 'girl', fitness = 0, gear = [], bag = {}, quests = {}, album = {} }) {
    this.rand = rand; this.emit = on; this.hero = hero;
    this.world = buildWorld({ phase });
    this.nav = new Nav(this.world.physics, spawn, rand);
    this.player = new Player(this.world.physics, spawn); this.player.fitness = fitness;
    this.people = []; this.items = [];
    this.rules = { skip: false, staff: false, phone: false };
    this.minutes = 460; this.clockRate = 0.2; // game minutes per second
    this.notice = 0; this.chase = null; this.cap = 5; this.broken = null;
    this.known = { 1: false, 2: false, 3: false }; this.cool = { 1: 0, 2: 0, 3: 0 };
    this.lesson = null; this.slowFor = 0;
    this.struggle = null; this.focusFor = this.focusIn = 0; this.canSneak = true; // see grip.js
    this.dialog = null; this.phone = { has: true, open: false, camera: false, zoom: 1, unread: 0, messages: [] };
    this.album = { ...album }; this.aspect = 16 / 9; this.flashIn = 0; // best photo of each moment, id: stars. See photo.js
    this.maxHealth = 100 + Math.min(10, fitness) * 5; this.health = this.maxHealth; this.hurtFor = 0;
    this.gear = new Set(gear); this.bag = { carrot: 0, drink: 0, pass: 0, disguise: 0, taser: 0, spray: 0, dividers: 0, ...bag };
    this.quests = { ...quests }; this.disguised = false; this.canFight = true; this.reinforce = true; this.spawnIn = 0;
    this.offence = null; this.clickIn = 0; this.shots = []; this.foodfight = 0; this.photos = [];
    this.spots = []; this.decor = []; this.mercy = 0; this.game = null; this.after = null;
    this.focus = {}; this.story = null;
  }
  add(o) { const p = new Person(this, o); this.people.push(p); return p; }
  remove(p) { this.people = this.people.filter(q => q !== p); }
  get staff() { return this.people.filter(p => p.staff); }
  text(from, text) { this.phone.messages.push({ from, text }); this.phone.unread++; if (this.phone.has) this.emit('buzz'); }

  // ---- Talking ----
  say(lines, then, face) { this.dialog = { lines, i: 0, then, face }; putAway(this); this.emit('talk', lines[0]); }
  advance(choice) {
    const d = this.dialog, line = d.lines[d.i];
    if (line.choices) { if (choice === undefined || !line.choices[choice]) return; line.pick?.(line.choices[choice], choice); }
    if (++d.i >= d.lines.length) { this.dialog = null; d.then?.(); } else this.emit('talk', d.lines[d.i]);
  }

  // Doors with a lost key still open from the inside, so nobody gets shut in
  shut(d) { const p = this.player; return d.locked && !(d.keyed && Math.sign(through(d, p.pos.x, p.pos.z)) === d.into) ? d.locked : null; }
  // ---- What is within reach ----
  look() {
    const p = this.player, out = {};
    if (p.hiding) return { use: { kind: 'leave', text: `Press E to leave the ${p.hiding.name}` } };
    const fx = -Math.sin(p.yaw), fz = -Math.cos(p.yaw);
    const rate = (x, z, y, reach) => {
      const dx = x - p.pos.x, dz = z - p.pos.z, d = Math.hypot(dx, dz);
      if (d > reach || Math.abs(y - p.y) > 1) return 0;
      const v = (d < 0.6 ? 1 : (dx * fx + dz * fz) / d) - d * 0.05;
      return v > 0.55 ? v : 0;
    };
    let best = 0;
    for (const d of this.world.doors) { // aim at the nearest part of the doorway
      const h = d.w / 2 - 0.3, q = Math.max(-h, Math.min(along(d, p.pos.x, p.pos.z), h));
      const v = rate(d.x + d.tx * q, d.z + d.tz * q, d.y, REACH);
      if (v > best) { best = v; out.use = { kind: 'door', door: d, text: this.shut(d) || d.exit || `Press E to ${d.open ? 'close' : 'open'}` }; }
    }
    for (const s of this.world.hides) {
      const v = s.type === 'zone' ? 0 : rate(s.x, s.z, s.y, REACH);
      if (v > best) { best = v; out.use = { kind: 'hide', spot: s, text: `Press E to hide in the ${s.name}` }; }
    }
    for (const s of this.spots) {
      const v = s.shown ? rate(s.x, s.z, s.f * 4, 2.4) : 0;
      if (v > best) { best = v; out.use = { kind: 'spot', spot: s, text: s.text }; }
    }
    best = 0;
    for (const i of this.items) { const v = i.shown ? rate(i.x, i.z, i.f * 4, 2.6) : 0; if (v > best) { best = v; out.item = i; } }
    best = 0;
    for (const n of this.people) { const v = n.talk && n.mode !== 'fight' ? rate(n.pos.x, n.pos.z, n.y, 2.9) : 0; if (v > best) { best = v; out.talk = n; } }
    return out;
  }
  use(t) {
    const p = this.player;
    if (t.kind === 'leave') { p.unhide(); if (this.chase) this.chase.exposed = false; this.emit('hide', null); }
    else if (t.kind === 'hide') {
      const seen = this.chase && this.staff.some(s => s.mode === 'chase' && s.canSee(p));
      putAway(this); p.hide(t.spot);
      if (seen) { Object.assign(this.chase, { exposed: true, last: { x: t.spot.x, z: t.spot.z, y: t.spot.y } }); this.emit('toast', 'They saw you get in!'); }
      this.emit('hide', t.spot);
    } else if (t.kind === 'spot') { t.spot.use(); }
    else {
      const d = t.door;
      if (this.shut(d)) return;
      if (d.exit) return d.leave();
      if (d.open && Math.abs(through(d, p.pos.x, p.pos.z)) < 0.5 && Math.abs(along(d, p.pos.x, p.pos.z)) < d.w) return; // standing in it
      d.open = !d.open; d.auto = 0; this.emit('door', d);
    }
  }

  // ---- Rules and chases ----
  ruleBroken() {
    const p = this.player, r = roomAt(p.floor, p.pos.x, p.pos.z);
    if (p.hiding) return null;
    const area = this.rules.staff && r?.staffOnly ? { level: 3, why: 'Staff area' } : null;
    if (this.offence && this.offence.level >= (area?.level || 0)) return this.offence;
    if (area) return area;
    if (this.rules.phone && (this.phone.open || this.phone.camera)) return { level: 1, why: 'Phone out' };
    if (this.rules.skip && r && PUBLIC.includes(r.kind)) return { level: 1, why: 'Skipping class' };
    return null;
  }
  // Something you did that anyone watching will object to
  offend(level, why, left = 2) {
    if (fighters(this).some(q => q.duel)) return; // between you and that teacher
    if (this.canFight && (!this.offence || level >= this.offence.level)) this.offence = { level, why, left };
    if (this.disguised) this.unmask('Teachers do not do that. Disguise ruined');
  }
  unmask(why) { this.disguised = false; this.bag.disguise = Math.max(0, this.bag.disguise - 1); this.emit('toast', why); }
  startChase(level, first, why = '', alone = false) {
    const p = this.player;
    if (this.disguised) this.unmask('They saw through the disguise');
    this.spawnIn = 5;
    this.chase = { level: Math.min(level, this.cap), t: 0, unseen: 0, why, exposed: false, last: { x: p.pos.x, z: p.pos.z, y: p.y } };
    for (const s of first) this.join(s);
    if (!alone) this.recruit();
    this.emit('chase', this.chase);
    first[0]?.shout();
  }
  join(s) { s.mode = 'chase'; s.alert = 0; s.repath = 0; s.shoutIn = 1 + this.rand() * 3; }
  // Janitors and Gorlocks rolling about the halls only bother with trouble worth their while
  suits(s, level) { return !s.rolls || LEVELS[level].types.includes(s.type); }
  recruit() { // staff already nearby join first
    const want = LEVELS[this.chase.level].max, on = this.staff.filter(s => s.mode === 'chase').length;
    this.staff.filter(s => s.mode === 'roam' && !s.excused && this.suits(s, this.chase.level) && s.stun <= 0 && s.dist(this.player) < 30).sort((a, b) => a.dist(this.player) - b.dist(this.player)).slice(0, Math.max(0, Math.min(2, want) - on)).forEach(s => this.join(s));
  }
  // Send in whoever this wanted level calls for that isn't already here
  reinforcement() {
    const L = LEVELS[this.chase.level], on = this.staff.filter(s => s.mode === 'chase');
    if (on.length >= L.max - (this.mercy > 1 ? 1 : 0)) return;
    const type = L.types.find(t => !(t === 'janitor' && this.quests.dividers === 'done') && !on.some(s => s.type === t)) || (this.rand() < 0.5 ? 'average' : 'karen');
    this.spawn(type);
  }
  // Come in through a doorway you can't see into. Gorlock takes the nearest one, off its hinges.
  spawn(type, at) {
    const p = this.player, big = type === 'gorlock', here = roomAt(p.floor, p.pos.x, p.pos.z);
    let best = null, door = null;
    for (const d of at ? [] : this.world.doors) {
      if (!d.into || d.locked || d.f !== p.floor || d.room === here?.id) continue;
      const x = d.x + d.nx * d.into * 1.2, z = d.z + d.nz * d.into * 1.2, dist = Math.hypot(x - p.pos.x, z - p.pos.z);
      if (dist < (big ? 6 : 10) || dist > 38 || (!big && this.world.physics.sight(p.pos.x, p.y + p.eye, p.pos.z, x, p.y + 1.5, z))) continue;
      const score = Math.abs(dist - (big ? 9 : 17)) + this.rand() * 5;
      if (!best || score < best.score) { best = { score, x, z, y: d.f * 4 }; door = d; }
    }
    if (at) best = { x: at.x, z: at.z, y: at.f * 4 };
    if (!best) { const n = this.nav.randomNear(p.pos.x, p.pos.z, p.y, 26); best = { x: n.x, z: n.z, y: n.y }; }
    const n = this.nav.nearest(best.x, best.z, best.y), who = this.add({ type, staff: true, mode: 'roam', extra: true, x: n.x, z: n.z, f: n.y > 3 ? 1 : 0, name: TYPES[type].name, look: staffLook(type, Math.floor(this.rand() * 6)) });
    who.yaw = Math.atan2(n.x - p.pos.x, n.z - p.pos.z);
    if (at) return who;
    this.join(who); who.shoutIn = 0.5;
    if (big && door) { door.open = true; door.auto = 4; this.emit('burst', who); }
    this.emit('arrive', who);
    return who;
  }
  endChase() {
    this.chase = null; this.notice = 0; this.struggle = null; this.focusFor = 0;
    for (const s of this.staff) { s.alert = 0; s.yelled = false; s.wind = 0; if (s.mode === 'chase') { s.mode = 'roam'; s.stop(); } }
  }
  caught() {
    const c = this.chase; this.endChase(); for (const q of fighters(this)) settle(q); disperse(this); // a teacher breaks it up
    if (this.player.hiding) { this.player.unhide(); this.emit('hide', null); }
    this.emit('caught', c);
    this.story?.caught(c);
  }
  updateRules(dt) {
    const p = this.player, c = this.chase, rule = this.ruleBroken();
    if (this.offence && (this.offence.left -= dt) <= 0) this.offence = null;
    const calm = (1 - Math.min(0.3, p.fitness * 0.03)) * (this.gear.has('socks') ? 0.75 : 1) * (this.disguised ? 0.3 : 1);
    if (this.disguised && p.speed > 5) { this.disguised = false; this.emit('toast', 'You ran, so the disguise slipped off. Walk, then put it back on', 4); } // foiled, but you keep it
    this.broken = rule; this.notice = 0;
    for (const s of this.staff) {
      if (s.mode === 'chase' || s.excused > 0) continue;
      const sees = (rule || c) && this.suits(s, Math.max(rule?.level || 0, c?.level || 0)) && s.canSee(p);
      if (sees) s.alert += dt / (0.8 + Math.min(13, s.dist(p)) * 0.15) * (rule?.level === 3 ? 1.5 : 1) * calm;
      else s.alert = Math.max(0, s.alert - dt * 0.35);
      if (s.alert >= 1) {
        if (!c) { this.startChase(rule.level, [s], rule.why); return; }
        if (this.staff.filter(q => q.mode === 'chase').length < LEVELS[c.level].max + 1) this.join(s); else s.alert = 0.9;
      }
      this.notice = Math.max(this.notice, Math.min(1, s.alert));
    }
    if (!c) return;
    c.t += dt;
    const chasers = this.staff.filter(s => s.mode === 'chase'), seen = chasers.some(s => s.canSee(p));
    if (seen || c.exposed) c.unseen = 0; else c.unseen += dt;
    if (rule && seen && rule.level > c.level && c.level < this.cap) { c.level = Math.min(this.cap, rule.level); c.t = 0; this.emit('level', c.level); }
    if (this.reinforce && !this.lesson && (this.spawnIn -= dt) <= 0) { this.spawnIn = LEVELS[c.level].every * (1 + 0.35 * this.mercy); if (c.unseen < 6) this.reinforcement(); }
    // They still see which way you went for a moment after losing you
    if (!c.exposed && (seen || (c.unseen < 0.7 && !p.hiding))) c.last = { x: p.pos.x, z: p.pos.z, y: p.y };
    if (c.t > LEVEL_UP && c.level < this.cap) { c.level++; c.t = 0; this.recruit(); this.spawnIn = Math.min(this.spawnIn, 2); this.emit('level', c.level); }
    for (const s of chasers) {
      if (!s.T.grabs || s.stun > 0 || s.wind > 0 || p.safe > 0 || p.air || this.lesson || this.struggle) { s.grab = 0; continue; }
      const near = s.dist(p) < (p.hiding ? (c.exposed ? 1.5 : 0) : 0.95);
      s.grab = near ? (s.grab || 0) + dt : 0;
      if (s.grab > 0.18) return grab(this, s);
    }
    if (c.unseen >= ESCAPE_TIME) {
      const done = this.chase; this.endChase(); p.fitness++;
      this.emit('escaped', done); this.story?.escaped(done);
    }
  }

  // ---- Juke, hit-stick, spin ----
  move(n, keys) {
    const m = MOVES[n], p = this.player;
    if (!this.known[n] || p.hiding || this.cool[n] > 0) return false;
    const who = this.people.filter(s => s.stun <= 0 && (s.mode === 'fight' || s.staff && (n === 2 || s.mode === 'chase')) && s.dist(p) < m.reach).sort((a, b) => a.dist(p) - b.dist(p))[0];
    if (!who) { this.emit('toast', `${m.name}: nobody close enough`); return false; }
    this.cool[n] = m.cooldown * (1 - Math.min(0.3, p.fitness * 0.03)); this.focusFor = 0;
    const dx = who.pos.x - p.pos.x, dz = who.pos.z - p.pos.z, d = Math.hypot(dx, dz) || 1, fx = dx / d, fz = dz / d;
    // Dodge towards A or D if held, otherwise whichever side has more room
    const room = s => { let k = 0; while (k < 3 && !p.physics.hits(p.pos.x - fz * s * k, p.pos.z + fx * s * k, p.y, 0.35)) k += 0.25; return k; };
    const right = -Math.sin(p.yaw) * fx - Math.cos(p.yaw) * fz > 0 ? 1 : -1;
    const side = keys?.KeyA ? -right : keys?.KeyD ? right : room(1) >= room(-1) ? 1 : -1;
    const dash = (a, b, v, t) => { const x = fx * a - fz * side * b, z = fz * a + fx * side * b, l = Math.hypot(x, z); p.dash = { x: x / l * v, z: z / l * v, t }; };
    if (n === 1 && who.type === 'gorlock' && this.rand() > 0.35) { // too big to fool
      this.cool[1] *= 0.5; p.roll = side * 0.2; this.emit('move', { n: 0, who }); this.emit('toast', 'Gorlock is not fooled'); return true;
    }
    if (n === 2 && who.type === 'buff') { // like tackling a fridge
      dash(-1, 0, 8, 0.25); p.shake = 0.6; this.emit('move', { n: 2, who }); this.emit('shout', { who, text: 'DID A FLY LAND ON ME?' }); this.offend(3, 'Fighting');
      if (!this.chase) this.startChase(3, [who], 'Fighting');
      return true;
    }
    if (n === 1) { who.knock('stumble', 2); dash(0.75, 0.75, 10, 0.32); p.roll = side * 0.35; p.safe = 0.9; }
    if (n === 3) { who.knock('trip', 3.4); dash(0.9, 0.6, 9.5, 0.38); p.spin = 1; p.safe = 1.2; this.slowFor = 0.7; }
    if (n === 2) {
      if (who.type === 'gorlock' && who.ride !== 'chair') { who.knock('stumble', 1.5); if (this.canFight) hitStaff(this, who, 25); dash(1, 0, 7, 0.18); } else { this.slam(who, 25, side); this.slowFor = 1.15; }
      p.shake = 0.6; p.safe = 1;
      if (scraps(who)) this.offend(3, 'Fighting'); // only a problem if somebody sees
      else if (!this.chase) this.startChase(3, this.staff.filter(s => s !== who && s.canSee(p)).slice(0, 1), 'Fighting');
    }
    this.emit('move', { n, who });
    if (this.lesson?.n === n) { const l = this.lesson; this.lesson = null; l.then?.(); }
    return true;
  }
  // Over your shoulder and out in front of you, so you get to watch. Into a locker if there is one that way
  slam(who, hurtBy, side) {
    const p = this.player, P = this.world.physics, fx = -Math.sin(p.yaw), fz = -Math.cos(p.yaw);
    let best = null;
    for (let k = -8; k <= 8; k++) {
      const a = k * 0.2, x = fx * Math.cos(a) - fz * Math.sin(a), z = fx * Math.sin(a) + fz * Math.cos(a);
      let t = 0, wall = null;
      while (t < 7.5 && !(wall = P.hits(p.pos.x + x * (t + 0.1), p.pos.z + z * (t + 0.1), p.y, 0.34)) && Math.abs(P.ground(p.pos.x + x * (t + 0.1), p.pos.z + z * (t + 0.1), p.y) - p.y) < 0.1) t += 0.1;
      const score = (wall?.locker ? 5 : wall ? 1 : 0) + Math.min(t, 6) - Math.abs(a) * 4;
      if (!best || score > best.score) best = { score, t, x, z, wall: !!wall, locker: !!wall?.locker };
    }
    const to = { x: p.pos.x + best.x * best.t, z: p.pos.z + best.z * best.t }, d = Math.hypot(to.x - who.pos.x, to.z - who.pos.z);
    const behind = (who.pos.x - p.pos.x) * fx + (who.pos.z - p.pos.z) * fz < 0.5; // swing wide of the camera on the way past
    who.launch({ ...to, bow: behind ? [-fz * side * 0.85, fx * side * 0.85] : [0, 0], end: best.wall ? 0.9 : 0 }, 0.55 + d * 0.07, () => {
      who.knock(best.wall ? 'slam' : 'flat', best.locker ? 6 : 4.5);
      this.emit('crash', { who, locker: best.locker, wall: best.wall, dx: -best.x, dz: -best.z });
      if (scraps(who)) { if (hurtBy && (who.hp -= hurtBy) <= 0) beaten(this, who); } else if (this.canFight) hitStaff(this, who, hurtBy);
    });
    who.yaw = Math.atan2(best.x, best.z); // facing you all the way, back to the wall
  }

  // How fast the world runs next to real time
  get pace() { return this.lesson ? 0.03 : this.struggle ? 0.4 : this.focusFor > 0 ? 0.28 : this.slowFor > 0 ? 0.35 : 1; }

  // ---- One frame. input = { keys, pressed } ----
  play(game, after) { this.game = game; this.after = after; putAway(this); }
  step(real, { keys, pressed }) {
    if (this.game) { // a class or a shift: the school waits
      this.game.step(real, pressed);
      if (this.game.over) { const g = this.game, f = this.after; this.game = this.after = null; f?.(g); }
      return;
    }
    this.slowFor = Math.max(0, this.slowFor - real);
    const dt = real * this.pace, p = this.player;
    if (this.struggle) { stepGrip(this, real, pressed); keys = {}; pressed = new Set(); } // held: nothing else works
    else stepFocus(this, real, dt);
    for (const n of [1, 2, 3]) this.cool[n] = Math.max(0, this.cool[n] - dt);
    this.minutes += dt * this.clockRate;
    this.clickIn = Math.max(0, this.clickIn - dt); this.foodfight = Math.max(0, this.foodfight - dt); this.hurtFor = Math.max(0, this.hurtFor - dt);
    if (this.hurtFor <= 0) this.health = Math.min(this.maxHealth, this.health + dt * (this.chase ? 1.5 : 8));
    p.boost = this.gear.has('shoes') ? 1.08 : 1;

    const talking = !!this.dialog;
    if (this.dialog) {
      const n = [1, 2, 3, 4, 5, 6].find(k => pressed.has('Digit' + k));
      if (n) this.advance(n - 1); else if (pressed.has('Space')) this.advance();
    } else {
      const call = this.phone.open && !this.chase && this.story?.contacts && [1, 2, 3, 4].slice(0, this.story.contacts.length).find(n => pressed.has('Digit' + n));
      if (call) this.story.call(call - 1);
      else for (const n of [1, 2, 3]) if (pressed.has('Digit' + n)) this.move(n, keys);
      for (const [id, it] of Object.entries(ITEMS)) if (!(call && it.key === 4) && pressed.has('Digit' + it.key)) useItem(this, id);
      if (pressed.has('Click')) { const q = sleeper(this); if (q && this.clickIn <= 0) putToSleep(this, q); else click(this); }
      if (pressed.has('KeyP')) {
        if (!this.phone.has) this.emit('toast', 'Dr. Cat has your phone');
        else { this.phone.camera = false; this.phone.open = !this.phone.open; if (this.phone.open) this.phone.unread = 0; this.emit('phone', this.phone.open); }
      }
      stepCamera(this, dt, pressed);
    }
    if (this.dialog?.face) { // look at whoever is talking
      const q = this.dialog.face.pos, d = Math.atan2(p.pos.x - q.x, p.pos.z - q.z) - p.yaw;
      p.yaw += Math.atan2(Math.sin(d), Math.cos(d)) * Math.min(1, real * 6); p.pitch *= Math.max(0, 1 - real * 6);
    }
    p.update(dt, keys, !!this.dialog || !!this.struggle);
    for (const n of [...this.people]) n.update(dt);
    stepShots(this, dt); stepBrawl(this, dt);
    // Reinforcements and students slip away once nobody is looking
    if (!this.chase) this.people = this.people.filter(q => !(q.extra && q.mode !== 'chase' && q.mode !== 'fight' && q.dist(p) > 9 && !this.world.physics.sight(p.pos.x, p.y + p.eye, p.pos.z, q.pos.x, q.y + 1.5, q.pos.z)));
    this.crowd(dt);
    this.updateDoors(dt);

    this.focus = this.dialog || this.lesson || this.struggle ? {} : this.look();
    if (this.focus.use?.kind !== 'leave') this.focus.sleeper = sleeper(this);
    const { use, item, talk } = this.focus;
    if (use && pressed.has('KeyE') && !(use.door && this.shut(use.door))) this.use(use);
    if (item && pressed.has('KeyQ')) { item.shown = false; this.emit('pickup', item); item.take?.(); }
    else if (talk && !talking && pressed.has('Space')) talk.talk();

    if (this.dialog) return; // the story waits while people talk
    this.updateRules(dt);
    this.story?.update(dt, keys, pressed);
  }
  crowd(dt) { // people take up space, but only nudge: nobody can block a doorway
    const p = this.player;
    for (const [i, a] of this.people.entries()) {
      if (!p.hiding && a.stun <= 0 && a.mode !== 'chase' && a.mode !== 'fight' && a.dist(p) < 0.6) {
        const dx = p.pos.x - a.pos.x, dz = p.pos.z - a.pos.z, d = Math.hypot(dx, dz) || 1, k = Math.min(0.6 - d, dt * 1.8);
        p.pos.x += dx / d * k; p.pos.z += dz / d * k; p.physics.resolve(p.pos, p.feet, 0.35);
      }
      if (a.mode !== 'chase' && a.mode !== 'fight') continue;
      const gap = girth(a) + 0.32; // arm's length from you, so nobody ends up inside the camera
      if (!p.hiding && a.stun <= 0 && a.dist(p) < gap) {
        const dx = a.pos.x - p.pos.x || 0.01, dz = a.pos.z - p.pos.z, d = Math.hypot(dx, dz);
        a.pos.x += dx / d * (gap - d); a.pos.z += dz / d * (gap - d); p.physics.resolve(a.pos, a.y, 0.34);
      }
      for (const b of this.people.slice(i + 1)) if ((b.mode === 'chase' || b.mode === 'fight') && a.dist(b) < girth(a) + girth(b) && a.stun <= 0 && b.stun <= 0) {
        const dx = b.pos.x - a.pos.x || 0.01, dz = b.pos.z - a.pos.z, d = Math.hypot(dx, dz), k = (girth(a) + girth(b) - d) / 2;
        for (const [q, s] of [[a, -1], [b, 1]]) { q.pos.x += dx / d * k * s; q.pos.z += dz / d * k * s; p.physics.resolve(q.pos, q.y, 0.34); }
      }
    }
  }
  updateDoors(dt) { // doors staff opened swing shut behind them
    for (const d of this.world.doors) {
      if (!d.open || !d.auto) continue;
      const near = q => Math.abs(q.y - d.y) < 1 && Math.abs(through(d, q.pos.x, q.pos.z)) < 1.2 && Math.abs(along(d, q.pos.x, q.pos.z)) < d.w / 2 + 0.7;
      if (near(this.player) || this.people.some(near)) d.auto = 1.2;
      else if ((d.auto -= dt) <= 0) { d.auto = 0; d.open = false; }
    }
  }
}

const SHIRTS = [0x4d8dff, 0xe0883a, 0x58b878, 0xb070d0, 0xd8c040, 0xc05a4a], HAIR = [0x3a2418, 0x7a4a28, 0x222228, 0xa8a8b0, 0xb05020], SKIN = [0xf2c09a, 0xc88a5a, 0x8a5a3a, 0xf6d0b0];
const LOOKS = {
  karen: { shirt: 0xff6fae, pants: 0xf4f0e0, hair: 0xffd860, style: 'bob', skin: SKIN[0] },
  janitor: { shirt: 0x5a7aa8, pants: 0x4a6a98, hair: 0x9a9aa0, style: 'short', skin: SKIN[0], cap: 0x3a5a88, moustache: true, prop: 'mop', silly: 'janitor' },
  buff: { shirt: 0xf04a3a, pants: 0x2a2a3a, hair: 0x3a2418, style: 'short', skin: 0xd89a68, build: 'buff', headband: 0xffffff },
  // An armoured warlord who somehow has a teaching licence
  gorlock: { shirt: 0x7a8494, pants: 0x5a4030, hair: 0x4a2a5a, style: 'long', skin: 0x7ab06a, build: 'huge', horns: 0xf4ecd0, cape: 0x8a2a4a, silly: 'gorlock' },
  officer: { shirt: 0x2a4a7a, pants: 0x1c2c48, hair: 0x222228, style: 'short', skin: SKIN[1], cap: 0x1c2c48, badge: true, glasses: true, prop: 'taser' },
};
export function addTeachers(sim, plan) { // plan: [[type, floor], ...] at random hall spots away from the player
  plan.forEach(([type, f, pool], i) => {
    let n;
    for (let k = 0; k < 40; k++) { n = sim.nav.randomHall(f); if (f !== sim.player.floor || Math.hypot(n.x - sim.player.pos.x, n.z - sim.player.pos.z) > 14) break; }
    sim.add({ type, staff: true, mode: 'roam', x: n.x, z: n.z, f, pool, yaw: sim.rand() * 6.28, name: TYPES[type].name, look: staffLook(type, i) });
  });
}
// Two Janitors on mop carts and two Gorlocks in wheelchairs, a pair to each floor. harmless: only there for the view
export function addRollers(sim, harmless = false) {
  const had = sim.people.length;
  addTeachers(sim, [['janitor', 0], ['gorlock', 0], ['janitor', 1], ['gorlock', 1]]);
  sim.people.slice(had).forEach((q, i) => { q.rolls = true; q.name = ['Janitor', 'Gorlock the Destroyer', 'Other Janitor', 'Gorlock the Punctual'][i]; if (q.type === 'janitor') q.ride = 'cart'; if (harmless) q.excused = Infinity; });
}
export function staffLook(type, i = 0) {
  return LOOKS[type] || { shirt: SHIRTS[i % 6], pants: [0x4a4a5a, 0x7a6a50, 0x3a4a6a][i % 3], hair: HAIR[i % 5], skin: SKIN[i % 4], style: i % 2 ? 'long' : 'short', tie: i % 2 === 0, glasses: i % 3 === 0 };
}
// Students turn up where you can't see them. spots: optional [f, x, z] list to walk to and stand at
export function addStudents(sim, n, spots) {
  const p = sim.player;
  for (let i = 0; i < n; i++) {
    let h;
    for (let k = 0; k < 25; k++) { h = sim.nav.randomHall(spots ? 0 : i % 2); if (Math.hypot(h.x - p.pos.x, h.z - p.pos.z) > 8 && !sim.world.physics.sight(p.pos.x, p.y + p.eye, p.pos.z, h.x, h.y + 1.5, h.z)) break; }
    const q = sim.add({ name: 'A student', student: true, mode: 'roam', x: h.x, z: h.z, f: h.y > 3 ? 1 : 0, yaw: sim.rand() * 6.28,
      look: { shirt: [0xff7a5a, 0x5ac8fa, 0xffd84d, 0x9be07a, 0xc89cff, 0xf0f0f0][(i * 5 + 1) % 6], pants: [0x3a5a9a, 0x5a5a6a, 0x8a6a4a][i % 3], hair: HAIR[(i * 3) % 5], skin: SKIN[(i + 1) % 4], style: ['spiky', 'long', 'short', 'bob'][i % 4], backpack: [0xd8344a, 0x2f8a6a, 0x5a4ad8][i % 3], small: true } });
    if (spots) { const [f, x, z] = spots[i % spots.length], to = sim.nav.nearest(x, z, f * 4); q.mode = 'go'; q.pace = 2.8; q.goTo(to.x, to.z, to.y); }
  }
}
