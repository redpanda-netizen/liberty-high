// Hallway scuffles with other students. Pure slapstick: people get dizzy, fall over and gloat. No three.js.
import { hurt } from './combat.js';

export const BRAWL = { hp: 34, hit: 6, wind: 0.55, rest: 1.5, reach: 1.6, combo: 1.3, crowd: 5, apart: 13 };
const LINES = {
  start: ['Oh, it is ON!', 'You picked the wrong Tuesday!', 'My cousin does karate!', 'I have been training on vending machines!'],
  scared: ['Not the face! I have picture day!', 'I am telling!', 'I bruise like a banana!', 'NOPE NOPE NOPE!'],
  watch: ['FIGHT! FIGHT! FIGHT!', 'Somebody film this!', 'Ten carrots on the new kid!', 'Ooooooh!'],
  lost: ['Okay! You win! Tell nobody!', 'I slipped. On purpose.', 'I let you have that one.', 'Everything smells like purple.'],
  won: ['Undefeated! I mean, one and zero!', 'And THAT is for hallway etiquette!', 'I would like to thank my cousin!'],
  bored: ['Yeah, you better walk!'],
};
const CRASH = { // a teacher whose class went very badly
  start: ['I HAVE TENURE!', 'PENCILS DOWN! FISTS UP!', 'THIS IS A TEACHABLE MOMENT!'],
  lost: ['Fine! You pass! Everybody passes!', 'I am going to go and sit in my car.', 'I should have been a dentist.'],
  won: ['And THAT will be on the test!', 'Eleven years of night school! ELEVEN!', 'Class is NOT dismissed!'],
  bored: ['Come back! We are NOT finished!'],
};
const say = (sim, who, k) => sim.emit('shout', { who, text: sim.nav.pick((who.duel ? CRASH : LINES)[k]) });
export const fighters = sim => sim.people.filter(q => q.mode === 'fight');
// A teacher goes back to the front of the room instead. The first step ends at once, or when they are back on their feet
const toDesk = q => { q.mode = 'go'; q.pace = 2.4; q.wind = 0; q.stop(); q.then = () => { q.mode = 'go'; q.then = () => { q.home = q.post.yaw; }; q.goTo(q.post.x, q.post.z, q.y); }; };
export const settle = q => { if (q.duel) return toDesk(q); q.mode = 'roam'; q.wind = 0; q.stop(); q.wait = 1; q.glance = q.yaw; };
const runOff = (sim, q, pace = 5.4) => { const to = sim.nav.randomNear(q.pos.x, q.pos.z, q.y, 24); q.mode = 'go'; q.pace = pace; q.then = () => { q.mode = 'roam'; }; q.goTo(to.x, to.z, to.y); };

// You hit a student. Three quick hits in a row send them flying.
export function punchKid(sim, who, n) {
  if (who.gaveUp > 0) { say(sim, who, 'lost'); return; } // leave them alone, they have had enough
  sim.combo = sim.comboFor > 0 ? sim.combo + 1 : 1; sim.comboFor = BRAWL.combo;
  who.brave ??= sim.rand() < 0.7;
  if (who.mode !== 'fight') {
    if (who.brave) { who.mode = 'fight'; who.stop(); who.attackIn = 0.9; say(sim, who, 'start'); gather(sim, who); }
    else say(sim, who, 'scared');
  }
  const big = sim.combo % 3 === 0; who.hp -= n * (big ? 1.6 : 1);
  sim.emit('smack', { who, combo: sim.combo });
  if (who.hp <= 0) return beaten(sim, who, big);
  if (big) sim.slam(who, 0, 1); else who.knock('reel', 0.5);
  if (!who.brave) runOff(sim, who);
}
export function beaten(sim, who, flying) {
  if (who.duel) return endDuel(sim, who, flying);
  settle(who); who.gaveUp = 45; who.hp = BRAWL.hp; sim.wins = (sim.wins || 0) + 1;
  if (flying) sim.slam(who, 0, 1); else who.knock('flat', 5);
  if (sim.wins % 2 === 0) sim.player.fitness++;
  sim.emit('won', { who, wins: sim.wins }); say(sim, who, 'lost'); disperse(sim);
}
// ---- A teacher who has had enough. Same rules as a scuffle, but it is between you and them: nobody else minds, so no chase ----
// who.duel lasts until you win. Lose, or walk off, and they wait at their desk, a little more tired each time
export const DUEL = { hp: 50, tired: 0.2, least: 0.4 };
export const scraps = q => !!(q.student || q.duel); // who fights by these rules
export function startDuel(sim, who, won) {
  who.duel ||= { tries: 0 }; who.duel.won = won; who.post ||= { ...who.pos, yaw: who.yaw };
  who.full = DUEL.hp; who.hp = DUEL.hp * Math.max(DUEL.least, 1 - DUEL.tired * who.duel.tries++);
  who.stop(); who.then = null; who.gaveUp = who.gloat = 0; who.brave = true; who.mode = 'fight'; who.attackIn = 1.4; say(sim, who, 'start');
}
function endDuel(sim, who, flying) {
  const { won } = who.duel; say(sim, who, 'lost'); toDesk(who); who.duel = null; who.hp = who.full;
  if (flying) sim.slam(who, 0, 1); else who.knock('flat', 5);
  won();
}
// Whoever is close by comes to watch, in a ring
function gather(sim, who) {
  const near = sim.people.filter(q => q.student && q !== who && q.mode === 'roam' && q.stun <= 0 && q.dist(who) < 14).sort((a, b) => a.dist(who) - b.dist(who)).slice(0, BRAWL.crowd);
  near.forEach((q, i) => { const a = i * 1.26 + 0.6, to = sim.nav.nearest(who.pos.x + Math.cos(a) * 3, who.pos.z + Math.sin(a) * 3, who.y); q.mode = 'watch'; q.stop(); q.goTo(to.x, to.z, to.y); });
  if (near.length) sim.crowdIn = 1.2;
}
export function disperse(sim) { if (!fighters(sim).length) for (const q of sim.people) if (q.mode === 'watch') { q.mode = 'roam'; q.stop(); q.wait = 1 + sim.rand() * 2; q.glance = q.yaw; } }
export function stepWatcher(q, dt) { if (q.path) q.walk(dt, 3.6); else { q.moving = 0; q.faceTo(q.sim.player.pos, dt); } }

