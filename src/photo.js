// Candid photos: what the camera sees, how good the picture is, and the album. No three.js.
// F raises the camera, the wheel (or + and -) zooms, left click takes it.
const down = q => ['trip', 'flat', 'slam'].includes(q.fall), dizzy = q => q.fall === 'stumble' || q.fall === 'reel', staff = q => q.staff;
const is = type => q => q.type === type && q.staff;
const both = (...tests) => (q, sim) => tests.every(t => t(q, sim));
const vp = is('vp'), gorlock = is('gorlock'), janitor = is('janitor'), fly = q => q.fall === 'fly', kid = q => q.student;

// Best first: the first one that fits is what the picture is of. worth: 1 (meh) to 3 (gallery piece)
export const MOMENTS = [
  { id: 'vpFly', name: 'Not landing on her feet', worth: 3, hint: 'Dr. Cat, airborne. Key 2 is involved', test: both(vp, fly), caption: 'Dr. Cat, not landing on her feet' },
  { id: 'vpDown', name: 'The mighty fall', worth: 3, hint: 'Dr. Cat, on the floor', test: both(vp, down), caption: 'Dr. Cat, reviewing the floor tiles' },
  { id: 'vpDizzy', name: 'Unprofessional', worth: 2.5, hint: 'Dr. Cat, fooled by a juke', test: both(vp, dizzy), caption: 'Dr. Cat, interpretive dance' },
  { id: 'gorFly', name: 'Gorlock takes flight', worth: 3, hint: 'A Gorlock leaving his wheelchair the fast way', test: both(gorlock, fly), caption: 'Gorlock, briefly a bird' },
  { id: 'gorDown', name: 'Gorlock, destroyed', worth: 2.5, hint: 'A Gorlock who did not see that coming', test: both(gorlock, q => q.fall), caption: 'Gorlock, destroyed' },
  { id: 'gorWheelie', name: 'Wheelie of doom', worth: 2.5, hint: 'Follow a Gorlock round the halls and wait', test: both(gorlock, q => q.stunt), caption: 'Gorlock, popping a wheelie' },
  { id: 'janTwo', name: 'Two wheels', worth: 2.5, hint: 'A Janitor who takes corners seriously', test: both(janitor, q => q.stunt), caption: 'Mop cart, two wheels, zero regrets' },
  { id: 'doughnut', name: 'Doughnuts', worth: 2, hint: 'What do they do when they stop rolling? They do not stop rolling', test: q => q.spinning, caption: q => `${q.name}, doing doughnuts` },
  { id: 'takeoff', name: 'Cleared for takeoff', worth: 2.5, hint: 'Any teacher, mid-air', test: both(staff, fly), caption: q => `${q.name}, cleared for takeoff` },
  { id: 'asleep', name: 'Nap time', worth: 2.5, hint: 'Crouch behind a teacher and left click. Then camera', test: q => q.asleep, caption: q => `${q.name}, working hard` },
  { id: 'slam', name: 'One with the lockers', worth: 2, hint: 'Hit-stick somebody into a wall of lockers', test: both(staff, q => q.fall === 'slam'), caption: q => `${q.name}, one with the lockers` },
  { id: 'trip', name: 'Face first', worth: 2, hint: 'Spin past a teacher and look back', test: both(staff, q => q.fall === 'trip'), caption: q => `${q.name}, inspecting the grout` },
  { id: 'flat', name: 'Counting ceiling tiles', worth: 2, hint: 'A teacher, flat on their back', test: both(staff, q => q.fall === 'flat'), caption: q => `${q.name}, counting ceiling tiles` },
  { id: 'dance', name: 'The substitute shuffle', worth: 1.5, hint: 'Juke a teacher and catch the wobble', test: both(staff, dizzy), caption: q => `${q.name}, dancing` },
  { id: 'gloat', name: 'Victory dance', worth: 2.5, hint: 'Lose a scuffle to a student. Suffer. Snap', test: both(kid, q => q.gloat > 0 && !q.fall), caption: 'A student, undefeated, one and zero' },
  { id: 'kidDown', name: 'Slipped on purpose', worth: 2, hint: 'A student who picked the wrong Tuesday', test: both(kid, q => q.fall && q.fall !== 'reel'), caption: 'A student, who slipped on purpose' },
  { id: 'scuffle', name: 'My cousin does karate', worth: 1.5, hint: 'A student with their fists up', test: both(kid, q => q.mode === 'fight'), caption: 'A student, windmilling' },
  { id: 'crowd', name: 'Ten carrots on the new kid', worth: 1.5, hint: 'Forget the fight. Look at who is watching', test: both(kid, q => q.mode === 'watch'), caption: 'The crowd goes mild' },
  { id: 'foodfight', name: 'Food fight', worth: 2, hint: 'One carrot. One student. History', test: both(kid, (q, s) => s.foodfight > 0 && q.y < 1), caption: 'Lunch, airborne' },
  { id: 'gorStands', name: 'Gorlock. Stands.', worth: 2, hint: 'Make a Gorlock stand up. Then do not be there', test: both(gorlock, q => q.mode === 'chase' && !q.ride), caption: 'Gorlock, using his legs for evil' },
  { id: 'buff', name: 'Leg day', worth: 1.5, hint: 'Super Buff, at full gallop', test: both(is('buff'), q => q.mode === 'chase'), caption: 'Super Buff, nine eggs in' },
  { id: 'officer', name: 'VERY detained', worth: 1.5, hint: 'The Resource Officer, chasing a photographer', test: both(is('officer'), q => q.mode === 'chase'), caption: 'The Resource Officer, losing' },
  { id: 'vpRun', name: 'She is SWEATING', worth: 2, hint: 'Dr. Cat, running in her own hallway', test: both(vp, q => q.mode === 'chase'), caption: 'Dr. Cat, running in the halls' },
  { id: 'yell', name: 'Mid-yell', worth: 1, hint: 'Any teacher, chasing you', test: both(staff, q => q.mode === 'chase'), caption: q => `${q.name}, mid-yell` },
];
// Not in the album, but still a picture of something
const dull = q => q.ride === 'cart' ? [0.7, `${q.name}, late for a spill`] : q.ride === 'chair' ? [0.7, `${q.name}, commuting`] : q.type === 'vp' ? [0.7, 'Dr. Cat, unaware'] : q.staff ? [0, `${q.name}, standing there`] : [0, `${q.name}, blinking`];

