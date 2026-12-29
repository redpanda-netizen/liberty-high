// Hitting, throwing, items. No three.js.
import { punchKid, lose, scraps } from './brawl.js';
import { snap, raise } from './photo.js';
export const ITEMS = {
  drink: { key: 4, name: 'Energy drink' }, pass: { key: 5, name: 'Hall pass' }, disguise: { key: 6, name: 'Disguise' },
  taser: { key: 7, name: 'Taser' }, spray: { key: 8, name: 'Pepper spray' },
};
const ahead = (p, q) => { const dx = q.pos.x - p.pos.x, dz = q.pos.z - p.pos.z, d = Math.hypot(dx, dz) || 1; return (-Math.sin(p.yaw) * dx - Math.cos(p.yaw) * dz) / d; };
const clear = (sim, q) => sim.world.physics.sight(sim.player.pos.x, sim.player.y + 1.4, sim.player.pos.z, q.pos.x, q.y + 1.3, q.pos.z);
const power = sim => 1 + sim.player.fitness * 0.06;

export function hurt(sim, n, why) {
  const p = sim.player;
  sim.health = Math.max(0, sim.health - n); sim.hurtFor = 5; p.shake = Math.max(p.shake, 0.4);
  sim.emit('hurt', { n, why });
  if (sim.health <= 0 && sim.chase) { sim.chase.why = why; sim.caught(); }
  else if (sim.health <= 0) lose(sim);
}

// Take hp off a member of staff. Out of hp means out cold for a while.
export function hitStaff(sim, who, n) {
  who.hp -= n;
  if (who.hp > 0) return false;
  who.knock('flat', 14); sim.emit('ko', who);
  if (who.type === 'officer') {
    sim.bag.taser += 3; sim.bag.spray += 3;
    sim.emit('toast', 'You beat the Resource Officer. Taser and pepper spray are yours: 7 and 8', 5);
  }
  return true;
}

// Left click: punch whoever is in front, otherwise throw a carrot
export function click(sim) {
  const p = sim.player;
  if (p.hiding || p.stunned > 0 || sim.clickIn > 0) return;
  if (sim.phone.camera) return snap(sim);
  if (sim.phone.open) return raise(sim); // from messages straight to the camera
  if (!sim.canFight) return;
  const who = sim.people.filter(q => (q.stun <= 0 || scraps(q) && q.fall === 'reel') && q.dist(p) < 1.9 && ahead(p, q) > 0.6).sort((a, b) => a.dist(p) - b.dist(p))[0];
  if (!who && sim.bag.carrot > 0) { sim.clickIn = 0.35; sim.bag.carrot--; throwCarrot(sim, p); return; }
  sim.clickIn = 0.38; sim.emit('punch', who);
  if (!who) return;
  if (!who.staff) { if (scraps(who)) { sim.offend(3, 'Fighting'); punchKid(sim, who, 9 * power(sim) * (sim.gear.has('gloves') ? 1.7 : 1)); } return; }
  const down = hitStaff(sim, who, 10 * power(sim) * (sim.gear.has('gloves') ? 1.7 : 1));
  if (!down && who.type !== 'buff' && who.type !== 'gorlock') who.knock('reel', 0.45);
  if (!sim.chase) sim.startChase(3, down ? sim.staff.filter(s => s !== who && s.canSee(p)).slice(0, 1) : [who], 'Fighting');
  else sim.offend(3, 'Fighting');
}

