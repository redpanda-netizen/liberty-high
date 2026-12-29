// What Tuesday to Friday and free roam share: the people who run things, the shop, phone contacts, side quests.
import { ROOMS, inRoom, turned, SPOTS, WORDS } from './layout.js';
import { addTeachers, addStudents, addRollers } from './sim.js';
import { CLASSES, Coffee } from './minigames.js';
import { VP_LOOK, YODER } from './story.js';
import { reward, nextReward } from './photo.js';

export const ARJUN = { shirt: 0x2fc0a0, pants: 0x3a4a7a, hair: 0x2a1a14, style: 'spiky', skin: 0xb87a4a, backpack: 0xff9d4d };
export const PAXTON = { shirt: 0x2f6a4a, pants: 0x3a3a3a, hair: 0x5c3a20, style: 'bob', skin: 0xf6d0b0 };
export const NICK = { shirt: 0x2a2a3a, pants: 0x5a5a6a, hair: 0x141418, style: 'short', skin: 0xf6d0b0, glasses: true };
export const SIDE_QUESTS = false; // Zoe's photo, Beto's dividers and Arjun's carrot contest: switched off for now
const LECTURE = 10; // where you end up after being caught, and the minutes it costs
const TEACHER_LOOKS = [
  { shirt: 0xd84a6a, pants: 0x3a2a3a, hair: 0x2a1a18, style: 'long', skin: 0xd89a68 }, { shirt: 0xf0f0f0, pants: 0x3a4a7a, hair: 0x4a3020, style: 'short', skin: 0xf2c09a, moustache: true, beret: 0x2a3a6a },
  { shirt: 0x4a6a5a, pants: 0x2a2a3a, hair: 0x18181c, style: 'bob', skin: 0xf0c890 }, { shirt: 0x8a7a5a, pants: 0x5a4a3a, hair: 0xb8b8c0, style: 'combover', skin: 0xf2c09a, tie: true },
  { shirt: 0x5a5ad8, pants: 0x2a2a4a, hair: 0x7a3a18, style: 'bob', skin: 0x8a5a3a, glasses: true }, { shirt: 0xff9d3d, pants: 0x6a8a4a, hair: 0xd86a2a, style: 'spiky', skin: 0xf6d0b0 },
  { shirt: 0x3ab0c8, pants: 0x3a3a4a, hair: 0x222228, style: 'long', skin: 0xc88a5a, glasses: true }, { shirt: 0x9a4dc8, pants: 0x2a2a3a, hair: 0x301818, style: 'long', skin: 0xc88a5a, beret: 0xd8344a },
  { shirt: 0xf4f8ff, pants: 0x4a4a5a, hair: 0xe8e8f0, style: 'spiky', skin: 0xf2c09a, glasses: true }];
// Where a teacher stands in their room, and where you stand to talk to them
export function classSpot(id) {
  const { rect: [x0, z0, x1, z1], board } = ROOMS.find(r => r.id === id), u = (x1 - x0) / 2, v = (z1 - z0) / 2, a = turned(id);
  return board === 'w' ? inRoom(id, 0.9, v, { yaw: a - Math.PI / 2, front: inRoom(id, 3, v) }) : inRoom(id, u, 0.95, { yaw: a + Math.PI, front: inRoom(id, u, 3) });
}
// Nick lends these out. gear is yours to keep for the week
export const GOODS = [
  { id: 'disguise', name: 'Teacher disguise', about: 'Staff barely notice you. It slips off if you run.' },
  { id: 'pass', name: 'Forged hall pass', about: 'Convinces one chaser. Not the Resource Officer.' },
  { id: 'drink', name: 'Energy drink', about: 'Health and quicker cooldowns.' },
  { id: 'shoes', gear: true, name: 'Running shoes', about: 'You sprint 8% faster.' },
  { id: 'socks', gear: true, name: 'Sneaky socks', about: 'The notice bar fills slower.' },
  { id: 'gloves', gear: true, name: 'Boxing gloves', about: 'Punches hit much harder.' },
];
export const PLACES = { paxton: SPOTS.toPaxton, nick: SPOTS.toNick, doris: SPOTS.toDoris, yoder: classSpot('photo').front, arjun: SPOTS.toArjun, door: SPOTS.door };
const BATHROOMS = [['divA', 'boys1'], ['divB', 'boys2']].map(([q, id]) => { const { rect: [, z0, x1] } = ROOMS.find(r => r.id === id); return { q, ...inRoom(id, 3.3, 4.9), x1, z0 }; });
export const pt = ({ f, x, z }) => [f, x, z];
const RENAMED = { Spanish: 'English', Japanese: 'German' }; // classes in older saves

