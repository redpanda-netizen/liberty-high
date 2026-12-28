// Everyone who isn't the player: walking, roaming, seeing, chasing and attacking. No three.js.
import { hurt, throwCarrot } from './combat.js';
import { BRAWL, stepFighter, stepWatcher } from './brawl.js';
import { through, along } from './world.js';

// run: chase speed (you sprint at 6.6). grabs: touching you means caught. hp: how much hitting they take.
export const TYPES = {
  average: { name: 'Teacher', walk: 1.7, run: 5.3, hp: 40, grabs: true },
  karen: { name: 'Karen', walk: 1.9, run: 5.1, hp: 40, grabs: true, yells: true },
  vp: { name: 'Dr. Cat', walk: 3.4, run: 5.2, hp: 80, grabs: true },
  janitor: { name: 'Janitor', walk: 1.6, cruise: 3.3, run: 5.2, cart: 6.2, hp: 60, grabs: true, attack: 'mop' },
  buff: { name: 'Super Buff', walk: 2, run: 6.1, hp: 120, attack: 'punch' },
  gorlock: { name: 'Gorlock the Destroyer', walk: 1.3, cruise: 2.9, run: 2.8, chair: 4, charge: 6.8, hp: 200, attack: 'launch' },
  officer: { name: 'Resource Officer', walk: 2, run: 6.1, hp: 90, grabs: true, attack: 'taser' },
};
const SHOUTS = {
  average: ['Hey! Stop right there!', 'No running in the hall!', 'Get back here!', 'My knees! Slow down!'],
  karen: ['I will be calling your PARENTS!', 'EXCUSE ME?!', 'I want to speak to your counselor!', 'This is UNACCEPTABLE!'],
  vp: ['Somebody stop that kid!', 'My office! NOW!', 'This is going on your permanent record!'],
  janitor: ['I JUST mopped that!', 'Footprints! FOOTPRINTS!', 'You are tracking mud in MY hall!', 'BRENDA SAW THAT!', 'Do you know what I found in the drains? DO YOU?', 'I have a plunger and nothing to lose!'],
  buff: ['CARDIO!', 'DO YOU EVEN LIFT?', 'LEG DAY IS EVERY DAY!', 'I HAD NINE EGGS TODAY!'],
  gorlock: ['GORLOCK SMELLS TARDINESS!', 'DOORS FEAR GORLOCK!', 'KNEEL BEFORE THE DESTROYER!', 'THESE ARE GORLOCK\'S GOOD SLIPPERS!', 'GORLOCK GRADED YOUR ESSAY! IT WAS FINE!', 'SIR QUACKSWORTH DEMANDS BREAD!', 'GORLOCK HAS A DENTIST AT FOUR!'],
  officer: ['Drop the carrot!', 'Stop! Resource Officer!', 'You are being VERY detained!'],
};
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

export class Person {
  constructor(sim, o) {
    this.sim = sim; this.type = 'average'; this.staff = false; this.look = {}; this.mode = 'stand';
    Object.assign(this, o);
    this.pos = { x: o.x, z: o.z }; this.y = (o.f || 0) * 4; this.beat = o.f || 0; this.yaw = o.yaw || 0; this.home = this.yaw;
    this.path = null; this.wp = null; this.i = 0; this.moving = 0;
    this.alert = 0; this.stun = 0; this.fall = null; this.wait = 0; this.repath = 0; this.shoutIn = 0; this.pool = o.pool || null;
    this.hp = this.full = this.student ? BRAWL.hp : TYPES[this.type].hp; this.attackIn = 0.1; this.wind = 0; this.excused = 0; this.asleep = false; this.ride = null; this.throwIn = 1;
    if (this.type === 'gorlock') this.sit(); else if (this.rolls) this.ride = 'cart';
  }
  sit() { this.ride = 'chair'; this.phase = 'chair'; this.phaseFor = 6; }
  // Showing off on the way round: Gorlock pops wheelies, the Janitor takes it on two wheels
  get stunt() { return !!this.showing && !!this.ride && !this.fall && this.mode === 'roam' && this.moving > 1; }
  get spinning() { return !!this.rolls && !!this.ride && !this.fall && this.mode === 'roam' && this.wait > 0 && this.alert <= 0.2; }
  get floor() { return this.y > 3 ? 1 : 0; }
  get T() { return TYPES[this.type]; }
  dist(p) { return Math.hypot(p.pos.x - this.pos.x, p.pos.z - this.pos.z) + (Math.abs(p.y - this.y) > 1.2 ? 50 : 0); }
  warp(x, z, f) { this.fly = null; this.lift = 0; this.pos.x = x; this.pos.z = z; this.y = f * 4; this.stop(); }
  stop() { this.path = this.wp = null; this.moving = 0; }
  goTo(x, z, y) {
    this.path = this.sim.nav.path(this.pos.x, this.pos.z, this.y, x, z, y);
    this.i = 0; this.wp = null;
  }
  turn(yaw, dt, rate = 9) {
    const d = wrap(yaw - this.yaw), m = rate * dt;
    this.yaw += Math.max(-m, Math.min(m, d));
  }
  faceTo(p, dt) { this.turn(Math.atan2(this.pos.x - p.x, this.pos.z - p.z), dt); }

