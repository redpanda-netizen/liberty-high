// The credits: slow-motion shots of everybody running for it, a name on each, cut to the beat. SHOTS is the whole film.
import * as THREE from 'three';
import { HEROES } from './people.js';
import { ARJUN, NICK, PAXTON } from './campus.js';
import { VP_LOOK } from './story.js';
import { staffLook } from './sim.js';
import { SCHOOL, CAMERA, OUTSIDE } from './layout.js';

const BAR = 2.5;                 // seconds in a bar of the credits song: see SONGS in audio.js
const SLOW = 0.3, PACE = 6.4;    // how slowly time runs, and how fast they would be running
const LOOKS = { john: HEROES.boy, arjun: ARJUN, nick: NICK, paxton: PAXTON, cat: VP_LOOK, karen: staffLook('karen'), teacher: staffLook('average', 2), buff: staffLook('buff'), janitor: staffLook('janitor'), gorlock: staffLook('gorlock') };
const RIDES = { janitor: 'cart', gorlock: 'chair' }, RUNNERS = ['john', 'arjun', 'nick', 'paxton'];

// Places are metres [to their right, ahead of them]. After those, how somebody acts as the shot goes by (k: 0 to 1).
// Each shot has a camera for every part of it, changing on the beat. Cameras are [right, up, ahead], moving from one spot to the other
const four = [['john', -0.3, 0.5], ['arjun', 0.65, 0], ['nick', -0.9, -0.3], ['paxton', 1, -0.7]];
const shoot = (from, to, look, fov, roll = 0) => ({ from, to, look, fov, roll });
const trips = at => k => k > at ? { fall: 'trip', slip: (k - at) * 3 } : null, reels = at => k => k > at ? { fall: 'stumble', slip: (k - at) * 1.5 } : null, swings = k => (k * 4 % 1 < 0.55 ? { wind: 1, swing: 'punch' } : null), cheers = () => ({ mode: 'watch' });
export const SHOTS = [
  { at: 0, cut: 'flash', small: 'Monday to Friday', big: SCHOOL, tint: '#d8344a', who: [...four, ['cat', 0.1, -3], ['karen', -1.05, -3.6], ['buff', 1.05, -4]], cams: [
    shoot([-0.9, 0.7, 5.2], [-0.2, 0.9, 4.5], [0, 0.85, 0], 46, 0.05), shoot([1.6, 0.35, 4.2], [1.7, 0.5, 2.2], [-0.2, 0.95, -0.4], 58, -0.08)] },
  { at: 1, cut: 'wipe', small: 'Created by', big: 'John Zaleski', tint: '#e04848', who: [['john', 0.35, 0], ['cat', -0.75, -2.1], ['teacher', 1.05, -3.2, reels(0.55)]], cams: [
    shoot([0.9, 0.55, 3.9], [0.3, 0.8, 3.4], [-0.15, 0.8, 0], 50, -0.09), shoot([-0.2, 2.1, -4.7], [0.1, 1.7, -3.9], [0.1, 0.9, 0.6], 54, 0.07)] },
  { at: 2, cut: 'stripes', small: 'Featuring', big: 'Arjun Randhawa', tint: '#2fc0a0', carrots: true, right: true, who: [['arjun', -0.35, 0], ['karen', 0.8, -2, trips(0.6)], ['teacher', -1.05, -2.8]], cams: [
    shoot([1.8, 1.1, 1.7], [1.7, 1.2, 0.7], [-0.4, 0.95, -0.3], 62, -0.05), shoot([-1.2, 1.7, 3.9], [-0.2, 1.4, 3.3], [0.2, 0.8, 0], 50, 0.09)] },
  { at: 1, back: true, cut: 'iris', small: 'Featuring', big: 'Nick Sharma', tint: '#8a5ad8', who: [['nick', 0.4, 0], ['buff', -0.7, -1.9, swings]], cams: [
    shoot([-0.9, 0.35, 3.4], [-0.85, 0.45, 2.4], [0.2, 0.95, -0.3], 56, 0.1), shoot([1.5, 1, 2.9], [0.7, 1.2, 3.7], [-0.1, 0.8, -0.2], 48, -0.07)] },
  { at: 0, back: true, cut: 'wipe', small: 'Featuring', big: 'Paxton Longoria', tint: '#e0883a', right: true, who: [['paxton', -0.4, 0], ['janitor', 0.7, -2.6]], cams: [
    shoot([0.1, 1.9, -5], [0.2, 1.7, -4.4], [0, 0.9, 0.5], 52, -0.06), shoot([-0.5, 0.6, 4.1], [-1.1, 1, 3.2], [0.15, 0.8, -0.2], 50, 0.08)] },
  { at: 2, back: true, cut: 'stripes', small: 'Also chasing them', big: 'The Staff', tint: '#3a8ad8', fly: 'teacher', who: [['john', 0.7, 0], ['teacher', -0.75, -0.9], ['gorlock', -0.3, -3], ['cat', 0.95, -3.4]], cams: [
    shoot([0.3, 0.8, 4.8], [-0.1, 1, 4.4], [0, 0.85, 0], 48, -0.06), shoot([-0.3, 1.5, 2.6], [0.1, 1.7, 1.6], [0.1, 0.9, -2.6], 60, 0.1)] },
  { at: 'front', still: true, lamp: true, cut: 'iris', small: 'Special thanks to', big: 'Dr. Cat', tint: '#1f9a78', who: [['cat', 0, 0], ['john', -1.9, 0.5, cheers], ['arjun', 1.8, 0.7, cheers], ['nick', -2.9, -0.4, cheers], ['paxton', 2.8, -0.3, cheers]], cams: [
    shoot([-3.6, 2.5, 3.9], [-2.7, 2.8, 3.3], [0, 2.75, -0.1], 52, 0.06), shoot([1.6, 0.9, 8.6], [-0.4, 1.3, 7.6], [0, 1.75, 0], 48, -0.03)] },
  { at: 'lawn', bars: 3, cut: 'flash', small: SCHOOL, big: 'Thanks for playing', tint: '#ffb020', who: [...four, ['gorlock', 0, -3.6], ['cat', -1.2, -4.2], ['janitor', 1.2, -5]], cams: [
    shoot([5.4, 1.2, 2.2], [5.2, 1.3, -0.4], [0, 1, -1.4], 54, 0.04), shoot([1.9, 0.4, 5.4], [2.1, 0.6, 1.4], [0, 1, -0.8], 56, -0.08), shoot([0.9, 1.7, 4.2], [-0.4, 1.4, 6.4], [0, 0.85, -0.6], 48, 0.03)] },
];
export const lasts = s => (s.bars || 2) * BAR;
export const LENGTH = SHOTS.reduce((n, s) => n + lasts(s), 0);
// Which shot is on at t seconds, how far into it, and which camera (c, with kc: how far into that). null: the end
export function shotAt(t) { for (const [i, s] of SHOTS.entries()) { const n = lasts(s); if (t < n) { const k = t / n, a = k * s.cams.length, j = Math.floor(a); return { i, s, t, k, j, c: s.cams[j], kc: a - j, left: n - t }; } t -= n; } return null; }
// In front of the school, on the grass: standing by the door, or running past the front
const [px, pz, qx] = OUTSIDE.path, OUT = { front: { f: 0, y: -0.25, x: (px + qx) / 2 - 6, z: pz + 9, yaw: Math.PI, run: 0 }, lawn: { f: 0, y: -0.25, x: (px + qx) / 2 - 12, z: pz + 7, yaw: -Math.PI / 2, run: 24 } };
// Metres to the right and ahead, on the stretch this shot uses, t seconds in
export function stage(s) {
  const c = OUT[s.at] || CAMERA.credits[s.at], yaw = c.yaw + (s.back ? Math.PI : 0), fx = -Math.sin(yaw), fz = -Math.cos(yaw), start = s.back ? c.run : 0;
  const x0 = c.x - Math.sin(c.yaw) * start, z0 = c.z - Math.cos(c.yaw) * start;
  return { f: c.f, y: c.y ?? c.f * 4, yaw, at: (side, ahead, t) => { const a = ahead + (s.still ? 0 : t * PACE * SLOW); return { x: x0 + fx * a - fz * side, z: z0 + fz * a + fx * side }; } };
}
const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
// Straight in fast, then drifting, like a poster sliding past
export const glide = (c, k) => mix(c.from, c.to, 0.35 * (1 - (1 - Math.min(1, k * 7)) ** 3) + 0.65 * k);

