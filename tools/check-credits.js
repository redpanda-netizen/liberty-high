// The credits: everybody is in them, and nobody (nor the camera) runs through a wall. Run: npm test
import { Sim } from '../src/sim.js';
import { SPAWN } from '../src/layout.js';
import { SHOTS, LENGTH, shotAt, stage, glide } from '../src/credits.js';
let failed = 0; const ok = (c, m) => { if (!c) failed++; console.log(`${c ? 'ok  ' : 'FAIL'} ${m}`); };
const P = new Sim({ spawn: SPAWN.full }).world.physics, big = SHOTS.map(s => s.big).join();
ok(['John Zaleski', 'Arjun Randhawa', 'Nick Sharma', 'Paxton Longoria'].every(n => big.includes(n)), 'all four names are in it');
const hits = [], on = {};
for (let t = 0; t < LENGTH; t += 0.1) {
  const { i, s, t: at, k, c, kc, j } = shotAt(t), S = stage(s), y = S.f * 4, [a, up, b] = glide(c, kc), cam = S.at(a, b, at);
  if (P.solidAt(cam.x, y + up, cam.z)) hits.push(`camera ${j + 1} in shot ${i + 1}`);
  for (const [id, side, ahead] of s.who) { (on[id] ||= new Set()).add(i); const q = S.at(side, ahead, at); if (P.hits(q.x, q.z, y, 0.25)) hits.push(`${id} in shot ${i + 1}`); else if (Math.abs(P.ground(q.x, q.z, y) - y) > 0.1) hits.push(`${id} off the floor in shot ${i + 1}`); }
}
ok(!hits.length, `nobody runs through anything ${[...new Set(hits)].slice(0, 8).join(' | ')}`);
ok(SHOTS.some(s => s.lamp && s.big === 'Dr. Cat' && /thanks/.test(s.small)), 'Dr. Cat gets a special thank you');
ok(['john', 'arjun', 'nick', 'paxton'].every(n => on[n]?.size >= 3), 'each of them is in at least three shots');
ok(shotAt(LENGTH - 0.01) && !shotAt(LENGTH) && LENGTH < 60, `it ends, after ${LENGTH} s`);
process.exit(failed ? 1 : 0);
