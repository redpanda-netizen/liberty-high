// Liberty High: a big square ring of halls round an open courtyard, two floors, so every chase can loop. Pure data.
// Units are metres. +x is east, +z is south, so north is -z.
// The courtyard is +-28, the halls run from 28 to 33 and the rooms from 33 to 44. There is a staircase in every corner,
// two skybridges crossing over the courtyard upstairs, and two courtyard doors in every hall, so there is always a way off.
export const id = 'square', SCHOOL = 'Liberty High', CLASSIC = true; // CLASSIC: the original low-poly look
export const FRAMES = { m: { a: 0, c: 1, s: 0 } };

// rect = [x0, z0, x1, z1]. open: no wall between this space and the hall. floorRect: only part has a floor.
// roof: a part with nothing built on top. board: which wall classroom furniture faces ('n' or 'w').
const room = (f, id, name, x0, z0, x1, z1, kind, color, extra = {}) => ({ id, f, fr: 'm', name, rect: [x0, z0, x1, z1], kind, color, ...extra });
const STEPS = 0xb8d8ff;

export const ROOMS = [
  // ---- First floor ----
  room(0, 'court', 'Courtyard', -28, -28, 28, 28, 'courtyard', 0xffffff),
  room(0, 'w1', 'West Hall', -33, -33, -28, 33, 'hall', 0xffd45e, { lockers: 0xff6b5e }), room(0, 'e1', 'East Hall', 28, -33, 33, 33, 'hall', 0x7fd0ff, { lockers: 0xffa040 }),
  room(0, 'n1', 'North Hall', -28, -33, 28, -28, 'hall', 0x9be88a, { lockers: 0x4fa8ff }), room(0, 's1', 'South Hall', -28, 28, 28, 33, 'hall', 0xff9d7a, { lockers: 0x4fc8c0 }),

  room(0, 'services', 'Student Services', -33, 33, -15, 44, 'services', 0xc9b6ff), room(0, 'r102', 'Room 102', -15, 33, -8, 44, 'class', 0xffd38a, { board: 'w' }),
  room(0, 'lobby', 'Lobby', -8, 33, 8, 44, 'lobby', 0xffc27a, { open: true }), room(0, 'office', 'Main Office', 8, 33, 24, 44, 'office', 0xa9d8c8), room(0, 'r103', 'Room 103', 24, 33, 33, 44, 'class', 0xa8c8ff, { board: 'w' }),

  room(0, 'neStair1', 'Northeast Stairs', 33, -33, 44, -26, 'stairs', STEPS, { open: true }), room(0, 'kitchen', 'Kitchen', 33, -26, 44, -14, 'kitchen', 0xe8f0f0),
  room(0, 'cafeteria', 'Cafeteria', 33, -14, 44, 14, 'cafeteria', 0xffb0a0), room(0, 'gym', 'Gym', 33, 14, 58, 26, 'gym', 0xffe0a0, { roof: [44, 14, 58, 26] }), room(0, 'seStair1', 'Southeast Stairs', 33, 26, 44, 33, 'stairs', STEPS, { open: true }),

  room(0, 'coffee', 'Coffee Shop', -33, -44, -16, -33, 'coffee', 0xd9a066), room(0, 'janitor', 'Janitor Closet', -16, -44, -11, -33, 'janitor', 0xb5b59a),
  room(0, 'library', 'Library', -11, -44, 18, -33, 'library', 0xe6cf9a), room(0, 'music', 'Music Room', 18, -44, 33, -33, 'music', 0xf0a8c0),

  room(0, 'nwStair1', 'Northwest Stairs', -44, -33, -33, -26, 'stairs', STEPS, { open: true }), room(0, 'girls1', 'Girls', -44, -26, -33, -20.5, 'girls', 0xffb8d8), room(0, 'boys1', 'Boys', -44, -20.5, -33, -15, 'boys', 0x9cc4ff),
  room(0, 'science', 'Science', -44, -15, -33, -4, 'science', 0x9ff0d0), room(0, 'art', 'Art', -44, -4, -33, 8, 'art', 0xff9ee0), room(0, 'photo', 'Photography', -44, 8, -33, 18, 'photo', 0xff8f8f),
  room(0, 'r101', 'Room 101', -44, 18, -33, 26, 'class', 0xc8f09a, { board: 'n' }), room(0, 'swStair1', 'Southwest Stairs', -44, 26, -33, 33, 'stairs', STEPS, { open: true }),

  // ---- Second floor ----
  room(1, 'w2', 'West Hall (2F)', -33, -33, -28, 33, 'hall', 0xffe08a, { lockers: 0x9a7cff }), room(1, 'e2', 'East Hall (2F)', 28, -33, 33, 33, 'hall', 0x9fe0ff, { lockers: 0xff7eb0 }),
  room(1, 'n2', 'North Hall (2F)', -28, -33, 28, -28, 'hall', 0xb6b8c8, { lockers: 0x58b878 }), room(1, 's2', 'South Hall (2F)', -28, 28, 28, 33, 'hall', 0xffb79a, { lockers: 0x5f9cff }),
  room(1, 'bridge', 'Skybridge (2F)', -28, -2.5, 28, 2.5, 'hall', 0xfff0b0, { lockers: 0xffffff }), room(1, 'bridgeN', 'Skybridge (2F)', -2.5, -28, 2.5, -2.5, 'hall', 0xfff0b0, { lockers: 0xffffff }), room(1, 'bridgeS', 'Skybridge (2F)', -2.5, 2.5, 2.5, 28, 'hall', 0xfff0b0, { lockers: 0xffffff }),

  room(1, 'lang1', 'English', -33, 33, -24.5, 44, 'class', 0xffd38a, { board: 'w' }), room(1, 'lang2', 'French', -24.5, 33, -16, 44, 'class', 0xa8c8ff, { board: 'w' }), room(1, 'r206', 'Room 206', -16, 33, -8, 44, 'class', 0xc8f09a, { board: 'w' }),
  room(1, 'balcony', 'Lobby Balcony', -8, 33, 8, 44, 'balcony', 0xffc27a, { open: true, floorRect: [-8, 33, 8, 36] }),
  room(1, 'lang3', 'German', 8, 33, 16.5, 44, 'class', 0xffe27a, { board: 'w' }), room(1, 'lang4', 'Language Lab', 16.5, 33, 25, 44, 'class', 0xffb3b3, { board: 'w' }), room(1, 'r207', 'Room 207', 25, 33, 33, 44, 'class', 0xd0c0ff, { board: 'w' }),

  room(1, 'neStair2', 'Northeast Stairs (2F)', 33, -33, 44, -26, 'stairs', STEPS, { open: true, floorRect: [33, -33, 34.5, -26] }), room(1, 'lab', 'Computer Lab', 33, -26, 44, -13, 'lab', 0x9ad0e8, { board: 'n' }),
  room(1, 'r201', 'Room 201', 33, -13, 44, -3, 'class', 0xc8f09a, { board: 'n' }), room(1, 'r202', 'Room 202', 33, -3, 44, 7, 'class', 0xffcfa0, { board: 'n' }), room(1, 'r203', 'Room 203', 33, 7, 44, 17, 'class', 0xd0c0ff, { board: 'n' }), room(1, 'r208', 'Room 208', 33, 17, 44, 26, 'class', 0xa0e8e0, { board: 'n' }),
  room(1, 'seStair2', 'Southeast Stairs (2F)', 33, 26, 44, 33, 'stairs', STEPS, { open: true, floorRect: [33, 26, 34.5, 33] }),

  room(1, 'vp', 'Dr. Cat', -33, -44, -18, -33, 'vp', 0xc07a5a, { staffOnly: true }), room(1, 'records', 'Records Room', -18, -44, -6, -33, 'records', 0xa8b098, { staffOnly: true }),
  room(1, 'lounge', 'Staff Lounge', -6, -44, 17, -33, 'lounge', 0xe0b890, { staffOnly: true }), room(1, 'r209', 'Room 209', 17, -44, 33, -33, 'class', 0xf0e0a0, { board: 'w' }),

  room(1, 'nwStair2', 'Northwest Stairs (2F)', -44, -33, -33, -26, 'stairs', STEPS, { open: true, floorRect: [-34.5, -33, -33, -26] }), room(1, 'club', 'Student Club', -44, -26, -33, -15, 'club', 0xc89cff),
  room(1, 'boys2', 'Boys (2F)', -44, -15, -33, -9.5, 'boys', 0x9cc4ff), room(1, 'girls2', 'Girls (2F)', -44, -9.5, -33, -4, 'girls', 0xffb8d8),
  room(1, 'r204', 'Room 204', -44, -4, -33, 7, 'class', 0xf0e0a0, { board: 'n' }), room(1, 'r205', 'Room 205', -44, 7, -33, 17, 'class', 0xa0e8e0, { board: 'n' }), room(1, 'r210', 'Room 210', -44, 17, -33, 26, 'class', 0xffcfa0, { board: 'n' }),
  room(1, 'swStair2', 'Southwest Stairs (2F)', -44, 26, -33, 33, 'stairs', STEPS, { open: true, floorRect: [-34.5, 26, -33, 33] }),
];

