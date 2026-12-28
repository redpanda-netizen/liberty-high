// How everybody moves. They face -z, with their feet at the origin. What they are made of is in classic/people.js
import * as THREE from 'three';

// Everybody moves the same way whichever graphics are in use. build() makes the parts: legs, arms (each with a joint), head, face and faces
export class Figure {
  constructor(look, mats) {
    const L = look; this.look = L; this.near = false; this.axles = [];
    this.root = new THREE.Group(); this.root.rotation.order = 'YXZ'; this.tilt = new THREE.Group(); this.root.add(this.tilt);
    this.build(L, mats);
    this.shadow = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.95), this.shade);
    this.shadow.rotation.x = -Math.PI / 2; this.shadow.position.y = 0.03; this.root.add(this.shadow);
    this.mark = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.5), new THREE.MeshBasicMaterial({ map: this.marks[0], transparent: true, alphaTest: 0.5 }));
    this.mark.position.y = 2.2; this.mark.visible = false; this.root.add(this.mark);
    this.bar = new THREE.Group(); const strip = (c, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.62, z ? 0.06 : 0.1), new THREE.MeshBasicMaterial({ color: c })); m.position.z = z; this.bar.add(m); return m; }; strip(0x1b2350, 0); this.gauge = strip(0x6fe07a, 0.004); this.bar.position.y = 2.02; this.bar.visible = false; this.root.add(this.bar);
    this.size = L.build === 'huge' ? 1.32 : L.build === 'buff' ? 1.14 : L.big ? 1.08 : L.small ? 0.92 : 1; this.root.scale.setScalar(this.size);
    this.phase = Math.random() * 6; this.idle = this.phase * 7; this.lean = 0;
  }
  focus() {}
  // p: a Person from the sim, or anything with { pos, y, yaw }
  update(p, dt, camYaw) {
    this.root.position.set(p.pos.x, p.y + (p.lift || 0), p.pos.z); this.root.rotation.y = p.yaw;
    const v = p.moving || 0, chasing = p.mode === 'chase' && !p.fall;
    this.phase += v * dt * 2.4;
    const swing = Math.sin(this.phase) * Math.min(0.95, v * 0.2);
    this.legs[0].rotation.x = swing; this.legs[1].rotation.x = -swing;
    this.arms[0].rotation.x = chasing ? 1.5 + swing * 0.5 : -swing; this.arms[1].rotation.x = chasing ? 1.5 - swing * 0.5 : swing;
    this.arms[0].rotation.z = this.arms[1].rotation.z = 0;
    // Pratfalls: trip lands face down, slam slides down the wall, stumble windmills
    const goal = p.fall === 'trip' ? -1.5 : p.fall === 'flat' ? 1.5 : p.fall === 'slam' ? 0.25 : 0;
    this.lean += (goal - this.lean) * Math.min(1, dt * 14);
    this.tilt.rotation.set(this.lean, 0, 0); this.tilt.position.y = p.fall === 'trip' || p.fall === 'flat' ? 0.18 : 0;
    if (p.fall === 'slam') { this.tilt.position.y = -0.6; this.legs[0].rotation.x = 1.45; this.legs[1].rotation.x = 1.3; this.arms[0].rotation.z = -0.5; this.arms[1].rotation.z = 0.5; }
    if (p.fall === 'reel') { this.phase += dt * 14; this.tilt.rotation.z = Math.sin(this.phase) * 0.12; this.tilt.rotation.x = 0.45; this.arms[0].rotation.x = this.arms[1].rotation.x = 1.5 + Math.sin(this.phase) * 0.4; } // rocked back on their heels
    if (p.fall === 'stumble') { this.phase += dt * 14; this.tilt.rotation.z = Math.sin(this.phase) * 0.35; this.tilt.rotation.x = -0.5; this.arms[0].rotation.x = this.phase; this.arms[1].rotation.x = this.phase + 2; }
    if (p.fall === 'fly' && p.fly) { // two full somersaults about the middle, limbs everywhere
      const k = p.fly.t / p.fly.time, a = -k * Math.PI * 4 - 0.4; this.phase += dt * 26;
      this.tilt.rotation.set(a, 0, Math.sin(k * 9) * 0.5); this.tilt.position.set(0, 0.95 - 0.95 * Math.cos(a), -0.95 * Math.sin(a)); this.lean = 0;
      [this.arms[0], this.arms[1]].forEach((l, i) => { l.rotation.x = 2.6 + Math.sin(this.phase + i * 2) * 0.7; l.rotation.z = (i ? 1 : -1) * 0.9; });
      this.legs[0].rotation.x = 0.9 * Math.sin(this.phase); this.legs[1].rotation.x = -0.9 * Math.sin(this.phase + 1);
      this.legs[0].rotation.z = -0.5; this.legs[1].rotation.z = 0.5;
      const g = Math.sin(k * Math.PI) * 0.35; this.root.scale.set(this.size * (1 - g * 0.3), this.size * (1 + g), this.size * (1 - g * 0.3)); // cartoon stretch
    } else { this.legs[0].rotation.z = this.legs[1].rotation.z = 0; this.tilt.position.x = this.tilt.position.z = 0; this.root.scale.setScalar(this.size); }
    const brawl = p.mode === 'fight' && !p.fall, cheer = (p.mode === 'watch' && !p.path || p.gloat > 0) && !p.fall, clock = performance.now() / 1000 + this.idle;
    if (brawl) { this.arms[0].rotation.x = 0.95 + Math.sin(clock * 9) * 0.12; this.arms[1].rotation.x = 0.95 - Math.sin(clock * 9) * 0.12; this.arms[0].rotation.z = 0.25; this.arms[1].rotation.z = -0.25; this.tilt.position.y += Math.abs(Math.sin(clock * 7)) * 0.05; }
    if (cheer) { for (const [i, a] of this.arms.entries()) { a.rotation.x = 2.75 + Math.sin(clock * 11 + i * 1.5) * 0.3; a.rotation.z = i ? 0.35 : -0.35; } this.tilt.position.y += Math.abs(Math.sin(clock * 6)) * (p.gloat > 0 ? 0.22 : 0.12); if (p.gloat > 0) this.root.rotation.y += clock * 5; }
    if (this.look.silly && !p.fall && v > 0.1 && !p.ride) { const g = this.look.silly === 'gorlock'; this.tilt.rotation.z = Math.sin(this.phase) * (g ? 0.17 : 0.1); this.tilt.rotation.y = Math.sin(this.phase) * 0.16; if (g) this.tilt.position.y += Math.abs(Math.sin(this.phase)) * 0.07; } // a proud waddle
    const seated = p.ride === 'chair', driving = p.ride === 'cart';
    if (this.chair) this.chair.visible = seated; if (this.cart) this.cart.visible = driving;
    if (seated && !p.fall) { this.tilt.position.y = -0.3; for (const l of this.legs) l.rotation.x = 1.4; this.arms[0].rotation.x = 0.6 + swing; this.arms[1].rotation.x = 0.6 + swing; }
    if (driving && !p.fall) { this.tilt.position.y = 0.2; for (const l of this.legs) l.rotation.x = 0; this.arms[0].rotation.x = 1.1; this.arms[1].rotation.x = 1.1; this.root.rotation.z = Math.sin(this.phase * 0.5) * 0.05; } else this.root.rotation.z = 0;
    // Showing off on the way round: Gorlock pops wheelies, the Janitor takes it on two wheels
    const stunt = p.stunt ? 1 : 0; this.trick = (this.trick || 0) + (stunt - (this.trick || 0)) * Math.min(1, dt * 5);
    this.root.rotation.x = seated ? this.trick * 0.42 : 0; if (driving && !p.fall) this.root.rotation.z += this.trick * 0.2;
    this.shadow.visible = this.trick < 0.05; if (seated || driving) for (const w of this.axles) w.rotation.x -= v * dt / (w.userData.r * this.size);
    // Winding up for a swing: arm back, then through
    if (p.wind > 0) this.arms[1].rotation.x = p.swing === 'taser' || p.swing === 'spray' ? 1.57 : 2.9;
    if (p.swing === 'launch' && p.wind > 0) this.arms[0].rotation.x = 2.9;
    // Knees bend as each leg comes forward, elbows more the faster they go
    const amp = Math.min(1.25, v * 0.27), wild = p.fall === 'fly' || p.fall === 'stumble' || p.fall === 'reel';
    this.legs.forEach((l, i) => { const f = Math.cos(this.phase) * (i ? -1 : 1); l.joint.rotation.x = p.fall === 'slam' ? -0.12 : seated && !p.fall ? -1.35 : driving ? 0 : wild ? -0.7 - 0.5 * Math.sin(this.phase + i * 2) : p.fall ? -0.15 : -0.06 - Math.max(0, f) * amp; });
    this.arms.forEach((l, i) => { l.joint.rotation.x = this.mop && i ? 0 : wild ? 0.5 + 0.4 * Math.sin(this.phase + i) : p.wind > 0 ? 0.25 : brawl ? 1.5 : cheer ? 0.3 : chasing ? 0.3 : p.fall ? 0.2 : 0.14 + Math.min(0.9, v * 0.16); });
    const t = performance.now() / 1000 + this.idle; this.head.rotation.set(p.fall ? 0.15 : chasing ? -0.06 : Math.sin(t * 0.7) * 0.03, p.fall || chasing || p.alert > 0.05 ? 0 : Math.sin(t * 0.45) * 0.22 * (v < 0.3 ? 1 : 0.4), 0);
    if (!p.fall && !seated && !driving) this.tilt.position.y += Math.abs(Math.cos(this.phase)) * Math.min(0.045, v * 0.009) + (v < 0.2 ? Math.sin(t * 1.8) * 0.004 : 0);
    const angry = p.mode === 'chase' || p.alert > 0.5 || p.mode === 'fight' || p.fall === 'fly';
    this.bar.visible = p.hp < p.full && (p.mode === 'fight' || p.mode === 'chase') && !p.asleep; if (this.bar.visible) { const k = Math.max(0.01, p.hp / p.full); this.gauge.scale.x = k; this.gauge.position.x = -0.29 * (1 - k); this.gauge.material.color.set(k > 0.5 ? 0x6fe07a : k > 0.25 ? 0xffd040 : 0xff5050); this.bar.rotation.y = camYaw - p.yaw; }
    this.face.material.map = this.faces[p.asleep ? 2 : angry ? 1 : 0];
    this.mark.visible = !!p.asleep || !p.fall && !!p.staff && (p.mode === 'chase' || p.alert > 0.05);
    this.mark.position.y = p.asleep ? 0.9 + Math.sin(performance.now() / 500) * 0.12 : 2.2;
    this.mark.material.map = this.marks[p.asleep ? 2 : p.mode === 'chase' ? 1 : 0];
    this.mark.rotation.y = camYaw - p.yaw;
  }
  dispose() { for (const t of [...this.faces, ...this.marks]) t.dispose(); }
}
export const HEROES = {
  boy: { shirt: 0xe04848, pants: 0x3a5a9a, hair: 0x6a3a1c, style: 'spiky', skin: 0xf2c09a, backpack: 0x4d8dff },
  girl: { shirt: 0xffc83a, pants: 0x3a5a9a, hair: 0x2a1a20, style: 'long', skin: 0xc88a5a, backpack: 0xd8344a },
};