export function throwCarrot(sim, from, at) {
  const y = from.y + (from.eye || 1.5) - 0.15;
  let dx = -Math.sin(from.yaw), dz = -Math.cos(from.yaw), up = Math.tan(from.pitch || 0) * 15 + 1.6;
  if (at) { const d = from.dist(at); dx = (at.pos.x - from.pos.x) / d + (sim.rand() - 0.5) * 0.15; dz = (at.pos.z - from.pos.z) / d + (sim.rand() - 0.5) * 0.15; up = d * 0.33 - 0.6; }
  sim.shots.push({ x: from.pos.x + dx * 0.5, y, z: from.pos.z + dz * 0.5, vx: dx * 15, vy: up, vz: dz * 15, from, life: 2 });
  sim.emit('throw', from);
  if (from === sim.player) sim.offend(2, 'Food fight', 3);
}
export function stepShots(sim, dt) {
  const p = sim.player;
  for (const s of sim.shots) {
    for (let i = 0; i < 3 && s.life > 0; i++) {
      const h = dt / 3; s.vy -= 9 * h; s.x += s.vx * h; s.y += s.vy * h; s.z += s.vz * h; s.life -= h;
      const hit = q => q !== s.from && Math.hypot(q.pos.x - s.x, q.pos.z - s.z) < 0.5 && s.y > q.y && s.y < q.y + 1.9;
      const who = !p.hiding && hit(p) ? p : sim.people.find(hit);
      if (who) { s.life = 0; splat(sim, s, who); }
      else if (s.y < sim.world.physics.ground(s.x, s.z, s.y) + 0.05 || sim.world.physics.solidAt(s.x, s.y, s.z)) { s.life = 0; sim.emit('splat', s); }
    }
  }
  sim.shots = sim.shots.filter(s => s.life > 0);
}
function splat(sim, s, who) {
  sim.emit('splat', s);
  if (who === sim.player) { hurt(sim, 2, 'Carroted'); return; }
  if (s.from !== sim.player) return;
  sim.emit('carroted', who); sim.story?.carroted?.(who);
  if (who.student) { if (sim.foodfight <= 0) { sim.foodfight = 25; sim.emit('foodfight'); } else sim.foodfight = Math.max(sim.foodfight, 12); return; }
  if (who.duel) who.knock('reel', 0.9);
  if (!who.staff) return;
  if (who.type !== 'gorlock' && who.type !== 'buff') who.knock('reel', 0.9);
  if (!sim.chase) sim.startChase(2, [who], 'Assault with a vegetable');
}

export function useItem(sim, id) {
  const p = sim.player, near = r => sim.staff.filter(s => s.stun <= 0 && s.dist(p) < r && ahead(p, s) > 0.3 && clear(sim, s)).sort((a, b) => a.dist(p) - b.dist(p));
  if (id === 'disguise' && sim.disguised) { sim.disguised = false; sim.emit('toast', 'Disguise off'); return true; }
  if (!sim.bag[id] || p.hiding || p.stunned > 0) return false;
  const nope = why => { sim.emit('toast', why); return false; };
  if (id === 'drink') {
    sim.health = Math.min(sim.maxHealth, sim.health + 45); for (const n of [1, 2, 3]) sim.cool[n] *= 0.4;
    sim.emit('toast', 'Your heart is doing something new. Health and cooldowns up');
  }
  if (id === 'disguise') {
    if (sim.chase) return nope('They already know your face');
    sim.disguised = true; sim.emit('toast', 'You are now Mr. Normal, a teacher. Teachers do not run', 4); sim.emit('use', id); return true; // running makes it slip off; anything worse uses it up
  }
  if (id === 'pass') {
    const who = sim.staff.filter(s => s.stun <= 0 && s.dist(p) < 5 && s.mode === 'chase').sort((a, b) => a.dist(p) - b.dist(p))[0];
    if (!who) return nope('Hall pass: nobody chasing you is close enough');
    if (who.type === 'officer') return nope('The Resource Officer says it is in crayon');
    who.excused = 60; who.alert = 0; who.mode = 'roam'; who.ride = null; who.stop(); who.wait = 3; who.glance = who.yaw + 3;
    sim.emit('shout', { who, text: 'Oh. You have a PASS. Carry on.' });
    if (!sim.staff.some(s => s.mode === 'chase')) { sim.endChase(); sim.emit('escaped'); sim.emit('toast', 'They believed it'); }
  }
  if (id === 'taser') {
    const who = near(9)[0]; if (!who) return nope('Taser: nobody in front of you');
    who.knock('trip', who.type === 'gorlock' ? 3 : 7); sim.emit('zap', who); sim.offend(3, 'Fighting');
  }
  if (id === 'spray') {
    const all = near(4.5); if (!all.length) return nope('Pepper spray: nobody in front of you');
    for (const s of all) s.knock('stumble', 4.5); sim.emit('sprayed'); sim.offend(3, 'Fighting');
  }
  sim.bag[id]--; sim.emit('use', id);
  return true;
}