// ---- The camera ----
export const FRAME = 0.8;  // how much of the screen's height the picture takes up
export const FLASH = 12;   // seconds the flash takes to charge
export const maxZoom = sim => sim.gear.has('zoom') ? 6 : 3;
export const halfAngle = zoom => Math.atan(Math.tan(37 * Math.PI / 180) / zoom); // half the up-and-down angle of view
export const frameWidth = aspect => Math.min(0.92, FRAME * 4 / 3 / aspect);       // 4:3, as a share of the screen's width
export function putAway(sim) { sim.phone.open = sim.phone.camera = false; }
export function raise(sim) { sim.phone.open = false; sim.phone.camera = true; sim.phone.zoom = 1; sim.clickIn = 0.25; sim.emit('camera', true); }
export function zoom(sim, by) { if (sim.phone.camera) sim.phone.zoom = Math.max(1, Math.min(maxZoom(sim), sim.phone.zoom * by)); }
export function stepCamera(sim, dt, pressed) {
  sim.flashIn = Math.max(0, sim.flashIn - dt);
  if (pressed.has('Equal') || pressed.has('NumpadAdd')) zoom(sim, 1.3);
  if (pressed.has('Minus') || pressed.has('NumpadSubtract')) zoom(sim, 1 / 1.3);
  if (!pressed.has('KeyF') || sim.player.hiding) return;
  if (!sim.phone.has) sim.emit('toast', 'Dr. Cat has your phone'); else if (sim.phone.camera) { putAway(sim); sim.emit('camera', false); } else raise(sim);
}

const LYING = ['trip', 'flat'];
// Where somebody is in the picture: x and y from -1 to 1 across the frame, h as a share of its height. null if they are not in it
function place(sim, q) {
  const p = sim.player, big = q.look?.build === 'huge' ? 1.32 : q.look?.build === 'buff' ? 1.14 : 1, lying = LYING.includes(q.fall);
  const tall = (lying ? 0.7 : q.fall === 'slam' || q.ride === 'chair' ? 1.35 : 1.85) * big, wide = (lying ? 1.7 : q.ride ? 1.3 : 0.8) * big;
  const dx = q.pos.x - p.pos.x, dz = q.pos.z - p.pos.z, dy = q.y + (q.lift || 0) + tall / 2 - p.y - p.eye;
  const s = Math.sin(p.yaw), c = Math.cos(p.yaw), flat = -s * dx - c * dz, side = c * dx - s * dz, cp = Math.cos(p.pitch), sp = Math.sin(p.pitch);
  const deep = flat * cp + dy * sp, up = dy * cp - flat * sp; if (deep < 0.4 || deep > 60) return null;
  const t = Math.tan(halfAngle(sim.phone.zoom)) * deep, x = side / (t * sim.aspect) / frameWidth(sim.aspect), y = up / t / FRAME;
  return Math.abs(x) > 1 || Math.abs(y) > 1.15 ? null : { x, y, h: tall / 2 / t / FRAME, w: wide / 2 / (t * sim.aspect) / frameWidth(sim.aspect) };
}
const seen = (sim, q) => { const p = sim.player, y = q.y + (q.lift || 0) + (LYING.includes(q.fall) ? 0.35 : q.fall === 'slam' ? 0.8 : 1.3); return sim.world.physics.sight(p.pos.x, p.y + p.eye, p.pos.z, q.pos.x, y, q.pos.z); };
const clamp = v => Math.max(0, Math.min(1, v));

