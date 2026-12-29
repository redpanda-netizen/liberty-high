// The credits: slow-motion shots of everybody running for it, a name on each, cut to the beat. SHOTS is the whole film.
import * as THREE from 'three';
import { HEROES } from './people.js';
import { ARJUN, NICK, PAXTON } from './campus.js';
import { VP_LOOK } from './story.js';
import { staffLook } from './sim.js';
import { SCHOOL, CAMERA } from './layout.js';

const BAR = 2.5;                 // seconds in a bar of the credits song: see SONGS in audio.js
const SLOW = 0.3, PACE = 6.4;    // how slowly time runs, and how fast they would be running
const LOOKS = { john: HEROES.boy, arjun: ARJUN, nick: NICK, paxton: PAXTON, cat: VP_LOOK, karen: staffLook('karen'), teacher: staffLook('average', 2), buff: staffLook('buff'), janitor: staffLook('janitor'), gorlock: staffLook('gorlock') };
const RIDES = { janitor: 'cart', gorlock: 'chair' }, RUNNERS = ['john', 'arjun', 'nick', 'paxton'];

// Places are metres [to their right, ahead of them]; the camera is [right, up, ahead], moving from one spot to the other
const four = [['john', -0.35, 0.5], ['arjun', 0.65, 0], ['nick', -0.9, -0.3], ['paxton', 1, -0.7]];
export const SHOTS = [
  { at: 0, small: 'Monday to Friday', big: SCHOOL, tint: '#d8344a', who: [...four, ['cat', 0.1, -3], ['karen', -1.05, -3.6], ['buff', 1.05, -4]], from: [-0.9, 0.7, 5.2], to: [0.7, 1.1, 3.9], look: [0, 0.85, 0], fov: 46, roll: 0.05 },
  { at: 1, small: 'Created by', big: 'John Zaleski', tint: '#e04848', who: [['john', 0.35, 0], ['cat', -0.75, -2.1], ['teacher', 1.05, -3.2]], from: [0.9, 0.55, 3.9], to: [-0.1, 0.9, 3.15], look: [-0.15, 0.8, 0], fov: 50, roll: -0.09 },
  { at: 2, small: 'Featuring', big: 'Arjun Randhawa', tint: '#2fc0a0', carrots: true, right: true, who: [['arjun', -0.35, 0], ['karen', 0.8, -2], ['teacher', -1.05, -2.8]], from: [-1.2, 1.7, 3.88], to: [-0.2, 1.4, 3.26], look: [0.2, 0.8, 0], fov: 50, roll: 0.09 },
  { at: 1, back: true, small: 'Featuring', big: 'Nick Sharma', tint: '#8a5ad8', who: [['nick', 0.4, 0], ['buff', -0.7, -2.2]], from: [1.5, 1, 2.94], to: [0.7, 1.2, 3.72], look: [-0.1, 0.8, -0.2], fov: 48, roll: -0.07 },
  { at: 0, back: true, small: 'Featuring', big: 'Paxton Longoria', tint: '#e0883a', right: true, who: [['paxton', -0.4, 0], ['janitor', 0.7, -2.6]], from: [-0.5, 0.6, 4.19], to: [-1.1, 1, 3.1], look: [0.15, 0.8, -0.2], fov: 50, roll: 0.08 },
  { at: 2, back: true, small: 'Also chasing them', big: 'The Staff', tint: '#3a8ad8', fly: 'teacher', who: [['john', 0.7, 0], ['teacher', -0.75, -0.9], ['gorlock', -0.3, -3], ['cat', 1.05, -3.4]], from: [0.3, 0.8, 4.84], to: [-0.5, 1.1, 3.96], look: [0, 0.85, 0], fov: 48, roll: -0.06 },
  { at: 2, bars: 3, small: SCHOOL, big: 'Thanks for playing', tint: '#ffb020', who: [...four, ['gorlock', 0, -3.4], ['cat', -0.9, -4], ['janitor', 0.8, -4.4]], from: [0.8, 1.7, 3.3], to: [-0.4, 1.2, 5.4], look: [0, 0.85, -0.4], fov: 48, roll: 0.03 },
];
export const lasts = s => (s.bars || 2) * BAR;
export const LENGTH = SHOTS.reduce((n, s) => n + lasts(s), 0);
// Which shot is on at t seconds, and how far into it. null: the end
export function shotAt(t) { for (const [i, s] of SHOTS.entries()) { const n = lasts(s); if (t < n) return { i, s, t, k: t / n }; t -= n; } return null; }
// Metres to the right and ahead, on the stretch of hall this shot uses, t seconds in
export function stage(s) {
  const c = CAMERA.credits[s.at], yaw = c.yaw + (s.back ? Math.PI : 0), fx = -Math.sin(yaw), fz = -Math.cos(yaw), start = s.back ? c.run : 0;
  const x0 = c.x - Math.sin(c.yaw) * start, z0 = c.z - Math.cos(c.yaw) * start;
  return { f: c.f, yaw, at: (side, ahead, t) => { const a = ahead + t * PACE * SLOW; return { x: x0 + fx * a - fz * side, z: z0 + fz * a + fx * side }; } };
}
const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
// Straight in fast, then drifting, like a poster sliding past
export const glide = (s, k) => mix(s.from, s.to, 0.35 * (1 - (1 - Math.min(1, k * 7)) ** 3) + 0.65 * k);

