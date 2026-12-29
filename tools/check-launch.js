// Gorlock launches you all over the school, and you never come out the other side of a wall. Run: npm test
import { Sim } from '../src/sim.js';
import { SPAWN } from '../src/layout.js';
const s = new Sim({ spawn: SPAWN.full }), P = s.world.physics, p = s.player, nodes = s.nav.nodes.filter((_, i) => i % 97 === 0), idle = {};
for (const F of P.frames) for (const list of F.grid.values()) for (const c of list) if (c.glass) c.glass = false; // for this check a window counts as wall all the way up
let flights = 0; const through = [], stuck = [];
for (const [i, n] of nodes.entries()) for (let k = 0; k < 5; k++) {
  const a = (k + (i % 6) / 6) * Math.PI / 3, f = n.y > 3 ? 1 : 0; if (Math.abs(n.y - f * 4) > 0.1) continue;
  p.warp(n.x, n.z, f, 0); p.dash = { x: Math.sin(a) * 11, z: Math.cos(a) * 11, t: 0.6 }; p.vy = 5.5; p.air = true; flights++;
  for (let t = 0; t < 30; t++) { const x = p.pos.x, z = p.pos.z; p.update(1 / 30, idle, false); if (!P.sight(x, f * 4 + 3, z, p.pos.x, f * 4 + 3, p.pos.z)) { through.push(`${n.room?.id || 'hall'} (${n.x.toFixed(0)}, ${n.z.toFixed(0)}, floor ${f + 1})`); break; } }
  if (P.hits(p.pos.x, p.pos.z, p.y, 0.3)) stuck.push(n.room?.id);
}
console.log(`${through.length ? 'FAIL' : 'ok  '} ${flights} launches, ${through.length} through a wall ${[...new Set(through)].slice(0, 6).join(', ')}`);
console.log(`${stuck.length ? 'FAIL' : 'ok  '} ${stuck.length} end up inside something`);
process.exit(through.length || stuck.length ? 1 : 0);