// What you would get if you pressed the button now
export function finder(sim) {
  const all = []; for (const q of sim.people) { const at = place(sim, q); if (at && seen(sim, q)) all.push({ q, at }); }
  let best = null;
  for (const { q, at } of all) {
    const m = MOMENTS.find(k => k.test(q, sim)), [worth, text] = m ? [m.worth, typeof m.caption === 'function' ? m.caption(q) : m.caption] : dull(q);
    const inside = (c, r) => clamp((Math.min(1, c + r) - Math.max(-1, c - r)) / (2 * r)), whole = inside(at.x, at.w) * inside(at.y, at.h); // how much of them made it into the picture
    const fills = Math.max(at.h, at.w), size = whole * whole * clamp(fills / 0.36) * clamp(2.3 - fills), centre = clamp(1.25 - Math.hypot(at.x, at.y * 0.8)), candid = q.mode !== 'chase' && q.mode !== 'fight' && !(q.alert > 0.2) && !(q.staff && q.canSee(sim.player));
    const extra = Math.min(2, all.length - 1), frame = 0.65 * size + 0.35 * centre, score = 0.7 + worth * 1.4 * frame + (candid && m ? 0.4 : 0) + extra * 0.2;
    if (!best || score > best.score) best = { score, q, at, m, text, size, fills, whole, centre, candid, worth };
  }
  if (!best) return null;
  const { q, at, m, text, size, fills, whole, centre, candid, worth, score } = best, stars = Math.max(1, Math.min(5, Math.round(score)));
  const tip = fills < 0.26 ? sim.phone.zoom < maxZoom(sim) - 0.05 ? 'Too far. Zoom in' : 'Too far. Get closer' : fills > 1.5 ? 'Too close' : whole < 0.85 ? 'They are cut off' : centre < 0.7 ? 'Centre them' : worth < 1 ? 'Wait for something embarrassing' : 'NOW!';
  return { q, box: at, id: m?.id || null, name: m?.name || '', caption: text, stars, candid, size, fresh: !!m && !(m.id in sim.album), tip };
}
export function snap(sim) {
  sim.clickIn = 0.7;
  const f = finder(sim);
  if (sim.gear.has('flash') && sim.flashIn <= 0) flash(sim);
  if (!f) { sim.emit('photo', null); return null; }
  const pic = { id: f.id, name: f.name, caption: f.caption, stars: f.stars, candid: f.candid, fresh: f.fresh, best: !!f.id && f.stars > (sim.album[f.id] || 0) };
  if (pic.best) sim.album[f.id] = f.stars;
  sim.photos.push(pic); if (sim.photos.length > 30) sim.photos.shift();
  sim.emit('photo', pic); sim.story?.photo?.(f.q, pic);
  return pic;
}
// Mr. Yoder's old flash: whoever is chasing you, close and in front, sees nothing but spots
function flash(sim) {
  const p = sim.player, near = sim.staff.filter(q => q.mode === 'chase' && q.stun <= 0 && q.dist(p) < 5.5 && place(sim, q) && seen(sim, q));
  if (!near.length) return;
  sim.flashIn = FLASH;
  for (const q of near) if (q.type === 'officer') sim.emit('shout', { who: q, text: 'These are SUNGLASSES, kid!' }); else q.knock('stumble', 2);
  sim.emit('dazzle', near);
}

// ---- What Mr. Yoder gives you for the collection ----
export const found = sim => Object.keys(sim.album).filter(id => MOMENTS.some(m => m.id === id)).length;
export const REWARDS = [
  { at: 4, gear: 'flash', name: 'Camera flash', text: 'Four of them! Take my old flash. Photograph anybody chasing you, up close, and they will see spots for a week.' },
  { at: 8, gear: 'zoom', name: 'Long lens', text: 'Eight. EIGHT. This lens was going to be my retirement. It zooms twice as far. Go.' },
  { at: 14, gear: 'shutter', name: 'Quick feet', fit: 2, text: 'You ran backwards for some of these, I can tell. That builds character. And calves.' },
  { at: MOMENTS.length, gear: 'golden', name: 'Golden camera', fit: 3, text: 'The full set. I have waited nineteen years. Take the Golden Camera. I am not crying, it is the darkroom.' },
];
export function reward(sim) {
  const r = REWARDS.find(q => !sim.gear.has(q.gear)); if (!r || found(sim) < r.at) return null;
  return { text: r.text, give() { sim.gear.add(r.gear); sim.player.fitness += r.fit || 0; sim.emit('use', r.gear); sim.emit('toast', `${r.name}${r.fit ? '. Athleticism up' : r.gear === 'flash' ? ': take a photo of a chaser to dazzle them' : ': the wheel now zooms to 6x'}`, 5); } };
}
export const nextReward = sim => { const r = REWARDS.find(q => !sim.gear.has(q.gear)), n = found(sim); return r ? `The collection has ${n} different moments. Bring me ${r.at - n} more and there is something in it for you.` : 'The collection is complete. I look at it when I am sad. I was never here.'; };