// A lamp post with an arm, and one very stretched pair of polka-dot bloomers to hang from it
const HOOK = { up: 4.05, back: -0.35 };
function lampPost() {
  const g = new THREE.Group(), part = (w, h, d, x, y, z, color, to = g) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color })); m.position.set(x, y, z); to.add(m); return m; };
  part(0.5, 0.3, 0.5, 0, 0.15, -1.1, 0x2a3248); part(0.16, 4.6, 0.16, 0, 2.3, -1.1, 0x3a4560); part(0.12, 0.12, 1.3, 0, 4.55, -0.55, 0x3a4560); part(0.5, 0.16, 0.5, 0, 4.42, 0.1, 0x2a3248); part(0.36, 0.2, 0.36, 0, 4.26, 0.1, 0xfff2b0);
  part(0.07, 0.5, 0.07, 0, 4.3, HOOK.back, 0x2a3248); part(0.07, 0.07, 0.2, 0, 4.05, HOOK.back + 0.06, 0x2a3248);
  const cloth = new THREE.Group(); g.add(cloth); part(0.4, 1, 0.05, 0, 0, 0, 0xffffff, cloth); // one unit long: stretched to fit
  for (let i = 0; i < 7; i++) part(0.09, 0.05, 0.07, (i % 2 ? 0.1 : -0.1), -0.42 + i * 0.13, 0, 0xff5fae, cloth);
  part(0.46, 0.06, 0.09, 0, 0.5, 0, 0xffe14d, cloth);
  return { g, cloth };
}