// line 'x': the wall sits at x=at and pos is a z value. line 'z': the reverse.
const DBL = 2.8, door = (id, f, line, at, pos, room = id, w = 1.4, extra = {}) => ({ id, f, fr: 'm', line, at, pos, room, w, ...extra });
export const DOORS = [
  // Two courtyard doors in every hall
  ...[['S', 'z', 28], ['N', 'z', -28], ['W', 'x', -28], ['E', 'x', 28]].flatMap(([k, line, at]) => [door(`court${k}1`, 0, line, at, -12, 'court', DBL), door(`court${k}2`, 0, line, at, 12, 'court', DBL)]),
  door('entrance', 0, 'z', 44, 0, 'lobby', DBL, { locked: 'The front doors stay shut until the last bell', noSign: true }),
  door('services', 0, 'z', 33, -24.5), door('r102', 0, 'z', 33, -11.5), door('office', 0, 'z', 33, 16.5), door('r103', 0, 'z', 33, 28.5),
  door('kitchen', 0, 'x', 33, -21), door('kitchenCaf', 0, 'z', -14, 42.5, 'kitchen'), door('cafA', 0, 'x', 33, -7, 'cafeteria', DBL), door('cafB', 0, 'x', 33, 7, 'cafeteria', DBL), door('gymA', 0, 'x', 33, 17, 'gym', DBL), door('gymB', 0, 'x', 33, 23, 'gym', DBL),
  door('coffee', 0, 'z', -33, -25, 'coffee', DBL), door('janitor', 0, 'z', -33, -13.5), door('libA', 0, 'z', -33, -5, 'library'), door('libB', 0, 'z', -33, 12, 'library'), door('music', 0, 'z', -33, 25.5, 'music', DBL),
  door('girls1', 0, 'x', -33, -23.25), door('boys1', 0, 'x', -33, -17.75), door('science', 0, 'x', -33, -9.5), door('art', 0, 'x', -33, 1.5), door('photo', 0, 'x', -33, 13), door('r101', 0, 'x', -33, 22),
  door('photoArt', 0, 'z', 8, -42.5, 'art', 1.4, { noSign: true }), door('artScience', 0, 'z', -4, -42.5, 'science', 1.4, { noSign: true }),

  door('lang1', 1, 'z', 33, -28.75), door('lang2', 1, 'z', 33, -20.25), door('r206', 1, 'z', 33, -12), door('lang3', 1, 'z', 33, 12.25), door('lang4', 1, 'z', 33, 20.75), door('r207', 1, 'z', 33, 29),
  door('lab', 1, 'x', 33, -19.5), door('r201', 1, 'x', 33, -8), door('r202', 1, 'x', 33, 2), door('r203', 1, 'x', 33, 12), door('r208', 1, 'x', 33, 21.5),
  door('vp', 1, 'z', -33, -25.5), door('records', 1, 'z', -33, -12), door('loungeA', 1, 'z', -33, -2, 'lounge'), door('loungeB', 1, 'z', -33, 13, 'lounge'), door('r209', 1, 'z', -33, 25),
  door('club', 1, 'x', -33, -20.5), door('boys2', 1, 'x', -33, -12.25), door('girls2', 1, 'x', -33, -6.75), door('r204', 1, 'x', -33, 1.5), door('r205', 1, 'x', -33, 12), door('r210', 1, 'x', -33, 21.5),
];