  // Walk the current path. Returns true once there.
  walk(dt, speed) {
    const { nav, world } = this.sim;
    let left = speed * dt;
    this.moving = 0;
    while (this.path && left > 0) {
      if (!this.wp) {
        if (this.i >= this.path.length) { this.path = null; return true; }
        let k = Math.min(this.path.length - 1, this.i + 12); // cut corners where the way is clear
        while (k > this.i && !nav.clear(this.pos.x, this.pos.z, this.y, this.path[k])) k--;
        this.wp = this.path[k]; this.i = k + 1;
      }
      const dx = this.wp.x - this.pos.x, dz = this.wp.z - this.pos.z, d = Math.hypot(dx, dz);
      for (const o of world.doors) { // open doors that are in the way
        if (o.open || (o.locked && !o.keyed) || Math.abs(o.y - this.y) > 1) continue;
        const a = through(o, this.pos.x, this.pos.z), b = through(o, this.wp.x, this.wp.z);
        if (Math.abs(a) < 1.3 && Math.abs(along(o, this.pos.x, this.pos.z)) < o.w / 2 + 0.6 && a * b <= 0) { o.open = true; o.auto = 1.2; this.sim.emit('door', o); }
      }
      if (d <= left) { this.pos.x = this.wp.x; this.pos.z = this.wp.z; this.wp = null; left -= d; }
      else {
        this.pos.x += dx / d * left; this.pos.z += dz / d * left; left = 0;
        this.turn(Math.atan2(-dx, -dz), dt);
      }
      this.y = this.sim.world.physics.ground(this.pos.x, this.pos.z, this.y);
      this.moving = speed;
    }
    return !this.path;
  }

  canSee(p) {
    if (this.stun > 0 || p.hiding || Math.abs(p.y - this.y) > 2.5) return false;
    const chasing = this.mode === 'chase', dx = p.pos.x - this.pos.x, dz = p.pos.z - this.pos.z, d = Math.hypot(dx, dz);
    if (d > (chasing ? 24 : p.crouching ? 8 : 13)) return false;
    const dot = d < 0.01 ? 1 : (-Math.sin(this.yaw) * dx - Math.cos(this.yaw) * dz) / d;
    if (dot < (chasing ? 0.1 : 0.55) && !(d < 1.8 && !p.crouching)) return false;
    return this.sim.world.physics.sight(this.pos.x, this.y + 1.6, this.pos.z, p.pos.x, p.y + p.eye - 0.25, p.pos.z);
  }
  shout(text) {
    this.shoutIn = 3.5 + this.sim.rand() * 3;
    this.sim.emit('shout', { who: this, text: text || this.sim.nav.pick(SHOUTS[this.type]) });
  }
  // Send them flying: up, over and down at to, then call land
  launch(to, time, land) { this.knock('fly', time + 1); if (this.ride === 'chair') this.phaseFor = 0; this.ride = null; this.fly = { from: { ...this.pos }, to, t: 0, time, land }; }
  knock(kind, time) { this.asleep = false; this.stun = time; this.stunFor = time; this.fall = kind; this.wind = 0; this.stop(); }

