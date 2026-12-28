// Furniture for the original low-poly look, made of plain boxes. b(x0,y0,z0,x1,y1,z1,tex,tint,solid) adds one box.
const WOOD = 0xe0a860, DARK = 0x8a5a38, STEEL = 0xc8d0d8, WHITE = 0xffffff, BLACK = 0x333340;
const rnd = (a, b, c) => { const n = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5; return n - Math.floor(n); };
const BRIGHT = [0xff5f5f, 0x5fa8ff, 0xffd84d, 0x6fe07a, 0xc27aff, 0xff9d4d];

// Draw in (u along board, v away from board) space for either board wall.
function boardSpace(b, r, side) {
  const [x0, z0, x1, z1] = r.rect;
  return side === 'n'
    ? { U: x1 - x0, V: z1 - z0, p: (u0, y0, v0, u1, y1, v1, ...m) => b(x0 + u0, y0, z0 + v0, x0 + u1, y1, z0 + v1, ...m) }
    : { U: z1 - z0, V: x1 - x0, p: (u0, y0, v0, u1, y1, v1, ...m) => b(x0 + v0, y0, z0 + u0, x0 + v1, y1, z0 + u1, ...m) };
}
function board({ U, p }) {
  p(U / 2 - 2.1, 0.95, 0.1, U / 2 + 2.1, 2.45, 0.14, 'wood', DARK, false);
  p(U / 2 - 2, 1.05, 0.14, U / 2 + 2, 2.35, 0.18, 'board', WHITE, false);
}
function teacherDesk({ U, p }) {
  p(U / 2 - 0.9, 0, 1.6, U / 2 + 0.9, 0.8, 2.3, 'wood', DARK, true);
  p(U / 2 - 0.6, 0.8, 1.8, U / 2 - 0.2, 0.95, 2.1, 'plain', 0xff4d4d, false);
}
function table(b, x0, z0, x1, z1, tint = WOOD, h = 0.78) {
  b(x0, h - 0.08, z0, x1, h, z1, 'wood', tint, false);
  for (const x of [x0 + 0.05, x1 - 0.13]) for (const z of [z0 + 0.05, z1 - 0.13]) b(x, 0, z, x + 0.08, h - 0.08, z + 0.08, 'plain', STEEL, false);
  b(x0, 0, z0, x1, h, z1, null, 0, true);
}
const stool = (b, x, z, tint) => b(x - 0.17, 0, z - 0.17, x + 0.17, 0.45, z + 0.17, 'plain', tint, false);
function shelf(b, x0, z0, x1, z1, h = 2) {
  b(x0, 0, z0, x1, h, z1, 'books', WHITE, true);
}