// Stairwells, 11 m long and 7 wide. at(p, q): p metres in from the hall, q metres across. Down is the far half (q > 3.5).
export const STAIRS = [
  { id: 'sw', fr: 'm', name: 'Under the southwest stairs', at: (p, q) => [-33 - p, 26 + q] }, { id: 'nw', fr: 'm', name: 'Under the northwest stairs', at: (p, q) => [-33 - p, -26 - q] },
  { id: 'se', fr: 'm', name: 'Under the southeast stairs', at: (p, q) => [33 + p, 26 + q] }, { id: 'ne', fr: 'm', name: 'Under the northeast stairs', at: (p, q) => [33 + p, -26 - q] },
];

// Large trash bins (all hideable), down the courtyard side of every hall. face = direction you look out of the bin.
const bin = (f, x, z, face, place) => ({ fr: 'm', f, x, z, face, place });
export const BINS = [
  ...[0, 1].flatMap(f => [-20, -6, 6, 20].flatMap(k => [bin(f, -28.7, k, 'w', 'west hall'), bin(f, 28.7, k, 'e', 'east hall'), bin(f, k, -28.7, 'n', 'north hall'), bin(f, k, 28.7, 's', 'south hall')])),
  bin(0, 42.9, 12.6, 'w', 'cafeteria'), bin(0, 34.2, 0, 'e', 'cafeteria'), bin(0, -25.5, 25.5, 'n', 'courtyard'), bin(0, 25.5, -25.5, 's', 'courtyard'), bin(0, 56.9, 15.2, 'w', 'gym'),
  bin(1, -8, -1.8, 's', 'skybridge'), bin(1, 8, 1.8, 'n', 'skybridge'), bin(1, -18, 1.8, 'n', 'skybridge'), bin(1, 18, -1.8, 's', 'skybridge'), bin(1, -1.8, 10, 'e', 'skybridge'), bin(1, 1.8, 20, 'w', 'skybridge'), bin(1, 1.8, -10, 'w', 'skybridge'), bin(1, -1.8, -20, 'e', 'skybridge'),
];
export const COLUMNS = [-20, -7, 7, 20].flatMap(k => [-2.1, 2.1].flatMap(e => [['m', 0, k, e, 0.35], ['m', 0, e, k, 0.35]])); // legs of the skybridges
export const RAILS = [[-8, 35.9, 8, 36]]; // the balcony over the lobby
export const OUTSIDE = { lawn: [-140, -140, 140, 140], path: [-3, 44.1, 3, 100] };
export const OPEN_LOCKER_EVERY = 6; // every Nth locker opens; the rest are locked