// One student in a fight: close in, bounce about, wind up a big obvious swing
export function stepFighter(q, dt) {
  const sim = q.sim, p = sim.player, d = q.dist(p);
  if (p.hiding || d > BRAWL.apart) { q.cool = (q.cool || 0) + dt; q.moving = 0; if (q.cool > 2.5) { q.cool = 0; say(sim, q, 'bored'); settle(q); disperse(sim); } return; }
  q.cool = 0; q.attackIn -= dt;
  if (q.wind > 0) {
    q.wind -= dt; q.moving = 0; q.faceTo(p.pos, dt); if (q.wind > 0) return; q.wind = 0;
    const hit = d < BRAWL.reach + 0.25 && p.safe <= 0; sim.emit('swing', { who: q, swing: 'kid', hit });
    if (!hit) { if (d < 3) q.knock('stumble', 0.9); return; } // missed: spun right round by their own arm
    const l = d || 1; p.dash = { x: (p.pos.x - q.pos.x) / l * 4.5, z: (p.pos.z - q.pos.z) / l * 4.5, t: 0.14 }; p.safe = 0.45; hurt(sim, BRAWL.hit, 'Bonked');
    return;
  }
  if (d > BRAWL.reach) {
    if ((q.repath -= dt) <= 0 || !q.path) { q.repath = 0.35; if (sim.nav.clear(q.pos.x, q.pos.z, q.y, { x: p.pos.x, z: p.pos.z, y: p.y })) { q.path = [{ x: p.pos.x, z: p.pos.z, y: p.y }]; q.i = 0; q.wp = null; } else q.goTo(p.pos.x, p.pos.z, p.y); }
    q.walk(dt, 4.2); return;
  }
  q.stop(); q.faceTo(p.pos, dt);
  // Only one at a time, like in the films
  if (q.attackIn <= 0 && !sim.dialog && !sim.struggle && !fighters(sim).some(o => o !== q && o.wind > 0)) { q.wind = BRAWL.wind; q.swing = 'kid'; q.attackIn = BRAWL.rest + sim.rand() * 0.8; sim.emit('wind', { who: q, swing: 'kid' }); }
}
// Out of health with no teacher involved: you lost
export function lose(sim) {
  const all = fighters(sim); if (!all.length) return false;
  sim.health = sim.maxHealth * 0.4; sim.player.stunned = 1.6; sim.player.shake = 0.8; sim.combo = 0;
  for (const q of all) { settle(q); q.gloat = 4; q.wait = 4; q.hp = q.full; } say(sim, all[0], 'won'); sim.emit('lost', all[0]); disperse(sim); return true;
}
export function stepBrawl(sim, dt) {
  sim.comboFor = Math.max(0, (sim.comboFor || 0) - dt); if (!sim.comboFor) sim.combo = 0;
  for (const q of sim.people) { if (q.gaveUp > 0) q.gaveUp -= dt; if (q.gloat > 0) q.gloat -= dt; }
  if (sim.crowdIn > 0 && (sim.crowdIn -= dt) <= 0) { const w = sim.people.find(q => q.mode === 'watch'); if (w) { say(sim, w, 'watch'); sim.crowdIn = 4; } }
}
