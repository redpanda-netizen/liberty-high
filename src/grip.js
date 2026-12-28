// Three close-up moments: sneaking up on a teacher, fighting out of a teacher's grip, and time slowing down as one closes in. No three.js.
export const SLEEP = 45;                       // seconds a silent knockout lasts
export const GRIP = { time: 2.6, press: 0.055, best: 0.85 }; // seconds to struggle, what each press of Space adds, and the best odds you can ever have
export const FOCUS = { time: 1.5, rest: 6, reach: 3.6 };      // seconds it lasts, seconds between, metres away
const TOUGH = ['vp', 'gorlock', 'buff'];       // too important, too large, too much neck

// ---- Silent knockout: crouched, behind them, and they have no idea ----
export function sleeper(sim) {
  const p = sim.player;
  if (sim.chase || !sim.canSneak || !p.crouching || p.hiding || sim.phone.open || sim.phone.camera || sim.dialog) return null;
  const fx = -Math.sin(p.yaw), fz = -Math.cos(p.yaw);
  return sim.staff.filter(q => {
    if (q.stun > 0 || q.alert > 0.6 || TOUGH.includes(q.type) || q.dist(p) > 1.7) return false;
    const dx = q.pos.x - p.pos.x, dz = q.pos.z - p.pos.z, d = Math.hypot(dx, dz) || 1;
    return (dx * fx + dz * fz) / d > 0.6 && (-Math.sin(q.yaw) * dx - Math.cos(q.yaw) * dz) / d > 0.25; // you face them, they face away
  }).sort((a, b) => a.dist(p) - b.dist(p))[0] || null;
}
export function putToSleep(sim, who) {
  who.knock('flat', SLEEP); who.asleep = true; who.alert = 0; sim.clickIn = 0.6; sim.emit('sleep', who);
  // Nobody comes running, unless somebody else watched you do it
  if (sim.staff.some(q => q !== who && q.canSee(sim.player))) { sim.offence = { level: 3, why: 'Knocking out a teacher', left: 2.5 }; sim.emit('toast', 'Somebody saw that!'); }
}

// ---- Caught? Mash Space. The more you press the better your odds, but they are never certain ----
export function grab(sim, who) {
  const p = sim.player, c = sim.chase;
  if (p.hiding) { p.unhide(); c.exposed = false; sim.emit('hide', null); }
  c.grabs = (c.grabs || 0) + 1; p.dash = null; sim.focusFor = 0; sim.phone.open = sim.phone.camera = false;
  sim.struggle = { who, left: GRIP.time, presses: 0, odds: 0, worse: (c.grabs - 1) * 0.15 + (c.level - 1) * 0.04 };
  who.stop(); sim.emit('grab', who);
}
export function stepGrip(sim, real, pressed) {
  const g = sim.struggle, p = sim.player, who = g.who;
  if (pressed.has('Space')) { g.presses++; p.shake = 0.25; sim.emit('strain', g.presses); }
  g.odds = g.presses < 3 ? 0 : Math.max(0.05, Math.min(GRIP.best, g.presses * GRIP.press) - g.worse);
  const turn = Math.atan2(p.pos.x - who.pos.x, p.pos.z - who.pos.z) - p.yaw; // look them in the eye
  p.yaw += Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(1, real * 8); p.pitch *= Math.max(0, 1 - real * 6);
  if ((g.left -= real) > 0) return;
  sim.struggle = null;
  if (sim.rand() >= g.odds) { sim.emit('held', who); return sim.caught(); }
  who.knock('stumble', 2.6); p.safe = 1.6; p.shake = 0.5; sim.slowFor = 0.5;
  for (const q of sim.staff) { q.grab = 0; if (q !== who && q.mode === 'chase' && q.stun <= 0 && q.dist(p) < 2.6) q.knock('reel', 1.2); }
  const d = who.dist(p) || 1; p.dash = { x: (p.pos.x - who.pos.x) / d * 7, z: (p.pos.z - who.pos.z) / d * 7, t: 0.22 };
  sim.emit('free', who);
}

// ---- Focus: time slows as somebody gets close enough to use a move on ----
export function stepFocus(sim, real, dt) {
  const p = sim.player;
  sim.focusFor = Math.max(0, sim.focusFor - real); sim.focusIn = Math.max(0, sim.focusIn - dt);
  if (!sim.chase || sim.lesson || p.hiding) { sim.focusFor = 0; return; }
  if (sim.focusFor > 0 || sim.focusIn > 0 || sim.slowFor > 0 || p.safe > 0 || p.stunned > 0 || p.air) return;
  if (![1, 2, 3].some(n => sim.known[n] && sim.cool[n] <= 0)) return; // nothing to use, so do not tease
  const who = sim.staff.find(q => q.mode === 'chase' && q.stun <= 0 && q.dist(p) < FOCUS.reach && sim.world.physics.sight(p.pos.x, p.y + 1.4, p.pos.z, q.pos.x, q.y + 1.4, q.pos.z));
  if (who) { sim.focusFor = FOCUS.time; sim.focusIn = FOCUS.rest; sim.emit('focus', who); }
}