// Practice plays in the first-floor west hall only. Shutters seal everything else.
export const PHASE1 = {
  shutters: [['m', -28.1, 28, -27.9, 33], ['m', -28.1, -33, -27.9, -28], ['m', -34.6, 29.5, -34.4, 33], ['m', -34.6, -33, -34.4, -29.5]],
  lockDoors: ['courtW1', 'courtW2'], rooms: ['w1', 'photo', 'art', 'science', 'boys1', 'girls1', 'r101', 'swStair1', 'nwStair1'],
};
export const PLAN = { x: [-44, 58], z: [-44, 44], scale: 7, side: true };
export const CAMERA = { // the title screen looks down into the courtyard
  title: t => { const a = Math.PI / 4 + Math.sin(t) * 0.35; return [[Math.sin(a) * 27, 10.5, Math.cos(a) * 27], [-0.36, a]]; }, select: [0, 1.35, 34.3], heroes: [0, 37.6],
  credits: [{ f: 0, x: -30.5, z: -14, yaw: Math.PI, run: 22 }, { f: 1, x: -14, z: 0, yaw: -Math.PI / 2, run: 26 }, { f: 0, x: -14, z: -30.5, yaw: -Math.PI / 2, run: 26 }], // clear stretches to run down: where from, which way, how far
};

