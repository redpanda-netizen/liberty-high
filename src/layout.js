// Which school you are in, and the sums every other file does with its floor plan. The schools themselves are in maps/.
import * as square from './maps/square.js';

export const MAPS = { square }, MAP_KEY = 'liberty-map';
const chosen = () => { try { return globalThis.process?.env?.MAP || globalThis.document && localStorage.getItem(MAP_KEY); } catch { return null; } };
const M = MAPS[chosen()] || square;
export const { id: MAP, SCHOOL, CLASSIC, FRAMES, ROOMS, DOORS, STAIRS, BINS, COLUMNS, RAILS, OUTSIDE, OPEN_LOCKER_EVERY, PHASE1, PLAN, CAMERA, WORDS } = M;

export const FLOOR_H = 4;       // floor-to-floor height
export const SLAB = 0.3;        // thickness of the floor between storeys
export const WALL = 0.2;
export const DOOR_H = 2.4;

export const toWorld = (fr, u, v) => { const { c, s } = FRAMES[fr]; return [u * c + v * s, v * c - u * s]; };
export const toLocal = (fr, x, z) => { const { c, s } = FRAMES[fr]; return [x * c - z * s, x * s + z * c]; };

const byFloor = [0, 1].map(f => ROOMS.filter(r => r.f === f));
export const roomAt = (f, x, z) => {
  return byFloor[f].find(({ rect: r }) => x > r[0] && x < r[2] && z > r[1] && z < r[3]);
};
// A place in the world: metres from a room's own top left corner
export const inRoom = (id, u, v, extra) => { const r = ROOMS.find(q => q.id === id), [x, z] = toWorld(r.fr, r.rect[0] + u, r.rect[1] + v); return { x, z, f: r.f, ...extra }; };
export const turned = id => FRAMES[ROOMS.find(q => q.id === id).fr].a; // add to a yaw meant for the room's own grid

export const SPOTS = M.spots({ inRoom }), ROUTES = M.routes(SPOTS);
export const SPAWN = { full: SPOTS.spawn, phase1: SPOTS.practice };