  update(dt) {
    const sim = this.sim, T = this.T;
    this.excused = Math.max(0, this.excused - dt);
    if (this.fly) {
      const f = this.fly, k = Math.min(1, (f.t += dt) / f.time);
      const b = Math.sin(Math.min(1, k * 2) * Math.PI);
      this.pos.x = f.from.x + (f.to.x - f.from.x) * k + f.to.bow[0] * b; this.pos.z = f.from.z + (f.to.z - f.from.z) * k + f.to.bow[1] * b; this.moving = 0;
      this.lift = 6 * k * (1 - k) + f.to.end * k * k; this.fall = 'fly'; // tops out just under the ceiling
      if (k >= 1) { this.fly = null; this.pos.x = f.to.x; this.pos.z = f.to.z; this.y = sim.world.physics.ground(this.pos.x, this.pos.z, this.y); f.land(); }
      return;
    }
    if (this.stun > 0) {
      this.stun -= dt; this.moving = 0; this.lift = Math.max(0, (this.lift || 0) - dt * 0.9); // sliding down the lockers
      if (this.stun <= 0) { this.fall = null; this.lift = 0; this.asleep = false; if (this.hp <= 0) this.hp = this.full; }
      return;
    }
    if (sim.struggle?.who === this) { this.moving = 0; this.faceTo(sim.player.pos, dt); return; } // both hands on you
    if (this.mode === 'chase') return this.chase(dt, T);
    if (this.mode === 'fight') return stepFighter(this, dt);
    if (this.mode === 'watch') return stepWatcher(this, dt);
    if (this.rolls && (this.showIn = (this.showIn ?? 1 + sim.rand() * 5) - dt) <= 0) { this.showing = !this.showing; this.showIn = this.showing ? 3 : 3.5 + sim.rand() * 3; }
    if (this.rolls) { if (this.type === 'gorlock') this.sit(); else this.ride = 'cart'; } // back on their wheels
    else if (this.type === 'janitor') this.ride = null;
    if (sim.foodfight > 0 && this.student && this.y < 1 && (this.throwIn -= dt) <= 0) { // students join in
      this.throwIn = 1 + sim.rand() * 1.8;
      const near = [sim.player, sim.player, ...sim.people].filter(q => q !== this && Math.abs(q.y - this.y) < 1 && this.dist(q) < 14), at = near.length && sim.nav.pick(near);
      if (at) { this.yaw = Math.atan2(this.pos.x - at.pos.x, this.pos.z - at.pos.z); throwCarrot(sim, this, at); }
    }
    if (this.mode === 'follow') { // a friend tagging along
      const p = sim.player, d = this.dist(p);
      if ((this.repath -= dt) <= 0 && d > 2.6) { this.goTo(p.pos.x, p.pos.z, p.y); this.repath = 0.4; }
      if (d < 1.9) this.stop();
      if (this.path) this.walk(dt, d > 7 ? 6.6 : 3.9); else { this.moving = 0; this.faceTo(p.pos, dt); }
      return;
    }
    if (this.mode === 'go') { // scripted walk, then a callback
      if (this.walk(dt, this.pace || T.walk)) { this.mode = 'stand'; this.home = this.yaw; const f = this.then; this.then = null; f?.(); }
      return;
    }
    if (this.mode === 'stand') {
      this.moving = 0;
      if (sim.dialog?.face === this || (this.talk && this.dist(sim.player) < 4)) this.faceTo(sim.player.pos, dt); else this.turn(this.home, dt, 4);
      return;
    }
    // Roaming the halls. Stop and stare at anything suspicious.
    if (this.alert > 0.2) { this.moving = 0; this.faceTo(sim.player.pos, dt); return; }
    if (this.wait > 0) { this.wait -= dt; this.moving = 0; if (this.rolls) this.yaw = wrap(this.yaw + this.donut * dt); else this.turn(this.glance, dt, 2.5); return; } // on wheels: doughnuts
    if (!this.path) {
      let to;
      if (this.pool) { const [f, x, z] = sim.nav.pick(this.pool); to = { x, z, y: f * 4 }; }
      else to = sim.nav.randomHall(this.rolls ? this.floor : sim.rand() < 0.15 ? 1 - this.beat : this.beat); // mostly their own floor, so they spread out again after a chase
      this.goTo(to.x, to.z, to.y);
    }
    if (this.walk(dt, this.type === 'vp' ? 2 : this.rolls ? T.cruise : T.walk)) { this.wait = 0.8 + sim.rand() * (this.rolls ? 1.2 : 3); this.donut = sim.rand() < 0.5 ? 6 : -6; this.glance = this.yaw + (sim.rand() - 0.5) * 4; }
  }

  speed(dt, c, sees) {
    const T = this.T;
    if (this.type === 'janitor') { this.ride = c.level >= 4 || this.rolls ? 'cart' : null; return c.level >= 4 ? T.cart : T.run; }
    if (this.type !== 'gorlock') return T.run;
    // Gorlock: rolls in by wheelchair, stands up, sprints, gets winded, sprints again
    this.phaseFor -= dt;
    if (this.phase === 'chair') {
      if (this.phaseFor > 0 && !(sees && this.dist(this.sim.player) < 7)) return T.chair;
      this.ride = null; this.phase = 'charge'; this.phaseFor = 4.5; this.shout('GORLOCK. STANDS.'); this.sim.emit('stands', this);
    } else if (this.phaseFor <= 0) { const t = this.phase === 'charge'; this.phase = t ? 'winded' : 'charge'; this.phaseFor = t ? 4 : 4.5; }
    return this.phase === 'charge' ? T.charge : T.run;
  }