// Where everything in the story happens
export const spots = ({ inRoom }) => {
  const byDesk = inRoom('vp', 8, 4.5), at = (f, x, z, extra) => ({ f, x, z, ...extra }), NORTH = -30.5;
  return {
    spawn: at(0, 0, 41.5, { yaw: 0 }), practice: at(0, -30.5, 16, { yaw: 0 }),
    services: at(0, -24.5, 36, { yaw: 0 }), pham: at(0, -24.5, 39.1, { yaw: 0 }), toPham: at(0, -24.5, 36.9),
    paxton: inRoom('coffee', 7, 1.65), toPaxton: inRoom('coffee', 7, 3.8), nick: inRoom('club', 8, 3), toNick: inRoom('club', 9, 4.6), doris: inRoom('cafeteria', 5.5, 1), toDoris: inRoom('cafeteria', 5.5, 3.2),
    arjun: at(0, 0, 12.6, { yaw: 0 }), toArjun: at(0, 0, 11.1), door: at(0, 0, 43.2), arjunExit: at(0, 2.6, 40.5),
    machines: inRoom('cafeteria', 9.3, 18.3, { yaw: Math.PI / 2 }), cap: inRoom('cafeteria', 8.1, 19.8, { y: 0.78 }), halfway: at(0, 26.5, 12), turnAt: 27, front: inRoom('photo', 5.5, 3.3), yoder: inRoom('photo', 5.5, 1), yoderYaw: Math.PI, seat: inRoom('photo', 5, 6.4),
    desk: inRoom('vp', 8, 3.5, { y: 0.85 }), byDesk, vpOffice: [byDesk, inRoom('vp', 12, 6)], vpStart: at(0, -14, 30.5, { yaw: Math.PI / 2 }), vpUp: at(1, 10, NORTH),
    vpRound: [at(1, 10, NORTH), at(1, 30.5, -10), at(1, 30.5, 14), at(1, 0, 0), byDesk], vpMonday: [at(1, 10, NORTH), at(1, 30.5, -10), at(1, 30.5, 14), at(1, 12, 0)], vpFinale: [at(0, 0, 12), at(0, 12, 6), at(0, -4, -12)],
    pack: [at(1, -20, NORTH), inRoom('club', 8, 5.5), inRoom('records', 6, 8)], packDoors: ['club', 'records'], flee: at(1, 0, NORTH),
    crate: inRoom('janitor', 2.5, 1.4), toCrate: inRoom('janitor', 2.5, 2.4), file: inRoom('records', 9.5, 9.5, { y: 0.78 }), toFile: inRoom('records', 8.2, 9.7), tape: inRoom('lounge', 14, 5, { y: 0.78 }), toTape: inRoom('lounge', 14, 6.3),
    janitor: at(0, 0, NORTH), buff: at(1, 0, NORTH), gorlock: at(1, 13, -31), officer: at(1, -8, NORTH), loungeA: [[6, 8], [11, 8], [9, 2.5]].map(q => inRoom('lounge', ...q)), loungeB: [[18, 8], [21.5, 6], [11.5, 4]].map(q => inRoom('lounge', ...q)),
    mic: inRoom('office', 13.9, 9.9), toMic: inRoom('office', 13.9, 8.6), monitor: [at(0, 35, -5), at(0, 35, 3), at(0, 42.2, 1)],
    lunch: [[37, -6.7], [39.5, -6.7], [37.5, -3.1], [40, -3.1], [36.5, 0.5], [39, 0.5], [35, -4], [35, 2.5], [42, 10], [38, 7.7]].map(([x, z]) => at(0, x, z)),
    test: { x: -30.5, z: -6, away: { x: 50, z: 20 }, lunch: { x: 35.2, z: -3.1 }, pace: [{ x: -4, z: 40 }, { x: 4, z: 40 }], out: { x: 0, z: 44.5 }, far: { x: -30.5, z: 8 } }, // used by tools/
  };
};
// Directions, in this school's words
export const WORDS = {
  meet: 'courtyard', practice: 'west hall',
  roam: 'Coffee shop first floor north, Nick second floor west, Doris in the cafeteria. M: map, F: camera', nick: 'student club, 2nd floor, west hall', bathrooms: 'west hall',
  coffee: 'North hall, first floor', closet: 'North hall, next to the coffee shop', club: 'Student Club, second floor west', records: 'Second floor, north hall', lounge: 'Second floor, north hall', run: 'Down any stairs, across the courtyard, south hall',
  machines: 'cafeteria, east hall', walk: 'Cut through the courtyard. The west hall is on the far side', services: 'West end of the south hall',
};

// Story routes. Points are [name, place].
export const routes = s => [
  { name: 'Tutorial', color: '#ffe14d', stops: [['Entrance', s.spawn], ['Vending machines', s.halfway], ['Photography', s.front], ['Student Services', s.toPham]] },
  { name: 'Phone heist', color: '#ff5fa8', stops: [['Student Services', s.toPham], ["Dr. Cat's office", s.byDesk]] },
  { name: 'Finale', color: '#5fe0ff', stops: [["Dr. Cat's office", s.byDesk], ['Courtyard', s.toArjun], ['Main office intercom', s.toMic]] },
];