export function createCredits({ scene, view, Model, makeCarrot }) {
  const cam = view.camera, group = new THREE.Group(), cast = {}, aim = new THREE.Vector3(); scene.add(group);
  for (const [id, look] of Object.entries(LOOKS)) { const m = new Model(look, view.mats); m.focus(true); group.add(m.root); cast[id] = { m, p: { pos: { x: 0, z: 0 }, y: 0, yaw: 0, ride: RIDES[id] || null, mode: RUNNERS.includes(id) ? 'stand' : 'chase' } }; }
  const carrots = Array.from({ length: 7 }, () => { const m = makeCarrot(view.mats); group.add(m); return m; });
  let last = 0;
  return {
    // Draws the moment t seconds in. Returns the shot, or null when it is over
    show(t) {
      const now = shotAt(t); if (!now) return null;
      const { s, k } = now, S = stage(s), y = S.f * 4, dt = Math.max(0, Math.min(0.1, t - last)) * SLOW; last = t;
      for (const [id, c] of Object.entries(cast)) {
        const spot = s.who.find(w => w[0] === id); c.m.root.visible = !!spot; if (!spot) continue;
        const flying = s.fly === id, p = c.p, chaser = p.mode === 'chase';
        Object.assign(p.pos, S.at(spot[1], spot[2] + (flying ? k * 1.4 : chaser ? k * 0.5 : 0), now.t)); p.y = y; p.yaw = S.yaw + (flying ? Math.PI : 0); p.moving = flying ? 0 : PACE;
        p.fall = flying ? 'fly' : null; p.fly = flying ? { t: 0.1 + k * 0.5, time: 1 } : null; p.lift = flying ? 0.25 + Math.sin(k * Math.PI) * 0.35 : 0; p.stunt = id === 'gorlock';
        c.m.update(p, dt, 0);
      }
      carrots.forEach((m, i) => { m.visible = !!s.carrots; const q = S.at((i * 0.83) % 2.6 - 1.2, -2.2 + ((i * 0.61) % 1.6) + k * 2.6, now.t); m.position.set(q.x, y + 1.1 + (i * 0.37) % 1 + Math.sin(k * 3) * 0.2, q.z); m.rotation.set(k * 5 + i, i, k * 3); });
      const [a, up, b] = glide(s, k), eye = S.at(a, b, now.t), to = S.at(s.look[0], s.look[2], now.t);
      cam.position.set(eye.x, y + up, eye.z); cam.lookAt(aim.set(to.x, y + s.look[1], to.z)); cam.rotateZ(s.roll);
      if (cam.fov !== s.fov) { cam.fov = s.fov; cam.updateProjectionMatrix(); }
      return now;
    },
    end() { for (const c of Object.values(cast)) c.m.dispose(); group.traverse(o => o.geometry?.dispose()); scene.remove(group); },
  };
}