  chase(dt, T) {
    const sim = this.sim, p = sim.player, c = sim.chase;
    if (!c) { this.mode = 'roam'; return; }
    if ((this.shoutIn -= dt) <= 0 && this.dist(p) < 18) {
      this.shout();
      if (T.yells && !this.yelled) { // the yelling brings one more teacher running
        this.yelled = true;
        const near = sim.staff.find(s => s.mode === 'roam' && !s.excused && sim.suits(s, c.level) && s.dist(this) < 20);
        if (near) sim.join(near);
      }
    }
    const sees = this.canSee(p), run = this.speed(dt, c, sees);
    if (T.attack && this.attack(dt, sees)) return;
    if ((this.repath -= dt) <= 0) {
      this.repath = 0.3 + sim.rand() * 0.1 + Math.min(1, Math.max(0, this.dist(p) - 12) * 0.03);
      if (sees && this.dist(p) < 10 && sim.nav.clear(this.pos.x, this.pos.z, this.y, { x: p.pos.x, z: p.pos.z, y: p.y })) {
        this.path = [{ x: p.pos.x, z: p.pos.z, y: p.y }]; this.i = 0; this.wp = null; this.searching = false;
      } else if (c.unseen < 1 || c.exposed) { this.goTo(c.last.x, c.last.z, c.last.y); this.searching = false; }
      else if (!this.path) { // got there, nobody home: search around
        const n = sim.nav.randomNear(c.last.x, c.last.z, c.last.y, Math.min(20, 6 + c.unseen * 0.5));
        this.goTo(n.x, n.z, n.y); this.searching = true;
      }
    }
    this.walk(dt, this.searching ? run * 0.6 : run);
  }

  // Tougher staff hurt you from arm's length. Returns true while planted for a swing.
  attack(dt, sees) {
    const sim = this.sim, p = sim.player, d = this.dist(p), kind = this.T.attack;
    this.attackIn -= dt;
    if (this.wind > 0) { // winding up: the moment to dodge
      this.wind -= dt; this.moving = 0; this.faceTo(p.pos, dt);
      if (this.wind <= 0 && !p.hiding) this.land(this.swing, d, sees);
      return true;
    }
    if (this.attackIn > 0 || !sees || p.safe > 0 || sim.lesson || sim.struggle) return false;
    const start = (swing, wind, rest) => { this.swing = swing; this.wind = wind; this.attackIn = rest; sim.emit('wind', { who: this, swing }); return true; };
    if (kind === 'mop' && d < 2) return start('mop', 0.45, 2.6);
    if (kind === 'punch' && d < 1.7) return start('punch', 0.4, 1.8);
    if (kind === 'launch' && d < 1.7 && this.phase !== 'chair') return start('launch', this.phase === 'charge' ? 0.05 : 0.6, 3.5);
    if (kind === 'taser' && d < 3) return start('spray', 0.45, 5);
    if (kind === 'taser' && d < 8) return start('taser', 0.7, 7);
    return false;
  }
  land(swing, d, sees) {
    const sim = this.sim, p = sim.player, dx = p.pos.x - this.pos.x, dz = p.pos.z - this.pos.z, l = Math.hypot(dx, dz) || 1;
    const reach = { mop: 2.4, punch: 2.1, launch: 2.3, spray: 4, taser: 10 }[swing];
    sim.emit('swing', { who: this, swing, hit: d < reach && sees && p.safe <= 0 });
    if (d > reach || !sees || p.safe > 0) return;
    const shove = (v, t, up = 0) => { p.dash = { x: dx / l * v, z: dz / l * v, t }; if (up) { p.vy = up; p.air = true; } };
    if (swing === 'mop') { shove(6, 0.2); p.slow = 1.5; hurt(sim, 12, 'Mopped'); }
    if (swing === 'punch') { shove(9, 0.25); hurt(sim, 20, 'Flattened by Super Buff'); }
    if (swing === 'launch') { shove(11, 0.6, 5.5); hurt(sim, 28, 'Launched by Gorlock'); }
    if (swing === 'spray') { p.blind = 4; hurt(sim, 5, 'Pepper sprayed'); }
    if (swing === 'taser') { p.stunned = 1.1; hurt(sim, 10, 'Tased'); }
    p.safe = Math.max(p.safe, swing === 'taser' ? 0 : 0.9);
  }
}