export class Campus {
  contacts = SIDE_QUESTS ? ['Arjun', 'Nick', 'Zoe', 'Beto'] : ['Arjun', 'Nick'];
  constructor(sim, save) {
    this.sim = sim; sim.story = this; this.schedule = save?.schedule && Object.keys(save.schedule).length ? Object.fromEntries(Object.entries(save.schedule).map(([k, v]) => [k, RENAMED[v] || v])) : { 1: 'English', 2: 'Art', 3: 'Science' };
    this.shifts = 0; // worked for Paxton today
    this.favours = 1; // things Nick will lend you today
    sim.known = { 1: true, 2: true, 3: true }; sim.cap = 5; this.hits = 0;
  }
  cast(teachers) {
    const s = this.sim;
    addTeachers(s, teachers || [['average', 0], ['karen', 0], ['average', 0], ['average', 1], ['karen', 1], ['average', 1]]);
    addRollers(s);
    this.arjun = s.add({ name: 'Arjun', look: ARJUN, ...SPOTS.arjun, talk: () => this.talkArjun() });
    this.paxton = s.add({ name: 'Paxton', look: PAXTON, ...SPOTS.paxton, yaw: Math.PI, talk: () => this.talkPaxton() });
    this.nick = s.add({ name: 'Nick', look: NICK, ...SPOTS.nick, yaw: Math.PI * 0.8, talk: () => this.shop() });
    this.doris = s.add({ name: 'Doris', look: { shirt: 0xf8f8f8, pants: 0x8ab0d8, hair: 0xc8c8d0, style: 'bob', skin: 0xf2c09a }, ...SPOTS.doris, yaw: Math.PI, talk: () => this.talkDoris() });
    Object.entries(CLASSES).forEach(([name, c], i) => {
      if (name !== 'Photography' && !Object.values(this.schedule).includes(name)) return;
      const at = classSpot(c.room), who = s.add({ name: c.who, look: name === 'Photography' ? YODER : TEACHER_LOOKS[i % TEACHER_LOOKS.length], x: at.x, z: at.z, f: at.f, yaw: at.yaw });
      who.talk = () => this.talkTeacher(name, who);
      if (name === 'Photography') this.yoder = who;
    });
    if (SIDE_QUESTS) for (const b of BATHROOMS) {
      b.done = !!s.quests[b.q]; if (b.done) this.divide(b);
      s.spots.push({ ...b, text: 'Press E to install the dividers', get shown() { return s.bag.dividers > 0 && !s.quests[b.q]; }, use: () => this.install(b) });
    }
  }
  addDrCat(pool = SPOTS.vpRound, { x, z } = SPOTS.vpUp) { this.vp = this.sim.add({ name: 'Dr. Cat', type: 'vp', staff: true, look: VP_LOOK, mode: 'roam', x, z, f: 1, pool: pool.map(pt) }); }
  door(id) { return this.sim.world.doors.find(d => d.id === id); }
  lock(id, text) { const d = this.door(id); d.locked = text; d.keyed = true; d.open = false; }
  unlock(id) { this.door(id).locked = null; }