const F = {
  class(b, r) {
    const s = boardSpace(b, r, r.board || 'n');
    board(s); teacherDesk(s);
    const n = Math.floor((s.U - 3.2) / 1.8), off = (s.U - n * 1.8) / 2;
    for (let i = 0; i <= n; i++) for (let v = 3.7; v < s.V - 1.2; v += 1.7) {
      const u = off + i * 1.8;
      s.p(u - 0.35, 0.68, v - 0.25, u + 0.35, 0.75, v + 0.25, 'wood', WOOD, false);
      s.p(u - 0.28, 0, v - 0.18, u + 0.28, 0.68, v - 0.12, 'plain', STEEL, false);
      s.p(u - 0.2, 0.4, v + 0.3, u + 0.2, 0.46, v + 0.62, 'plain', 0x4d8dff, false);
      s.p(u - 0.2, 0.46, v + 0.58, u + 0.2, 0.9, v + 0.62, 'plain', 0x4d8dff, false);
      s.p(u - 0.35, 0, v - 0.25, u + 0.35, 0.9, v + 0.62, null, 0, true);
    }
  },
  lab(b, r) {
    const s = boardSpace(b, r, 'n');
    board(s); teacherDesk(s);
    for (let v = 4; v < s.V - 1.5; v += 2.3) for (const [a, c] of [[1.4, 4.9], [6.1, 9.6]]) {
      s.p(a, 0, v, c, 0.75, v + 0.7, 'wood', 0xd8d8e0, true);
      for (let u = a + 0.35; u < c - 0.3; u += 1.15) {
        s.p(u, 0.85, v + 0.1, u + 0.55, 1.25, v + 0.2, 'screen', WHITE, false);
        s.p(u + 0.2, 0.75, v + 0.1, u + 0.35, 0.85, v + 0.2, 'plain', BLACK, false);
        s.p(u + 0.1, 0, v + 0.85, u + 0.45, 0.45, v + 1.15, 'plain', 0xff9d4d, false);
      }
    }
  },
  science(b, r) {
    const s = boardSpace(b, r, 'n');
    board(s); teacherDesk(s);
    for (const v of [4, 7]) for (const [a, c] of [[1.5, 4.6], [6.2, 9.3]]) {
      s.p(a, 0, v, c, 0.9, v + 1.1, 'plain', 0x4a5a6a, true);
      s.p(a + 0.4, 0.9, v + 0.4, a + 0.6, 1.2, v + 0.6, 'plain', 0x6fff8a, false);
      s.p(a + 1.2, 0.9, v + 0.5, a + 1.4, 1.1, v + 0.7, 'plain', 0xff6fd0, false);
      s.p(c - 0.7, 0.9, v + 0.3, c - 0.3, 0.93, v + 0.8, 'plain', STEEL, false);
    }
  },
  art(b, r) {
    const s = boardSpace(b, r, 'n'); board(s); teacherDesk(s);
    const [x0, z0] = r.rect;
    for (const [tx, tz] of [[2, 4.4], [6, 4.4], [4, 7.4]]) {
      table(b, x0 + tx, z0 + tz, x0 + tx + 2.6, z0 + tz + 1.4, 0xf0d8a8);
      for (let i = 0; i < 4; i++) b(x0 + tx + 0.3 + i * 0.55, 0.78, z0 + tz + 0.4, x0 + tx + 0.45 + i * 0.55, 0.95, z0 + tz + 0.55, 'plain', BRIGHT[i], false);
      stool(b, x0 + tx + 0.6, z0 + tz + 1.7, 0xff5f5f); stool(b, x0 + tx + 2, z0 + tz + 1.7, 0x5fa8ff);
    }
    for (let i = 0; i < 3; i++) b(x0 + 0.1, 1, z0 + 3.4 + i * 2, x0 + 0.16, 2.2, z0 + 4.8 + i * 2, 'paint', WHITE, false);
  },
  photo(b, r) {
    const s = boardSpace(b, r, 'n'); board(s); teacherDesk(s);
    const [x0, z0, , z1] = r.rect;
    // Darkroom corner, backdrop and camera tripod
    b(x0 + 0.1, 0, z1 - 3.1, x0 + 3, 2.6, z1 - 3, 'plain', BLACK, true);
    b(x0 + 0.1, 0, z1 - 0.9, x0 + 3, 0.9, z1 - 0.1, 'plain', 0xb03030, true);
    b(x0 + 7, 0, z1 - 0.35, x0 + 10, 2.6, z1 - 0.25, 'plain', 0x6fd8ff, true);
    b(x0 + 8.4, 0, z1 - 2.5, x0 + 8.5, 1.3, z1 - 2.4, 'plain', BLACK, true);
    b(x0 + 8.25, 1.3, z1 - 2.6, x0 + 8.65, 1.6, z1 - 2.3, 'plain', BLACK, false);
    for (const tx of [2, 6]) table(b, x0 + tx, z0 + 4, x0 + tx + 2.6, z0 + 5.2, WOOD);
    for (let i = 0; i < 5; i++) b(x0 + 0.1, 1.5, z0 + 3 + i * 0.8, x0 + 0.13, 2, z0 + 3.6 + i * 0.8, 'paint', WHITE, false);
  },
  boys(b, r) { restroom(b, r, true); },
  girls(b, r) { restroom(b, r, false); },
  services(b, r) {
    const [x0, z0, x1, z1] = r.rect;
    b(x0 + 2, 0, z0 + 4.6, x1 - 3, 1.05, z0 + 5.3, 'wood', DARK, true);       // front counter
    for (let i = 0; i < 3; i++) {                                              // counsellor desks
      const x = x0 + 2.5 + i * 4.6;
      table(b, x, z1 - 3, x + 2, z1 - 2);
      b(x + 0.7, 0.88, z1 - 2.6, x + 1.3, 1.3, z1 - 2.5, 'screen', WHITE, false);
      stool(b, x + 1, z1 - 1.4, 0x5fa8ff);
    }
    for (let i = 0; i < 5; i++) b(x0 + 0.2, 0, z0 + 1 + i * 0.75, x0 + 0.75, 0.5, z0 + 1.55 + i * 0.75, 'plain', BRIGHT[i], true);
    b(x1 - 4.5, 1, z0 + 5.4, x1 - 4.4, 1.05, z0 + 5.5, 'plain', WHITE, false);
  },
  office(b, r) {
    const [x0, z0, x1, z1] = r.rect;
    b(x0 + 3, 0, z0 + 4.4, x1 - 2, 1.05, z0 + 5.1, 'wood', DARK, true);
    for (const x of [x0 + 3, x0 + 8]) {
      table(b, x, z1 - 3.4, x + 2.2, z1 - 2.4);
      b(x + 0.8, 0.88, z1 - 3, x + 1.4, 1.3, z1 - 2.9, 'screen', WHITE, false);
    }
    // Intercom desk: the finale target
    b(x1 - 3.4, 0, z1 - 1.2, x1 - 0.8, 0.8, z1 - 0.3, 'plain', 0x4a5a6a, true);
    b(x1 - 3, 0.8, z1 - 0.8, x1 - 1.2, 1.6, z1 - 0.35, 'intercom', WHITE, false);
    b(x1 - 2.15, 0.8, z1 - 1.1, x1 - 2.05, 1.15, z1 - 1, 'plain', BLACK, false);
    b(x1 - 2.2, 1.15, z1 - 1.15, x1 - 2, 1.32, z1 - 0.95, 'plain', 0xff3030, false);
    for (let i = 0; i < 4; i++) b(x0 + 0.15, 0, z0 + 1 + i * 0.8, x0 + 0.7, 1.4, z0 + 1.7 + i * 0.8, 'metal', STEEL, true);
  },
  lobby(b, r) {
    const [x0, z0, x1, z1] = r.rect;
    b(x0 + 0.15, 0, z0 + 4, x0 + 0.7, 2.2, z0 + 8, 'trophy', WHITE, true);
    for (const z of [z0 + 4, z0 + 6.5]) b(x1 - 0.9, 0, z, x1 - 0.2, 0.5, z + 2, 'wood', WOOD, true);
    b(-2.6, 0.005, z1 - 3.6, 2.6, 0.02, z1 - 0.6, 'plain', 0xb03a3a, false); // doormat
    b(-3.5, 6, z1 - 0.2, 3.5, 7.2, z1 - 0.12, 'banner', WHITE, false);
  },
  cafeteria(b, r) {
    const [x0, z0, x1, z1] = r.rect;
    b(x0 + 3, 0, z0 + 1.6, x1 - 3, 1, z0 + 2.4, 'metal', STEEL, true);         // serving line
    for (let i = 0; i < 5; i++) b(x0 + 3.3 + i, 1, z0 + 1.8, x0 + 4 + i, 1.1, z0 + 2.2, 'plain', i % 2 ? 0xff8a2a : 0x6fd05a, false);
    for (let z = z0 + 5; z < z1 - 4; z += 3.6) {
      table(b, x0 + 3, z, x1 - 2.6, z + 0.9, 0x6fc0ff);
      for (let x = x0 + 3.5; x < x1 - 2.8; x += 1) { stool(b, x, z - 0.35, 0xff5f5f); stool(b, x, z + 1.25, 0xffd84d); }
    }
    for (let i = 0; i < 4; i++) b(x1 - 1, 0, z0 + 16 + i * 1.15, x1 - 0.15, 2, z0 + 17.05 + i * 1.15, 'vending', BRIGHT[i], true);
  },
  kitchen(b, r) {
    const [x0, z0, x1, z1] = r.rect;
    b(x0 + 2, 0, z0 + 0.2, x1 - 0.5, 0.95, z0 + 1, 'metal', STEEL, true);
    b(x0 + 3, 0, z0 + 4, x1 - 3, 0.95, z0 + 5.4, 'metal', STEEL, true);
    b(x0 + 3, 0, z0 + 7.4, x1 - 3, 0.95, z0 + 8.4, 'metal', STEEL, true);
    b(x1 - 1.2, 0, z0 + 2, x1 - 0.2, 2.2, z0 + 4.4, 'metal', 0xe8f4ff, true);
    for (let i = 0; i < 4; i++) b(x0 + 3.4 + i, 0.95, z0 + 4.4, x0 + 3.9 + i, 1.3, z0 + 4.9, 'plain', 0x808890, false);
  },
  coffee(b, r) {
    const [x0, z0, x1] = r.rect;
    b(x0 + 1.5, 0, z0 + 2.4, x1 - 4, 1.1, z0 + 3.1, 'wood', DARK, true);
    b(x0 + 1.5, 0, z0 + 0.2, x1 - 4, 0.95, z0 + 0.8, 'wood', DARK, true);
    b(x0 + 3, 1.1, z0 + 2.5, x0 + 3.8, 1.6, z0 + 3, 'metal', STEEL, false);
    b(x0 + 6, 1.1, z0 + 2.5, x0 + 6.5, 1.45, z0 + 3, 'plain', 0xff5f5f, false);
    b(x0 + 2, 2, z0 + 0.12, x0 + 8, 3, z0 + 0.18, 'menu', WHITE, false);
    for (const [x, z] of [[2.5, 6], [2.5, 8.6], [12, 5], [12, 8.2]]) {
      table(b, x0 + x, z0 + z, x0 + x + 1, z0 + z + 1, DARK);
      stool(b, x0 + x - 0.35, z0 + z + 0.5, 0xffd84d); stool(b, x0 + x + 1.35, z0 + z + 0.5, 0xffd84d);
    }
  },
  janitor(b, r) {
    const [x0, z0, x1] = r.rect;
    b(x0 + 0.2, 0, z0 + 0.2, x1 - 0.2, 2, z0 + 0.8, 'metal', 0xa0a890, true);
    b(x0 + 0.3, 0, z0 + 2.5, x0 + 1.4, 0.8, z0 + 4.6, 'plain', 0xffd020, true);  // mop cart
    b(x0 + 0.5, 0.8, z0 + 2.7, x0 + 0.6, 1.9, z0 + 2.8, 'wood', WOOD, false);
    b(x1 - 1, 0, z0 + 5, x1 - 0.4, 0.5, z0 + 5.6, 'plain', 0x4d8dff, true);      // bucket
    b(x1 - 0.7, 0, z0 + 7, x1 - 0.2, 1.2, z0 + 8.4, 'metal', STEEL, true);
  },
  library(b, r) {
    const [x0, z0, x1, z1] = r.rect;
    for (let x = x0 + 1.5; x < x1 - 12; x += 2.6) shelf(b, x, z0 + 1.6, x + 0.6, z1 - 3.4);
    for (let x = x1 - 9.5; x < x1 - 3; x += 4) for (const z of [z0 + 2, z0 + 5.4]) {
      table(b, x, z, x + 2.4, z + 1.3);
      for (const sx of [0.6, 1.8]) { stool(b, x + sx, z - 0.4, 0x6fe07a); stool(b, x + sx, z + 1.7, 0x6fe07a); }
    }
    b(x0 + 15.2, 0, z1 - 3, x0 + 19, 1.05, z1 - 2.3, 'wood', DARK, true);        // checkout desk
    shelf(b, x1 - 0.6, z0 + 1, x1 - 0.15, z0 + 7);
  },
  vp(b, r) {
    const [x0, z0, x1, z1] = r.rect;
    b(x0 + 5.4, 0.005, z0 + 2, x1 - 3, 0.02, z1 - 3, 'plain', 0x8a2030, false);  // rug
    b(x0 + 6.2, 0, z0 + 2.6, x0 + 9.4, 0.85, z0 + 3.8, 'wood', 0x7a4020, true);
    b(x0 + 7.4, 0, z0 + 1.2, x0 + 8.2, 1.5, z0 + 1.9, 'plain', 0x402020, true);  // throne of a chair
    for (const x of [x0 + 6.6, x0 + 8.4]) b(x, 0, z0 + 5, x + 0.6, 0.5, z0 + 5.6, 'plain', 0xffd84d, true);
    shelf(b, x0 + 0.15, z0 + 1, x0 + 0.6, z0 + 6);
    b(x1 - 1.2, 0, z0 + 1, x1 - 0.2, 1.2, z0 + 2, 'metal', 0x606870, true);      // safe
    b(x0 + 6.3, 1.4, z0 + 0.12, x0 + 9.3, 3.2, z0 + 0.18, 'portrait', WHITE, false);
  },
  records(b, r) {
    const [x0, z0, x1, z1] = r.rect;
    for (let x = x0 + 1.5; x < x1 - 1.5; x += 2.4) b(x, 0, z0 + 1.4, x + 0.8, 1.5, z1 - 3.6, 'metal', 0xb8c0a0, true);
    table(b, x1 - 3.4, z1 - 2, x1 - 1.6, z1 - 1);
  },
  lounge(b, r) {
    const [x0, z0, x1] = r.rect;
    for (const x of [x0 + 2, x0 + 7]) {
      b(x, 0, z0 + 2, x + 3, 0.5, z0 + 3, 'plain', 0xc05a4a, true); b(x, 0.5, z0 + 2, x + 3, 1, z0 + 2.3, 'plain', 0xc05a4a, false);
      table(b, x + 0.6, z0 + 4.4, x + 2.4, z0 + 5.2, DARK, 0.5);
    }
    for (const x of [x0 + 13, x0 + 17.5]) { table(b, x, z0 + 4, x + 2.2, z0 + 5.6); for (const z of [3.6, 6]) stool(b, x + 1.1, z0 + z, 0x5fa8ff); }
    b(x1 - 8, 0, z0 + 0.2, x1 - 1, 0.95, z0 + 0.9, 'wood', WOOD, true);
    b(x1 - 7, 0.95, z0 + 0.3, x1 - 6.4, 1.4, z0 + 0.7, 'plain', BLACK, false);
    b(x0 + 0.15, 0, z0 + 3, x0 + 0.9, 2, z0 + 4, 'vending', 0x5fa8ff, true);
  },
  club(b, r) {
    const [x0, z0, x1] = r.rect;
    table(b, x0 + 3.5, z0 + 4, x0 + 7.5, z0 + 6, 0xc89cff);
    for (let i = 0; i < 4; i++) { stool(b, x0 + 4 + i, z0 + 3.6, BRIGHT[i]); stool(b, x0 + 4 + i, z0 + 6.4, BRIGHT[5 - i]); }
    [0xff5f5f, 0x6fe07a, 0x5fa8ff].forEach((c, i) => b(x0 + 1.5 + i * 2.8, 0, z0 + 8.6, x0 + 2.5 + i * 2.8, 0.45, z0 + 9.6, 'plain', c, true)); // beanbags
    shelf(b, x0 + 0.15, z0 + 1, x0 + 0.6, z0 + 5, 1.5);
    b(x0 + 3, 1, z0 + 0.12, x0 + 8, 2.6, z0 + 0.18, 'paint', WHITE, false);
  },
  gym(b, r) {
    const [x0, z0, x1, z1] = r.rect, mx = (x0 + x1) / 2 + 2, mz = (z0 + z1) / 2;
    for (const x of [x0 + 8, mx, x1 - 3]) b(x - 0.05, 0.005, z0 + 1, x + 0.05, 0.02, z1 - 1, 'plain', WHITE, false);                  // court lines
    for (const [x, s] of [[x0 + 5.6, 1], [x1 - 0.5, -1]]) {                                                                          // hoops
      b(x - 0.1, 0, mz - 0.1, x + 0.1, 3.1, mz + 0.1, 'plain', BLACK, true); b(x + s * 0.1 - 0.04, 2.1, mz - 0.9, x + s * 0.1 + 0.04, 3.3, mz + 0.9, 'plain', WHITE, false);
      b(Math.min(x + s * 0.15, x + s * 0.65), 2.35, mz - 0.25, Math.max(x + s * 0.15, x + s * 0.65), 2.42, mz + 0.25, 'plain', 0xff7a2a, false);
    }
    for (let i = 0; i < 3; i++) b(x0 + 11, i * 0.4, z0 + 0.2, x1 - 5, i * 0.4 + 0.4, z0 + 2.2 - i * 0.7, 'wood', i % 2 ? 0xd89850 : WOOD, true); // bleachers
    for (let i = 0; i < 3; i++) b(x1 - 4 + i * 1.1, 0, z1 - 1.2, x1 - 3.2 + i * 1.1, 0.7, z1 - 0.3, 'plain', BRIGHT[i], true);         // crash mats
  },
  music(b, r) {
    const s = boardSpace(b, r, 'w'), [x0, z0, x1] = r.rect; board(s);
    b(x0 + 1.4, 0, z0 + 1.2, x0 + 3.2, 1.3, z0 + 2, 'wood', 0x5a3020, true); b(x0 + 1.4, 0.7, z0 + 2, x0 + 3.2, 0.8, z0 + 2.3, 'plain', WHITE, false); // piano
    for (let v = 0; v < 2; v++) for (let i = 0; i < 4; i++) { stool(b, x0 + 5.4 + v * 2.2, z0 + 1.6 + i * 1.7, BRIGHT[(i + v) % 6]); b(x0 + 4.7 + v * 2.2, 0, z0 + 1.55 + i * 1.7, x0 + 4.76 + v * 2.2, 1.15, z0 + 1.61 + i * 1.7, 'plain', BLACK, false); b(x0 + 4.68 + v * 2.2, 1.1, z0 + 1.3 + i * 1.7, x0 + 4.74 + v * 2.2, 1.45, z0 + 1.85 + i * 1.7, 'plain', WHITE, false); }
    for (const [x, z, w, h, c] of [[2.6, 1, 0.5, 0.7, 0xe04848], [1.6, 1.2, 0.35, 0.5, 0xe04848], [2.4, 2.4, 0.35, 0.45, 0xffd84d]]) b(x1 - x - w, 0, z0 + z, x1 - x + w, h, z0 + z + w * 1.6, 'plain', c, true); // drums
    shelf(b, x1 - 0.6, z0 + 4, x1 - 0.15, z0 + 8);
  },
  courtyard(b) {
    // One layer of ground tiles, each grass or path. Laying paths on top of the grass makes the two flicker through each other.
    const L = [-28, -13.6, -10.4, 10.4, 13.6, 28];
    for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) b(L[i], -0.2, L[j], L[i + 1], 0, L[j + 1], i % 2 || j % 2 ? 'concrete' : 'grass', WHITE, false);
    // Fountain under the skybridge
    b(-1.8, 0, -1.8, 1.8, 0.5, 1.8, 'concrete', WHITE, true); b(-1.5, 0.5, -1.5, 1.5, 0.52, 1.5, 'plain', 0x5fc8ff, false); b(-0.25, 0.5, -0.25, 0.25, 1.5, 0.25, 'concrete', WHITE, true); b(-0.7, 1.5, -0.7, 0.7, 1.62, 0.7, 'concrete', WHITE, false);
    for (const [x, z] of [[-19, -19], [-24, -8], [-18, 8], [-19, 20], [20, -20], [19, -7], [24, 8], [19, 19], [-6, -7.6], [6.6, 7], [7, -20], [-7, 21], [-6, -21], [7.5, 20]]) {
      const h = 2.6 + rnd(x, z, 1);
      b(x - 0.25, 0, z - 0.25, x + 0.25, h, z + 0.25, 'wood', DARK, true);
      b(x - 1.6, h, z - 1.6, x + 1.6, h + 1.4, z + 1.6, 'leaf', 0x6fd84a, false);
      b(x - 1, h + 1.4, z - 1, x + 1, h + 2.4, z + 1, 'leaf', 0x8af060, false);
    }
    for (const [x, z, along] of [[-6, -9.8, 1], [6, -9.8, 1], [-5, 9.8, 1], [6, 14.2, 1], [-20, -9.8, 1], [20, 9.8, 1], [-9.8, 5, 0], [9.8, -5, 0], [-9.8, -19, 0], [9.8, 21, 0], [14.2, -20, 0], [-14.2, 19, 0]]) {
      const [w, d] = along ? [1, 0.25] : [0.25, 1];
      b(x - w, 0.38, z - d, x + w, 0.46, z + d, 'wood', WOOD, false);
      b(x - w, 0, z - d, x + w, 0.46, z + d, null, 0, true);
      for (const k of [-0.8, 0.8]) b(x + (along ? k : -0.2), 0, z + (along ? -0.2 : k), x + (along ? k + 0.1 : 0.2), 0.38, z + (along ? 0.2 : k + 0.1), 'plain', BLACK, false);
    }
  },
};

function restroom(b, r, boys) {
  const [x0, z0, x1, z1] = r.rect;
  const n = boys ? 2 : 4;
  for (let i = 0; i <= n; i++) b(x0 + 0.1 + i * 1.5, 0.2, z0 + 0.1, x0 + 0.16 + i * 1.5, 2, z0 + 1.7, 'plain', 0x5fc0b0, true);
  for (let i = 0; i < n; i++) b(x0 + 0.6 + i * 1.5, 0, z0 + 0.15, x0 + 1.05 + i * 1.5, 0.45, z0 + 0.8, 'plain', WHITE, true);
  // Urinals with no dividers yet: that is the side quest
  if (boys) for (let i = 0; i < 4; i++) b(x0 + 4 + i * 0.8, 0.45, z0 + 0.1, x0 + 4.4 + i * 0.8, 1.2, z0 + 0.4, 'plain', WHITE, true);
  b(x0 + 2, 0.7, z1 - 0.65, x0 + 7, 0.88, z1 - 0.1, 'plain', WHITE, true);
  b(x0 + 2, 1.2, z1 - 0.14, x0 + 7, 2.1, z1 - 0.1, 'mirror', WHITE, false);
}

export const furnish = (b, r) => F[r.kind]?.(b, r);
