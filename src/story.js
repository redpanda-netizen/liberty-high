// Monday: the tutorial, then Chapter One. Names are placeholders.
import { roomAt, SPOTS, WORDS } from './layout.js';
import { addTeachers, addStudents, addRollers, ESCAPE_TIME } from './sim.js';

const ARJUN = { shirt: 0x2fc0a0, pants: 0x3a4a7a, hair: 0x2a1a14, style: 'spiky', skin: 0xb87a4a, backpack: 0xff9d4d };
export const YODER = { shirt: 0x9a4dc8, pants: 0x2a2a3a, hair: 0x6a4a2a, style: 'long', skin: 0xf2c09a, glasses: true, moustache: true };
const PHAM = { shirt: 0x5a9a5a, pants: 0x6a5a40, hair: 0x222228, style: 'short', skin: 0xf0c890, glasses: true, tie: true };
// An invented cartoon villain: hair in two pointed buns like cat ears, cat-eye glasses, emerald blazer, pearls
export const VP_LOOK = { shirt: 0x1f9a78, pants: 0x2a2444, hair: 0x18181f, style: 'cat', skin: 0xc88a5a, glasses: 'cat', lips: 0xd0284a, skirt: true, pearls: true, big: true };
const { desk: DESK, byDesk: BY_DESK, front: FRONT, cap: CAP, machines: MACHINES } = SPOTS; // where things are: see maps/

const CLASSES = [
  { block: 1, options: ['English', 'French', 'German'] },
  { block: 2, options: ['Photography', 'Art', 'Computer Lab'] },
  { block: 3, options: ['Science', 'Room 201: History', 'Room 204: Math'] },
];
const LESSONS = [
  [1, 'Juke', 'Press 1 to fake them out. They stumble right past you.'],
  [2, 'Hit-stick', 'Press 2 to slam them into a locker. Hard hit, long cooldown.'],
  [3, 'Spin', 'Press 3 to spin around them. They trip over their own feet.'],
];

export class Monday {
  constructor(sim) {
    this.sim = sim; sim.story = this; sim.cap = 3;
    sim.canFight = sim.reinforce = sim.canSneak = false; // Monday keeps it simple: ordinary teachers, no fighting back
    addTeachers(sim, [['average', 0], ['karen', 0], ['average', 0], ['average', 1], ['karen', 1], ['average', 1]]);
    addRollers(sim, true); addStudents(sim, 6);
    this.arjun = sim.add({ name: 'Arjun', look: ARJUN, ...MACHINES });
    this.yoder = sim.add({ name: 'Mr. Yoder', look: YODER, ...SPOTS.yoder, yaw: SPOTS.yoderYaw });
    this.pham = sim.add({ name: 'Mr. Pham', look: PHAM, ...SPOTS.pham });
    this.cap = { kind: 'lenscap', name: 'the lens cap', ...CAP, shown: false, take: () => this.go('walk') };
    this.phoneItem = { kind: 'phone', name: 'your phone', ...DESK, shown: false, take: () => this.grabPhone() };
    sim.items.push(this.cap, this.phoneItem);
    this.schedule = {}; this.t = 0; this.moved = 0; this.lessonsDone = 0; this.busted = 0;
    this.go('look');
  }
  go(id) { this.id = id; this.t = 0; this.target = null; this.steps[id].enter?.call(this); this.sim.emit('step', id); }
  get goal() { return this.steps[this.id].goal; }
  get hint() { const h = this.steps[this.id].hint; return typeof h === 'function' ? h.call(this) : h; }
  update(dt, keys) { this.t += dt; if (this.sim.minutes > 479 && !this.bell) this.sim.minutes = 479; this.steps[this.id].update?.call(this, dt, keys); }
  near(x, z, f, r) { const p = this.sim.player; return p.floor === f && Math.hypot(p.pos.x - x, p.pos.z - z) < r; }