const UP = new THREE.Vector3(0, 1, 0);
export function createCredits({ scene, view, Model, makeCarrot }) {
  const cam = view.camera, group = new THREE.Group(), cast = {}, aim = new THREE.Vector3(); scene.add(group);
  for (const [id, look] of Object.entries(LOOKS)) { const m = new Model(look, view.mats); m.focus(true); group.add(m.root); cast[id] = { m, p: { pos: { x: 0, z: 0 }, y: 0, yaw: 0, ride: RIDES[id] || null, mode: RUNNERS.includes(id) ? 'stand' : 'chase' } }; }
  const carrots = Array.from({ length: 7 }, () => { const m = makeCarrot(view.mats); group.add(m); return m; });
  const lamp = lampPost(), hook = new THREE.Vector3(), waist = new THREE.Vector3(); group.add(lamp.g);
  let last = 0;
  return {
    // Draws the moment t seconds in. Returns the shot, or null when it is over
    show(t) {
      const now = shotAt(t); if (!now) return null;
      const { s, k, c, kc } = now, S = stage(s), y = S.y, dt = Math.max(0, Math.min(0.1, t - last)) * SLOW; last = t;
      for (const [id, a] of Object.entries(cast)) {
        const spot = s.who.find(w => w[0] === id); a.m.root.visible = !!spot; if (!spot) continue;
        const act = spot[3]?.(k) || {}, flying = s.fly === id, dangles = s.lamp && id === 'cat', p = a.p, chaser = !RUNNERS.includes(id);
        Object.assign(p.pos, S.at(spot[1], spot[2] + (flying ? k * 1.4 : chaser && !s.still ? k * 0.5 - (act.slip || 0) : 0), now.t)); p.y = y; p.yaw = S.yaw + (flying ? Math.PI : 0); p.moving = flying || s.still ? 0 : PACE;
        p.mode = act.mode || (chaser ? 'chase' : 'stand'); p.wind = act.wind || 0; p.swing = act.swing; p.path = null; p.stunt = id === 'gorlock';
        p.fall = flying ? 'fly' : dangles ? 'stumble' : act.fall || null; p.fly = flying ? { t: 0.1 + k * 0.5, time: 1 } : null; p.lift = flying ? 0.25 + Math.sin(k * Math.PI) * 0.35 : dangles ? 1.65 + Math.sin(t * 5) * 0.06 : 0; // bouncing on the elastic
        a.m.update(p, dt, 0); a.m.shadow.visible = !dangles && !flying;
      }
      lamp.g.visible = !!s.lamp;
      if (s.lamp) { // the bloomers reach from the back of her waist to the hook
        const o = S.at(0, 0, 0); lamp.g.position.set(o.x, y, o.z); hook.set(0, HOOK.up, HOOK.back); lamp.g.updateMatrixWorld(true);
        const tilt = cast.cat.m.tilt; tilt.updateWorldMatrix(true, false); lamp.g.worldToLocal(tilt.localToWorld(waist.set(0, 0.86, 0.17)));
        lamp.cloth.position.copy(hook).add(waist).multiplyScalar(0.5); const reach = waist.distanceTo(hook); lamp.cloth.scale.set(1, reach, 1);
        lamp.cloth.quaternion.setFromUnitVectors(UP, hook.sub(waist).normalize());
      }
      carrots.forEach((m, i) => { m.visible = !!s.carrots; const q = S.at((i * 0.83) % 2.6 - 1.2, -2.2 + ((i * 0.61) % 1.6) + k * 2.6, now.t); m.position.set(q.x, y + 1.1 + (i * 0.37) % 1 + Math.sin(k * 3) * 0.2, q.z); m.rotation.set(k * 5 + i, i, k * 3); });
      const [a, up, b] = glide(c, kc), eye = S.at(a, b, now.t), to = S.at(c.look[0], c.look[2], now.t), part = lasts(s) / s.cams.length;
      cam.position.set(eye.x, y + up, eye.z); cam.lookAt(aim.set(to.x, y + c.look[1], to.z));
      const whip = now.j ? Math.max(0, 1 - kc * part / 0.18) ** 2 : 0, away = now.j < s.cams.length - 1 ? Math.max(0, 1 - (1 - kc) * part / 0.14) ** 2 : 0; cam.rotateY((away - whip) * 0.9); // whip round between cameras
      cam.rotateZ(c.roll);
      if (cam.fov !== c.fov) { cam.fov = c.fov; cam.updateProjectionMatrix(); }
      return now;
    },
    end() { for (const a of Object.values(cast)) a.m.dispose(); group.traverse(o => o.geometry?.dispose()); lamp.g.traverse(o => o.material?.dispose()); scene.remove(group); },
  };
}