  // ---- People ----
  talkArjun() { this.sim.say([{ who: 'Arjun', text: this.sim.nav.pick(['I am not here. I am in Biology. If anyone asks.', 'If you hide in a trash bin, check for a kid first. Trust me.', 'Karen yells, more teachers come. Take Karen out first.']) }], null, this.arjun); }
  talkPaxton() {
    if (!this.coffeeOpen()) return this.sim.say([{ who: 'Paxton', text: 'We hire students in Study Hall and after Block 3. Come back then.' }], null, this.paxton);
    const again = this.shifts > 0; let work = false;
    this.sim.say([{ who: 'Paxton', text: again ? 'You already did your shift today, and I owe you one. Another? Only if you want to.' : 'Want a shift? Read the order, press the right keys, do not make eye contact.', choices: [again ? 'Another shift' : 'Work a shift', 'Not now'], pick: (_, i) => { work = i === 0; } }],
      () => { if (work) this.sim.play(new Coffee(this.sim), g => { this.shifts++; this.shiftDone(g); }); }, this.paxton);
  }
  // After a shift she always has something to say
  shiftDone(g) {
    const s = this.sim, good = g.score >= 0.6;
    s.say([{ who: 'Paxton', text: good ? 'Good work. Take an energy drink for the road.' : 'Well. Nobody was scalded. Thanks for trying.' }], () => { if (good) { s.bag.drink++; s.emit('use', 'drink'); s.emit('toast', 'You got an energy drink'); } }, this.paxton);
  }
  coffeeOpen() { return true; }
  talkDoris() {
    const s = this.sim;
    if (!this.lunchOpen()) return s.say([{ who: 'Doris', text: 'Lunch is at lunch, sweetheart.' }], null, this.doris);
    s.say([{ who: 'Doris', text: 'Eat them. Do not throw them. Everybody always throws them.', choices: ['Carrots, please', 'Mystery stew', 'Nothing'], pick: (_, i) => {
      if (i === 0) { s.bag.carrot = Math.max(s.bag.carrot, 8); s.emit('use', 'carrot'); s.emit('toast', 'Carrots: left click to throw'); }
      if (i === 1) { s.health = s.maxHealth; s.emit('use', 'stew'); s.emit('toast', 'It moved. Health restored'); }
    } }], null, this.doris);
  }
  lunchOpen() { return true; }
  talkTeacher(name, who) { if (name === 'Photography') return this.showPhotos(who); this.sim.say([{ who: who.name, text: 'Free period. Leave me alone with my thoughts.' }], null, who); }
  showPhotos(who) {
    const s = this.sim, best = [...s.photos].sort((a, b) => b.stars - a.stars)[0], prize = reward(s);
    if (prize) return s.say([...(best ? [{ who: who.name, text: `"${best.caption}." Oh, that is ART.` }] : []), { who: who.name, text: prize.text }], () => { s.photos = []; prize.give(); }, who);
    if (!best) return s.say([{ who: who.name, text: 'Got any candids? F raises the camera, the mouse wheel zooms, left click takes it. The more embarrassing, the better the art.' }], null, who);
    s.say([{ who: who.name, text: `"${best.caption}." Oh, that is ART.` }, { who: who.name, text: nextReward(s) }], () => { s.photos = []; }, who);
  }

  // ---- Nick lends things out, a set number a day ----
  goods() {
    const s = this.sim, list = GOODS.filter(g => !(g.gear && s.gear.has(g.id))).map(g => ({ ...g, take: () => { if (g.gear) s.gear.add(g.id); else s.bag[g.id]++; } }));
    if (SIDE_QUESTS && s.quests.dividers === 'on') list.unshift({ name: 'Urinal dividers', free: true, about: 'For both boys bathrooms. A gift to humanity.', take: () => { s.bag.dividers = 2; s.quests.dividers = 'got'; s.emit('toast', `Install them in the boys bathrooms: ${WORDS.bathrooms}, first and second floor`, 6); } });
    return list;
  }
  shop(page = 0, hello = 'Welcome to the Student Club. There is no club. What do you need?') {
    const s = this.sim, all = this.goods().filter(g => g.free || this.favours > 0), list = all.slice(page * 4, page * 4 + 4), more = all.length > 4;
    if (!all.length) return s.say([{ who: 'Nick', text: 'You have had your lot for today. I am a club, not a warehouse. Come back tomorrow.' }], null, this.nick);
    let next = null;
    s.say([{ who: 'Nick', text: hello, choices: [...list.map(g => g.name), ...(more ? ['More'] : []), 'Leave'], about: list.map(g => g.about), pick: (_, i) => {
      const g = list[i];
      if (!g) { if (more && i === list.length) next = () => this.shop((page + 1) % Math.ceil(all.length / 4), 'I have other things. Do not ask where from.'); return; }
      if (!g.free) this.favours--;
      g.take(); s.emit('use', g.id);
      const left = this.favours; next = () => { if (left > 0) this.shop(0, `${g.name}. ${g.about} You can take ${left} more.`); else s.say([{ who: 'Nick', text: `${g.name}. ${g.about} You did not get it from me.` }], null, this.nick); };
    } }], () => next?.(), this.nick);
  }