  steps = {
    // ---- Tutorial ----
    look: { goal: 'Get your bearings', hint: 'Mouse to look, WASD to walk',
      update(dt) { this.moved += this.sim.player.speed * dt; if (this.moved > 5) this.go('sprint'); } },
    sprint: { goal: 'Stretch your legs', hint: 'Hold Shift while walking to sprint',
      enter() { this.moved = 0; },
      update(dt) { const p = this.sim.player; if (p.speed > 6) this.moved += dt; if (this.moved > 0.8) this.go('crouch'); } },
    crouch: { goal: 'Keep a low profile', hint: 'Hold C to crouch. Teachers notice you from much closer in',
      update(dt) { if (this.sim.player.crouching) this.held = (this.held || 0) + dt; if (this.held > 0.4) this.go('text'); } },
    text: { goal: 'Your phone is buzzing', hint: 'Press P to read it, P again to put it away',
      enter() { this.sim.text('Arjun', `you here yet?? meet me at the vending machines. ${WORDS.machines}`); },
      update() { if (this.sim.phone.open) this.read = true; else if (this.read) this.go('cafeteria'); } },
    cafeteria: { goal: 'Meet Arjun at the vending machines', hint: 'Press E to open doors. Press M for the map',
      enter() { this.target = MACHINES; this.arjun.talk = () => this.meetArjun(); } },
    lenscap: { goal: 'Pick up the lens cap', hint: 'Look at it on the table and press Q',
      enter() { this.cap.shown = true; this.target = { ...CAP, y: 1 }; } },
    walk: { goal: 'Walk to Photography with Arjun', hint: WORDS.walk,
      enter() { this.arjun.mode = 'follow'; this.target = SPOTS.halfway; this.leg = 0; this.sim.emit('toast', 'Got the lens cap'); },
      update() {
        const p = this.sim.player;
        if (this.leg === 0 && p.pos.x < SPOTS.turnAt && p.floor === 0) { this.leg = 1; this.target = FRONT; }
        if (roomAt(p.floor, p.pos.x, p.pos.z)?.id === 'photo') this.go('yoder');
      } },
    yoder: { goal: 'Give Mr. Yoder his lens cap', hint: 'Press Space to talk',
      enter() { this.target = FRONT; this.yoder.talk = () => this.meetYoder(); } },
    services: { goal: 'Schedule your classes at Student Services', hint: WORDS.services,
      enter() { this.target = SPOTS.toPham; this.pham.talk = () => this.meetPham(); } },
    // ---- Chapter One ----
    bell: { goal: 'The bell! Get to class', hint: 'Too late. Somebody is coming',
      enter() {
        for (const q of this.sim.people) if (q.student) q.extra = true; // off to class
        this.bell = true; this.sim.minutes = 480; this.sim.emit('bell');
        this.vp = this.sim.add({ name: 'Dr. Cat', type: 'vp', staff: true, look: VP_LOOK, ...SPOTS.vpStart });
        this.next = 0;
      },
      update(dt) {
        const p = this.sim.player, v = this.vp;
        if ((this.next -= dt) <= 0) { this.next = 0.4; v.mode = 'go'; v.pace = 4.6; v.goTo(p.pos.x, p.pos.z, p.y); }
        if (v.dist(p) < 1.9) { v.stop(); v.mode = 'stand'; this.takePhone(); }
      } },
    heist: { goal: "Steal your phone back from Dr. Cat's office",
      hint() { return this.phoneItem.shown ? 'Class is in session. If staff see you in the halls, the notice bar fills. Or crouch up behind them and left click: goodnight'
        : 'Dr. Cat is taking it upstairs. Keep your distance'; },
      enter() {
        this.sim.rules = { skip: true, staff: true, phone: true }; this.sim.canSneak = true;
        this.target = BY_DESK;
        if (!this.phoneItem.shown) this.toOffice();
      },
      update() { // a chase can interrupt the walk upstairs, so start it again afterwards
        if (!this.phoneItem.shown && this.vp.mode === 'roam') this.toOffice();
      } },
    getaway: { goal: 'Get out of there!', hint: 'Stay on your feet',
      update(dt) {
        const s = this.sim, p = s.player;
        if (!this.released && (this.lessonsDone > 0 || roomAt(p.floor, p.pos.x, p.pos.z)?.id !== 'vp')) { this.released = true; this.pack.slice(1).forEach(q => s.join(q)); }
        this.gap = Math.max(0, (this.gap || 0) - dt);
        if (this.lessonsDone >= 3) return this.go('escape');
        if (!p.hiding) p.safe = Math.max(p.safe, 0.3); // nobody can grab you until you know all three moves
        if (s.lesson || this.gap > 0 || p.hiding) return;
        const [n, name, text] = LESSONS[this.lessonsDone];
        const who = s.staff.find(q => q.mode === 'chase' && q.stun <= 0 && q.dist(p) < 3.2 && s.world.physics.sight(p.pos.x, p.y + 1.5, p.pos.z, q.pos.x, q.y + 1.5, q.pos.z));
        if (!who) return;
        s.known[n] = true; s.cool[n] = 0;
        s.lesson = { n, name, text, then: () => { this.lessonsDone++; this.gap = 1; } };
      } },
    escape: { goal: 'Lose them', hint: `Stay out of sight for ${ESCAPE_TIME} seconds. Hide in open lockers, trash bins or under the stairs, but not while they can see you`,
      enter() { // a head start: everyone who was after you is on the floor
        for (const q of this.sim.staff) if (q.mode === 'chase') q.knock(q.fall || 'trip', Math.max(q.stun, 3.5));
        this.sim.emit('toast', "They're down. RUN!");
      } },
    exit: { goal: 'Leave through the front doors', hint: 'The last bell rang. Nobody can stop you now. Press E at the doors',
      enter() {
        const s = this.sim;
        s.rules = { skip: false, staff: false, phone: false };
        s.minutes = 885; s.emit('bell');
        this.target = SPOTS.door;
        this.arjun.warp(SPOTS.arjunExit.x, SPOTS.arjunExit.z, 0); this.arjun.mode = 'stand'; this.arjun.home = 0;
        this.arjun.talk = () => s.say([
          { who: 'Arjun', text: 'You mugged the vice principal. On a MONDAY.' },
          { who: 'You', text: 'It was my phone.' },
          { who: 'Arjun', text: 'Go home before anybody counts the phones on that desk.' }], null, this.arjun);
        s.text('Arjun', 'did you just hit-stick a TEACHER');
        s.text('Arjun', 'last bell. front doors. go go go');
        s.text('Arjun', 'also dr. cat is hiding something. three pieces of evidence would end this');
        const d = s.world.doors.find(q => q.id === 'entrance');
        d.locked = null; d.exit = 'Press E to go home'; d.leave = () => { s.emit('dayDone', { schedule: this.schedule }); };
      } },
  };

