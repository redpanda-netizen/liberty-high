// Touchscreen: the stick, and that no text tells a touch player to press a key. Run: npm test
import { readFileSync } from 'node:fs';
import { inTouch, buttonFor, steer, hold } from '../src/touch.js';
import { Player } from '../src/player.js';
let failed = 0;
const ok = (c, m) => { if (!c) failed++; console.log(`${c ? 'ok  ' : 'FAIL'} ${m}`); };

const read = f => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8');
const files = ['story.js', 'days.js', 'campus.js', 'minigames.js', 'photo.js', 'sim.js', 'maps/square.js'];
const KEYS = /\bpress(?! forward)\b|\bclick\b|mouse|\bwheel\b|\bSpace\b|\b[A-Z]: [a-z]|\b(Hold|key) [A-Z0-9]\b|\b[1-8] (juke|hit-stick|spin)\b/i;
let named = 0; const left = [];
for (const f of files) for (const m of read(f).matchAll(/'((?:[^'\\\n]|\\.)*)'|`([^`\n]*)`/g)) {
  const s = (m[1] ?? m[2]).replace(/\$\{[^}]*\}/g, 'this'); if (!/ /.test(s) || !KEYS.test(s) || /[;=]|\*click\*/.test(s)) continue;
  named++; if (KEYS.test(inTouch(s))) left.push(`${f}: ${inTouch(s)}`);
}
ok(named > 15 && !left.length, `${named} texts name a key, and each has a touch version ${left.join(' | ')}`);
ok(buttonFor('Press E to open') === 'Open' && buttonFor('Locked. Nick might have a key') === null, 'doors make a button, locked ones only a message');

ok(steer(3, 3) === null, 'a resting thumb does nothing');
const go = (dx, dy) => { const keys = {}, p = new Player({ resolve() { }, ground: () => 0 }, { x: 0, z: 0, f: 0, yaw: 0 }); hold(keys, steer(dx, dy)); for (let i = 0; i < 30; i++) p.update(1 / 30, keys, false); return { x: p.pos.x, z: p.pos.z, far: Math.hypot(p.pos.x, p.pos.z), keys }; };
const up = go(0, -40), out = go(0, -90), slant = go(15, -40), side = go(-40, 0);
ok(up.z < -3 && Math.abs(up.x) < 0.01 && Math.abs(up.far - 3.8) < 0.1, 'stick forward walks forward');
ok(Math.abs(out.far - 6.6) < 0.1, 'stick all the way out sprints');
ok(Math.abs(slant.x / -slant.z - 15 / 40) < 0.01, 'the stick goes any direction, not just eight');
ok(side.keys.KeyA && !side.keys.KeyD, 'a juke goes the way the stick leans');
const keys = {}; hold(keys, steer(0, -90)); hold(keys, null);
ok(!keys.stick && !Object.values(keys).some(Boolean), 'letting go stops');
process.exit(failed ? 1 : 0);