  // ---- Phone contacts: tips and side quests ----
  call(i) {
    const s = this.sim, q = s.quests, name = this.contacts[i], reply = t => s.text(name, t);
    if (name === 'Arjun') reply(this.tip?.() || 'lie low. drink water. buy socks');
    if (name === 'Nick') reply(this.favours > 0 ? WORDS.nick + '. shoes, socks, gloves, disguises, hall passes. borrow something' : 'you had your lot today. tomorrow');
    if (name === 'Zoe') { q.photo ||= 'on'; reply(q.photo === 'done' ? 'that photo is my lock screen now' : 'I need a photo of a teacher ON THE FLOOR. phone out, left click'); }
    if (name === 'Beto') {
      q.dividers ||= 'on';
      reply({ on: 'the boys bathrooms have NO DIVIDERS. nick has some. put them in and the janitor will love you forever', got: 'you got them?? one set in the first floor boys room, one upstairs. ' + WORDS.bathrooms, done: 'I went in there and wept. the janitor says you are good now' }[q.dividers]);
    }
    s.phone.unread = 0;
  }
  photo(q) {
    if (!SIDE_QUESTS || this.sim.quests.photo !== 'on' || !q.staff || !['trip', 'slam', 'flat'].includes(q.fall)) return;
    this.sim.quests.photo = 'done'; this.sim.text('Zoe', 'THIS IS PERFECT. i owe you forever');
  }
  divide({ x1, z0, f }) { for (let i = 0; i < 3; i++) this.sim.decor.push({ x0: x1 - 0.8, x1: x1 - 0.1, y0: f * 4 + 0.5, y1: f * 4 + 1.6, z0: z0 + 4.07 + i * 0.8, z1: z0 + 4.13 + i * 0.8, tex: 'plain', tint: 0x3a8ad8 }); }
  install(b) {
    const s = this.sim; s.quests[b.q] = true; s.bag.dividers--; this.divide(b); s.emit('pickup', b);
    if (s.bag.dividers > 0) return s.emit('toast', 'Dignity restored. One bathroom to go');
    s.quests.dividers = 'done'; s.player.fitness++; s.text('Beto', 'YOU DID IT. the janitor cried. says you can run in the halls whenever you want');
    s.emit('toast', 'Dividers installed. The Janitor will never chase you again', 5);
  }
  carroted(who) {
    if (!this.bet || who === this.arjun) return;
    if (++this.hits === 5) { this.bet = false; this.sim.text('Arjun', 'FIVE. you are a monster. i am so proud'); }
    else if (this.hits < 5) this.sim.emit('toast', `Carrot contest: ${this.hits} of 5`);
  }
  students(where) {
    const s = this.sim, spots = SPOTS.lunch.map(pt);
    for (const q of s.people) if (q.student) q.extra = true; // drift off once out of sight
    if (where === 'halls') addStudents(s, 8); else if (where === 'lunch') addStudents(s, 10, spots);
  }
  get notes() { // small print under the objective
    const q = SIDE_QUESTS ? this.sim.quests : {}, out = [];
    if (this.bet) out.push(`Carrot contest: ${this.hits} of 5`);
    if (q.photo === 'on') out.push('Zoe: photo of a teacher on the floor');
    if (q.dividers === 'on') out.push('Beto: get dividers from Nick');
    if (q.dividers === 'got') out.push('Beto: install dividers in the boys bathrooms');
    return out;
  }
  // Marched off to Student Services for a talking-to, which costs you time
  marched() {
    const s = this.sim; s.minutes += LECTURE; const { x, z, f, yaw } = SPOTS.services; s.player.warp(x, z, f, yaw); s.health = Math.max(s.health, s.maxHealth * 0.6); s.shots = [];
  }
  update() {}
  caught() { this.marched(); this.sim.emit('toast', `Caught! A ${LECTURE}-minute lecture in Student Services`, 4); }
  escaped() { this.sim.emit('toast', 'You lost them. Athleticism up'); }
}

// Free roam, and the west hall practice area
export class FreeRoam extends Campus {
  constructor(sim, phase, spawn, save) {
    super(sim, save); this.spawn = spawn; this.phase = phase;
    this.goal = phase ? 'Practise getting away' : 'Free roam';
    this.hint = phase ? 'You are skipping class. Get spotted, then try 1 juke, 2 hit-stick, 3 spin. Left click punches' : WORDS.roam;
    sim.rules = { skip: !!phase, staff: true, phone: true };
    if (phase) { addTeachers(sim, [['average', 0], ['karen', 0], ['average', 0]]); this.contacts = null; return; }
    this.favours = 99; this.cast([['average', 0], ['karen', 0], ['average', 0], ['average', 1], ['karen', 1], ['average', 1], ['average', 0]]);
    this.addDrCat(); this.students('halls'); this.bet = SIDE_QUESTS;
  }
  caught() { this.marched(); if (this.phase) this.sim.player.warp(this.spawn.x, this.spawn.z, this.spawn.f, this.spawn.yaw); this.sim.emit('toast', 'Caught! Try again'); }
}