  meetArjun() {
    this.arjun.talk = null;
    this.sim.say([
      { who: 'Arjun', text: 'There you are! The machine ate my dollar. Then it ate my other dollar.' },
      { who: 'You', text: 'Why did you give it the second one?' },
      { who: 'Arjun', text: 'Revenge.' },
      { who: 'Arjun', text: "Hey, somebody left a lens cap on that table. Mr. Yoder loses one a week. Grab it, he'll love you." },
    ], () => this.go('lenscap'), this.arjun);
  }
  meetYoder() {
    this.yoder.talk = null; this.arjun.mode = 'stand'; this.arjun.stop();
    this.sim.say([
      { who: 'Mr. Yoder', text: 'My lens cap! I have been photographing the inside of my own bag all morning.' },
      { who: 'Mr. Yoder', text: 'If you ever get a funny candid shot around here, show me. I need this. I ask nothing.' },
      { who: 'Arjun', text: "I've got class here. You still need a schedule, right? Student Services, before the bell." },
      { who: 'Arjun', text: 'And watch out for Dr. Cat. I once saw a kid lose a phone in the middle of calling an ambulance.' },
    ], () => { this.arjun.mode = 'go'; this.arjun.pace = 2; this.arjun.goTo(SPOTS.seat.x, SPOTS.seat.z, 0); this.go('services'); }, this.yoder);
  }
  meetPham() {
    this.pham.talk = null;
    this.sim.say([
      { who: 'Mr. Pham', text: 'Welcome to Student Services. Everything is full. What would you like?' },
      ...CLASSES.map(({ block, options }) => ({ who: 'Mr. Pham', text: `Block ${block}?`, choices: options, pick: c => { this.schedule[block] = c; } })),
      { who: 'Mr. Pham', text: 'Done. You now have ten seconds to get to a class on the other side of the building.' },
    ], () => this.go('bell'), this.pham);
  }
  takePhone() {
    const s = this.sim;
    s.say([
      { who: 'Dr. Cat', text: 'The bell has rung. And yet here you are. Standing. Recreationally.' },
      { who: 'You', text: 'I was literally just getting my sched-' },
      { who: 'Dr. Cat', text: 'Is that a PHONE in your pocket? Mine now. It will live on my desk. Upstairs. With the others.' },
      { who: 'Dr. Cat', text: 'Get to class. If I catch you in my hallway, or anywhere near my office, you are EXPELLED.' },
    ], () => { s.phone.has = s.phone.open = s.phone.camera = false; s.emit('taken'); this.go('heist'); }, this.vp);
  }
  toOffice() {
    const v = this.vp;
    v.mode = 'go'; v.pace = 3.6; v.goTo(BY_DESK.x, BY_DESK.z, 4);
    v.then = () => {
      this.phoneItem.shown = true; v.mode = 'roam'; v.wait = 1.5; v.glance = 0;
      v.pool = SPOTS.vpMonday.map(q => [q.f, q.x, q.z]); // stays close by
      this.sim.emit('toast', 'Dr. Cat dropped off your phone');
    };
  }
  grabPhone() {
    const s = this.sim;
    s.phone.has = true; s.minutes = Math.max(s.minutes, 500);
    if (s.chase) s.endChase();
    // One teacher walks in on you; two more are waiting in the rooms either side
    this.pack = s.staff.filter(q => q.type !== 'vp').sort((a, b) => b.floor - a.floor).slice(0, 3);
    SPOTS.pack.forEach(({ x, z }, i) => { const q = this.pack[i]; q.warp(x, z, 1); q.stun = 0; q.fall = null; q.mode = 'stand'; });
    for (const d of s.world.doors) if (SPOTS.packDoors.includes(d.id)) d.open = false;
    this.lessonsDone = 0; this.released = false;
    this.go('getaway');
    s.startChase(3, [this.pack[0]], 'Stealing your phone back', true);
    this.pack[0].shout('What are you doing in HERE?!');
  }
  caught() {
    const s = this.sim, p = s.player;
    if (['getaway', 'escape'].includes(this.id) || roomAt(p.floor, p.pos.x, p.pos.z)?.staffOnly) return this.again();
    p.warp(SPOTS.services.x, SPOTS.services.z, 0, SPOTS.services.yaw);
    s.emit('toast', 'Caught! Marched back to Student Services');
  }
  // Caught at the desk or with the phone: it goes back on the desk, and you go back to the bell. The tutorial stays done
  again() {
    const s = this.sim, { x, z, yaw } = SPOTS.services; this.busted++;
    if (s.phone.has) { s.phone.has = s.phone.open = s.phone.camera = false; this.phoneItem.shown = true; }
    s.lesson = null; s.known = { 1: false, 2: false, 3: false }; s.cool = { 1: 0, 2: 0, 3: 0 }; this.lessonsDone = 0; this.gap = 0;
    for (const q of s.staff) { q.mode = 'roam'; q.alert = 0; q.stop(); }
    s.minutes = 480; s.health = s.maxHealth; s.player.warp(x, z, 0, yaw); this.go('heist');
    s.emit('busted', { title: 'Caught!', text: "Your phone is back on Dr. Cat's desk.\nYou are back at the bell, outside Student Services. Try again." });
  }
  escaped() { if (this.id === 'escape' || this.id === 'getaway') { this.sim.known = { 1: true, 2: true, 3: true }; this.go('exit'); } else this.sim.emit('toast', 'You lost them'); }
}
