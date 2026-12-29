
const RADIUS = 0.35, STAND = 1.6, CROUCH = 0.95;
export const SPEED = { walk: 3.8, sprint: 6.6, crouch: 1.9 };

export class Player {
  constructor(physics, spawn) {
    this.physics = physics;
    this.pos = { x: spawn.x, z: spawn.z }; this.y = spawn.f * 4;
    this.yaw = spawn.yaw; this.pitch = 0; this.vy = 0; this.eye = STAND; this.bob = 0;
    this.hiding = null; this.crouching = false; this.fitness = 0;
    this.stunned = 0; this.slow = 0; this.blind = 0; this.air = false; this.boost = 1; // things done to you, and gear
    this.dash = null; this.safe = 0; this.spin = 0; this.roll = 0; this.shake = 0; // evasion moves
  }
  get floor() { return this.y > 3 ? 1 : 0; }
  // How high up you count as being when you bump into things. In the air it is still the floor below: sailing over a desk
  // and coming down inside it used to push you out through the wall behind
  get feet() { return this.air ? Math.min(this.y, this.physics.ground(this.pos.x, this.pos.z, this.y)) : this.y; }
  look(dx, dy) {
    this.yaw -= dx * 0.0022;
    this.pitch = Math.max(-1.5, Math.min(1.5, this.pitch - dy * 0.0022));
  }
  warp(x, z, f, yaw) {
    if (this.hiding) this.unhide();
    this.pos.x = x; this.pos.z = z; this.y = f * 4; this.yaw = yaw; this.pitch = 0; this.vy = 0; this.dash = null; this.air = false; this.stunned = this.slow = this.blind = 0;
  }
  update(dt, keys, frozen) {
    this.speed = 0;
    this.safe = Math.max(0, this.safe - dt); this.shake = Math.max(0, this.shake - dt);
    this.spin = Math.max(0, this.spin - dt / 0.45); this.roll *= Math.max(0, 1 - dt * 7);
    for (const k of ['stunned', 'slow', 'blind']) this[k] = Math.max(0, this[k] - dt);
    if (this.hiding) return;
    if (this.stunned > 0) frozen = true;
    const a = keys.stick, f = frozen ? 0 : a ? a.f : (keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0), r = frozen ? 0 : a ? a.r : (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0); // stick: any direction, from a touchscreen
    this.crouching = !frozen && !!keys.KeyC;
    const len = Math.hypot(f, r) || 1, fit = (1 + Math.min(0.2, this.fitness * 0.02)) * this.boost * (this.slow > 0 ? 0.6 : 1);
    const speed = fit * (this.crouching ? SPEED.crouch : keys.ShiftLeft || keys.ShiftRight ? SPEED.sprint : SPEED.walk);
    const s = Math.sin(this.yaw), c = Math.cos(this.yaw);
    let vx = (-s * f + c * r) / len * speed, vz = (-c * f - s * r) / len * speed;
    if (this.dash) { vx = this.dash.x; vz = this.dash.z; if ((this.dash.t -= dt) <= 0) this.dash = null; }
    // Small sub-steps, so a slow frame can never push us through a wall
    const v = Math.hypot(vx, vz), steps = Math.max(1, Math.ceil(v * dt / 0.15));
    for (let i = 0; i < steps; i++) {
      this.pos.x += vx * dt / steps; this.pos.z += vz * dt / steps;
      this.physics.resolve(this.pos, this.feet, RADIUS);
      const g = this.physics.ground(this.pos.x, this.pos.z, this.y);
      if (this.air) { // launched
        this.vy -= 14 * dt / steps; this.y += this.vy * dt / steps;
        if (this.y <= g && this.vy < 0) { this.y = g; this.vy = 0; this.air = false; this.shake = 0.5; }
      } else if (g >= this.y - 0.25) { this.y = g; this.vy = 0; }
      else { this.vy -= 18 * dt / steps; this.y = Math.max(g, this.y + this.vy * dt / steps); }
    }
    this.eye += ((this.crouching ? CROUCH : STAND) - this.eye) * Math.min(1, dt * 12);
    if (f || r) { this.speed = speed; this.bob += speed * dt * 2.2; } else this.bob = 0;
  }
  hide(spot) {
    this.before = { x: this.pos.x, z: this.pos.z, eye: this.eye };
    this.hiding = spot; this.pos.x = spot.x; this.pos.z = spot.z; this.eye = spot.eye; this.speed = 0;
    const [dx, dz] = spot.look;
    this.yaw = Math.atan2(-dx, -dz); this.pitch = 0;
  }
  unhide() {
    this.pos.x = this.before.x; this.pos.z = this.before.z; this.eye = this.before.eye; this.hiding = null;
  }
  place(camera) {
    const j = this.shake * 0.25;
    camera.position.set(this.pos.x + (Math.random() - 0.5) * j, this.y + this.eye + Math.sin(this.bob) * 0.035 + (Math.random() - 0.5) * j, this.pos.z);
    camera.rotation.set(this.pitch, this.yaw + this.spin * Math.PI * 2, this.roll);
  }
}
