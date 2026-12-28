// In-game floor plan (M). Drawn straight from the layout data: one floor above the other, or side by side for a square school.
import { ROOMS, STAIRS, FRAMES, PLAN, toWorld } from './layout.js';

const S = PLAN.scale, SIDE = PLAN.side, PAD = 24, [X0, X1] = PLAN.x, [Z0, Z1] = PLAN.z, W = (X1 - X0) * S, H = (Z1 - Z0) * S, GAP = SIDE ? 30 : 12, TOP = SIDE ? 40 : 8;
const px = (x, f = 0) => PAD + (x - X0) * S + (SIDE ? f * (W + GAP) : 0), py = (f, z) => TOP + (SIDE ? 0 : (1 - f) * (H + GAP)) + (z - Z0) * S; // second floor on top, or to the right
const hex = c => '#' + c.toString(16).padStart(6, '0');

export function drawPlan(canvas, world, player, goal) {
  canvas.width = PAD * 2 + W * (SIDE ? 2 : 1) + (SIDE ? GAP : 0); canvas.height = TOP + H * (SIDE ? 1 : 2) + (SIDE ? 0 : GAP) + 40;
  const g = canvas.getContext('2d'), font = n => { g.font = `bold ${n}px "Courier New", monospace`; };
  // Draw on one part's own grid: turned about the middle of the V, like the building
  const on = (fr, f, fn) => { g.save(); g.translate(px(0, f), py(f, 0)); g.rotate(-FRAMES[fr].a); g.scale(S, S); fn(); g.restore(); };
  g.textBaseline = 'middle'; g.textAlign = 'right'; g.fillStyle = '#ffe14d'; font(26);
  if (SIDE) g.textAlign = 'left';
  for (const f of [1, 0]) g.fillText(f ? 'Second floor' : 'First floor', px(SIDE ? X0 : X1, f), py(f, Z0) + (SIDE ? -18 : 22));
  g.textAlign = 'center';
  for (const r of ROOMS) on(r.fr, r.f, () => {
    const [x0, z0, x1, z1] = r.rect;
    g.fillStyle = r.kind === 'solid' ? '#1b2350' : r.kind === 'void' ? '#2c3a78' : r.staffOnly ? '#ff6b78' : r.kind === 'hall' ? '#fff6dc' : r.kind === 'courtyard' ? '#8ad070' : r.kind === 'stairs' ? '#b8c4e0' : hex(r.color);
    g.fillRect(x0, z0, x1 - x0, z1 - z0);
    if (r.kind === 'balcony') { const [a, b, c, d] = r.floorRect; g.fillStyle = '#2c3a78'; g.fillRect(x0, z0, x1 - x0, z1 - z0); g.fillStyle = '#fff6dc'; g.fillRect(a, b, c - a, d - b); }
  });
  // Walls and doorways from the real colliders
  for (const c of world.colliders) if (!c.door && c.y1 - c.y0 >= 3.7 && !c.glass) on(c.fr, c.y0 >= 4 ? 1 : 0, () => { g.fillStyle = '#1b2350'; g.fillRect(c.x0 - 0.08, c.z0 - 0.08, c.x1 - c.x0 + 0.16, c.z1 - c.z0 + 0.16); });
  for (const c of world.colliders) if (c.glass) on(c.fr, c.y0 >= 4 ? 1 : 0, () => { g.fillStyle = '#4a8ad8'; g.fillRect(c.x0 - 0.08, c.z0 - 0.08, c.x1 - c.x0 + 0.16, c.z1 - c.z0 + 0.16); });
  for (const d of world.doors) on(d.fr, d.f, () => {
    g.fillStyle = d.locked ? '#d8344a' : '#ff9d3d';
    if (d.line === 'x') g.fillRect(d.at - 0.25, d.pos - d.w / 2, 0.5, d.w); else g.fillRect(d.pos - d.w / 2, d.at - 0.25, d.w, 0.5);
  });
  for (const s of STAIRS) for (const f of [0, 1]) on(s.fr, f, () => {
    g.fillStyle = '#1b235099';
    for (let i = 0; i < 10; i++) { const [a, b] = s.at(1.6 + i * 0.72, 0), [c, d] = s.at(1.8 + i * 0.72, 7); g.fillRect(Math.min(a, c), Math.min(b, d), Math.abs(c - a), Math.abs(d - b)); }
  });
  for (const h of world.hides) {
    if (h.type === 'zone') continue;
    g.fillStyle = h.type === 'bin' ? '#118a3a' : '#7a2fe0'; const n = h.type === 'bin' ? 9 : 6;
    g.fillRect(px(h.x, h.f) - n / 2, py(h.f, h.z) - n / 2, n, n);
  }
  g.fillStyle = '#1b2350';
  for (const r of ROOMS) {
    if (['stairs', 'solid', 'void'].includes(r.kind)) continue;
    const name = r.name.replace(' (2F)', '');
    if (r.kind === 'hall' && !/^(link|cn|cs|nOut|wOut|bridge|[nsew][12]$)/.test(r.id)) continue;
    const [x0, z0, x1, z1] = r.floorRect && r.kind !== 'balcony' ? r.floorRect : r.rect, [x, z] = toWorld(r.fr, (x0 + x1) / 2, (z0 + z1) / 2), wide = (x1 - x0) * S - 4;
    font(name.length > 14 || Math.min(x1 - x0, z1 - z0) < 6 ? 9 : 11);
    if (r.kind === 'balcony') g.fillStyle = '#ffffff';
    const words = name.split(' '), rows = words.length > 1 && g.measureText(name).width > wide ? words : [name];
    g.save(); g.translate(px(x, r.f), py(r.f, z)); if (r.kind === 'hall' && r.fr === 'm' && z1 - z0 > 3 * (x1 - x0)) { g.rotate(-Math.PI / 2); rows.length = 0; rows.push(name); }
    rows.forEach((t, i) => g.fillText(t, 0, (i - (rows.length - 1) / 2) * 11)); g.restore();
    g.fillStyle = '#1b2350';
  }
  if (goal) { // where to go next
    g.fillStyle = '#ffe14d'; g.strokeStyle = '#1b2350'; g.lineWidth = 3;
    g.save(); g.translate(px(goal.x, goal.f), py(goal.f, goal.z)); g.rotate(Math.PI / 4); g.fillRect(-8, -8, 16, 16); g.strokeRect(-8, -8, 16, 16); g.restore();
  }
  // Player arrow
  g.save(); g.translate(px(player.pos.x, player.floor), py(player.floor, player.pos.z)); g.rotate(-player.yaw);
  g.fillStyle = '#d8344a'; g.strokeStyle = '#fff'; g.lineWidth = 2;
  g.beginPath(); g.moveTo(0, -13); g.lineTo(9, 9); g.lineTo(0, 4); g.lineTo(-9, 9); g.closePath(); g.fill(); g.stroke(); g.restore();
  // Key
  font(14); g.textAlign = 'left'; let x = PAD; const y = canvas.height - 18;
  for (const [c, t] of [['#ffe14d', 'Go here'], ['#d8344a', 'You / locked door'], ['#ff9d3d', 'Door'], ['#7a2fe0', 'Open locker'], ['#118a3a', 'Trash bin'], ['#ff6b78', 'Staff only'], ['#b8c4e0', 'Stairs']]) {
    g.fillStyle = c; g.fillRect(x, y - 7, 14, 14); g.fillStyle = '#fff'; g.fillText(t, x + 20, y); x += 40 + g.measureText(t).width;
  }
}
