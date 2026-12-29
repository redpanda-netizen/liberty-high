// Runs every check a few at a time. Run: npm test
import { spawn } from 'node:child_process';
import { availableParallelism } from 'node:os';
const maps = ['square'];
const parts = ['check-week.js staff', 'check-week.js crowds', 'check-week.js clock', 'check-week.js items', 'check-week.js day 5 2 1', 'check-week.js day 5 2 11', 'check-game.js rules', 'check-game.js caught', 'check-game.js monday 2 1', 'check-game.js monday 2 11',
  'check-week.js day 2 2 1', 'check-week.js day 3 2 1', 'check-week.js day 4 2 1', 'check-map.js', 'check-moments.js sneak', 'check-moments.js free', 'check-moments.js rest', 'check-fights.js', 'check-rollers.js', 'check-photos.js', 'check-touch.js', 'check-credits.js', 'check-launch.js'];
const jobs = [...maps.flatMap(m => parts.map(p => [m, p]))];
const dir = new URL('.', import.meta.url).pathname, bad = [];
const worker = async () => {
  for (let next; (next = jobs.shift());) {
    const [map, job] = next;
    let out = '';
    const code = await new Promise(done => { const [file, ...args] = job.split(' '), c = spawn(process.execPath, [dir + file, ...args], { env: { ...process.env, MAP: map } }); c.stdout.on('data', d => { out += d; }); c.stderr.on('data', d => { out += d; }); c.on('close', done); });
    console.log(`${code ? 'FAIL' : 'ok  '} ${map}: ${job}`);
    if (code) { bad.push(`${map}: ${job}`); console.log(out); }
  }
};
await Promise.all(Array.from({ length: Math.min(4, Math.max(1, availableParallelism())) }, worker));
console.log(bad.length ? `\n${bad.length} part(s) failed: ${bad.join(', ')}` : '\nAll checks passed');
process.exit(bad.length ? 1 : 0);
