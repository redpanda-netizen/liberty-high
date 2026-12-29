// Tuesday to Friday. Names and dialogue are all here or in campus.js.
import { Campus, PLACES, SIDE_QUESTS, classSpot, pt } from './campus.js';
import { CLASSES } from './minigames.js';
import { startDuel } from './brawl.js';
import { ROOMS, SCHOOL, SPAWN, SPOTS, WORDS } from './layout.js';

export const DAYS = ['', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
export const EVIDENCE = ['A crate of confiscated phones, with price tags', 'The budget: dividers $4,000, crossed out, "portrait of me"', 'A tape: "Memo to self. Sell phones. Blame janitor"'];
const at = (h, m = 0) => h * 60 + m;
export const PERIODS = [
  { name: 'Before school', start: at(8), end: at(8, 30) }, { name: 'Block 1', block: 1, start: at(8, 30), end: at(9, 30) },
  { name: 'Study Hall', start: at(9, 30), end: at(10, 30) }, { name: 'Block 2', block: 2, start: at(10, 30), end: at(11, 30) },
  { name: 'Lunch', start: at(11, 30), end: at(12, 15) }, { name: 'Block 3', block: 3, start: at(12, 15), end: at(13, 15) },
  { name: 'Free period', start: at(13, 15), end: at(14, 45) }, { name: 'After the last bell', start: at(14, 45), end: 1e9 },
];
const STUDY = 2, LUNCH = 4, FREE = 6;

// The evidence hunt for each day, as a list of steps
const HUNT = {
  2: {
    meet: { goal: `Find Arjun in the ${WORDS.meet}`, hint: 'Arjun has news', target: () => PLACES.arjun, talk: [
      { who: 'Arjun', text: 'OK. My cousin bought a phone off some guy. It was HER phone. The one Dr. Cat confiscated last year.' }, { who: 'You', text: 'Dr. Cat is selling them?' },
      { who: 'Arjun', text: 'Something is in the janitor closet. Paxton at the coffee shop has a key. Work a shift and ask nicely.' },
      { who: 'Arjun', text: 'And you can fight back now. Left click. I have been practising on my pillow.' }], next: 'shift' },
    shift: { goal: 'Work a shift at the coffee shop', hint: `${WORDS.coffee}. Then ask Paxton about the key`, target: () => PLACES.paxton, wait: d => !d.shifts && !d.coffeeOpen() && 'Paxton needs help in Study Hall and after Block 3' },
    search: { goal: 'Search the janitor closet', hint: WORDS.closet, target: () => SPOTS.toCrate, item: { kind: 'crate', name: 'the crate of phones', ...SPOTS.crate, y: 0 } },
    boss: { type: 'janitor', at: SPOTS.janitor, level: 2, why: 'You tracked mud in the closet', shout: 'Who is in MY CLOSET?' },
    start(d) { d.lock('janitor', 'Locked. Paxton at the coffee shop has a key'); d.lock('records', 'Locked. Staff records'); d.sim.text('Arjun', `${WORDS.meet}. now. big news`); },
  },
  3: {
    meet: { goal: `Find Arjun in the ${WORDS.meet}`, hint: 'Arjun knows where to look next', target: () => PLACES.arjun, talk: [
      { who: 'Arjun', text: 'The school got four thousand dollars for bathroom dividers. Have you SEEN a divider?' }, { who: 'You', text: 'I have seen things I cannot unsee.' },
      { who: 'Arjun', text: 'The budget is in the Records Room, upstairs. Nick in the Student Club copied the key.' },
      { who: 'Arjun', text: 'Somebody very large guards that hall. Do not try to tackle him. I tried to high-five him and I lost a week.' }], next: 'key' },
    key: { goal: 'Get the Records Room key from Nick', hint: WORDS.club, target: () => PLACES.nick },
    search: { goal: 'Search the Records Room', hint: `${WORDS.records}. Staff only, so do not be seen`, target: () => SPOTS.toFile, item: { kind: 'file', name: 'the budget file', ...SPOTS.file } },
    boss: { type: 'buff', at: SPOTS.buff, level: 3, why: 'Stealing records', shout: 'PUT. THE PAPERWORK. DOWN.' },
    start(d) { d.lock('records', 'Locked. Nick might have a key'); d.sim.text('Arjun', `found the money. or where it went. ${WORDS.meet}`); },
    goods: d => d.step === 'key' ? [{ id: 'key', name: 'Records Room key', free: true, about: 'It is a copy of a copy. Jiggle it.', take: () => { d.unlock('records'); d.go('search'); } }] : [],
  },
  4: {
    meet: { goal: `Find Arjun in the ${WORDS.meet}`, hint: 'One piece left', target: () => PLACES.arjun, talk: [
      { who: 'Arjun', text: 'Dr. Cat records memos. On TAPE. Like a movie villain.' }, { who: 'Arjun', text: 'The tape recorder is in the Staff Lounge. There are always teachers in there, so borrow a disguise from Nick. And walk. Teachers never run.' },
      { who: 'You', text: 'Anything else?' }, { who: 'Arjun', text: 'Dr. Cat put a Gorlock on guard up there. One of the wheelchair ones. He can stand up. Do not make him stand up.' }], next: 'search' },
    search: { goal: 'Take the tape from the Staff Lounge', hint: `${WORDS.lounge}. A disguise from Nick (key 6) helps. Walk, never run`, target: () => SPOTS.toTape, item: { kind: 'tape', name: 'the tape recorder', ...SPOTS.tape } },
    boss: { type: 'gorlock', at: SPOTS.gorlock, burst: 'loungeB', level: 4, why: 'Stealing the tape', shout: 'GORLOCK IS ON GUARD DUTY! GORLOCK EVEN MISSED LUNCH!' },
    start(d) { d.sim.text('Arjun', `last piece. ${WORDS.meet}. also there are hoofprints??`); },
    teachers: [['average', 1, SPOTS.loungeA.map(pt)], ['karen', 1, SPOTS.loungeB.map(pt)]],
  },
};

export class SchoolDay extends Campus {
  constructor(sim, save) {
    super(sim, save); this.day = save.day; this.hunt = HUNT[this.day]; this.step = 'meet'; this.done = {}; this.i = -1; this.track = false;
    sim.minutes = PERIODS[0].start; sim.clockRate = 0.5;
    this.cast([['average', 0], ['karen', 0], ['average', 0], ['average', 1], ['karen', 1], ['average', 1], ...(this.hunt.teachers || [])]);
    this.addDrCat();
    this.item = { ...this.hunt.search.item, shown: false, take: () => this.grab() }; sim.items.push(this.item);
    this.hunt.start(this); this.checkpoint(null);
    this.update(0);
  }
  go(step) { this.step = step; this.item.shown = step === 'search'; this.track = true; this.sim.emit('step', step); }
  get period() { return PERIODS[this.i]; }
  coffeeOpen() { return this.i === STUDY || this.i >= FREE; }
  lunchOpen() { return this.i === LUNCH; }

  update(dt, keys, pressed) {
    const s = this.sim;
    const i = PERIODS.findIndex(p => s.minutes < p.end);
    if (i !== this.i) this.enter(i);
    if (pressed?.has('KeyT') && this.lesson) { this.track = !this.track; s.emit('toast', this.track ? 'Marker: the evidence' : 'Marker: class'); }
    // You cannot be late: the clock waits at the bell until you sit down, and nobody minds you being in the halls
    if (this.frozen) s.minutes = this.period.start;
    s.rules.skip = false; s.rules.staff = true; s.rules.phone = i > 0 && i !== LUNCH && i < 7 && !this.frozen;
    if (this.step === 'flee' && !s.chase) this.safe(); // talked your way out with a hall pass
    if (s.minutes > at(16)) s.minutes = at(16);
    const d = this.door('entrance');
    d.locked = this.step !== 'done' ? "You can't go home without today's evidence" : this.i < FREE ? 'Block 3 first, then home' : null;
    d.exit = d.locked ? null : 'Press E to go home'; d.leave = () => s.emit('dayDone', { schedule: this.schedule });
  }
  enter(i) {
    const s = this.sim, first = this.i < 0; this.i = i;
    const p = this.period;
    if (!first) { s.emit('bell'); s.emit('toast', p.block ? `${p.name}: ${this.schedule[p.block]}` : p.name); }
    if (p.block) this.track = false;
    this.students(p.block ? null : i === LUNCH ? 'lunch' : 'halls');
    const monitor = s.staff.find(q => q.type === 'average' && q.beat === 0); if (monitor) { monitor.pool = i === LUNCH ? SPOTS.monitor.map(pt) : null; monitor.stop(); }
    this.bet = SIDE_QUESTS && i === LUNCH; this.hits = 0;
    if (i === LUNCH) s.text('Arjun', this.bet ? 'bet you can\'t hit 5 people with carrots. doris has them' : 'doris has carrots. i am not saying throw them');
  }

  get frozen() { const p = this.period; return !!p.block && !this.done[p.block]; }
  // The class you should be in now, or could sit down in early
  get lesson() {
    const p = this.period, next = PERIODS[this.i + 1];
    if (p.block && !this.done[p.block]) return p.block;
    if (next?.block && !this.done[next.block] && (this.step === 'done' || this.waiting)) return next.block;
    return null;
  }
  get plan() { const h = this.hunt[this.step]; return this.step === 'shift' && this.shifts ? { ...h, goal: 'Ask Paxton for the closet key', hint: `You already worked your shift. ${WORDS.coffee}` } : h; }
  get waiting() { return this.plan?.wait?.(this) || null; }
  get onClass() { return this.lesson && !(this.track && this.step !== 'done' && !this.waiting); }
  get goal() {
    if (this.duel) return `Beat ${this.duel.who.name}`;
    if (this.sim.chase && this.step === 'flee') return 'Get away with the evidence';
    if (this.onClass) return `${PERIODS.find(p => p.block === this.lesson).name}: ${this.schedule[this.lesson]}`;
    return this.step === 'done' ? 'Head home through the front doors' : this.step === 'flee' ? 'Get away with the evidence' : this.plan.goal;
  }
  get hint() {
    if (this.duel) return this.duel.who.mode === 'fight' ? 'Left click to punch. Step back when they wind up. Nobody will chase you for this' : 'Talk to them for a rematch. You cannot move on until you win';
    const n = this.lesson;
    if (this.onClass) {
      const c = CLASSES[this.schedule[n]], r = ROOMS.find(q => q.id === c.room);
      return `${this.waiting ? this.waiting + '. ' : ''}See ${c.who}, ${r.f ? 'second' : 'first'} floor. ${this.frozen ? 'No rush: the clock is stopped until you sit down' : 'You can sit down early'}`;
    }
    return this.step === 'done' ? 'Evidence safe. Press E at the doors' : this.step === 'flee' ? 'Lose them, or knock them flat' : this.waiting || this.plan.hint;
  }
  get notes() {
    const out = super.notes;
    if (this.lesson && this.step !== 'done') out.unshift(this.onClass ? `T: track the evidence (${this.waiting ? 'not yet' : this.plan?.goal || 'run'})` : 'T: track your class');
    return out;
  }
  get target() {
    if (this.duel) return this.duel.who.mode === 'fight' ? null : classSpot(CLASSES[this.schedule[this.duel.n]].room).front;
    if (this.step === 'flee') return null;
    if (this.onClass) return classSpot(CLASSES[this.schedule[this.lesson]].room).front;
    return this.step === 'done' ? PLACES.door : this.plan.target(this);
  }
  tip() { return this.step === 'done' ? 'we have it!! go home before somebody notices' : this.step === 'flee' ? 'RUN' : `${this.plan.goal}. ${this.waiting || this.plan.hint}`.toLowerCase(); }

  talkArjun() {
    if (this.step !== 'meet') return super.talkArjun();
    this.sim.say(this.hunt.meet.talk, () => this.go(this.hunt.meet.next), this.arjun);
  }
  // Paxton lends you the key after a shift, whether you worked it before or after Arjun told you why
  talkPaxton() { if (this.step === 'shift' && this.shifts) this.askKey(); else super.talkPaxton(); }
  shiftDone(g) { if (this.step === 'shift') this.askKey(); else super.shiftDone(g); }
  askKey() {
    this.sim.say([{ who: 'You', text: 'Hey, can I borrow the janitor closet key? For... mop reasons.' }, { who: 'Paxton', text: 'Take it. That closet has been humming all year and nobody will tell me why.' }], () => { this.unlock('janitor'); this.go('search'); this.sim.emit('use', 'key'); this.sim.emit('toast', 'You got the janitor closet key', 4); }, this.paxton);
  }
  goods() { return [...(this.hunt.goods?.(this) || []), ...super.goods()]; }
  talkTeacher(name, who) {
    const n = +Object.keys(this.schedule).find(k => this.schedule[k] === name), p = this.period, next = PERIODS[this.i + 1];
    const now = n && !this.done[n] && (p.block === n || next?.block === n);
    if (!now || this.sim.chase) return super.talkTeacher(name, who);
    if (this.duel) return this.sim.say([{ who: who.name, text: 'Back for more? GOOD. I have been stretching.' }], () => this.fight(), who);
    this.sim.say([{ who: who.name, text: 'On time? In THIS school? Sit down.' }], () => this.sim.play(CLASSES[name].make(this.sim, name), g => {
      if (g.points > 0) return this.finish(n, g.failed ? 'Thrown out of class' : g.score >= 0.8 ? 'Grade: A. You feel unstoppable. Athleticism up' : g.score >= 0.5 ? 'Grade: C. Your family is proud enough' : 'Grade: F. Nobody needs to know', g.score >= 0.8);
      // Nothing right at all: the teacher snaps, and class is not over until you win
      this.duel = { n, who };
      this.sim.say([{ who: who.name, text: 'Zero. You got ZERO. A houseplant would have got one.' }, { who: who.name, text: 'That is IT. Eleven years! ELEVEN YEARS! Move the desks!' }], () => this.fight(), who);
    }), who);
  }
  fight() {
    const { n, who } = this.duel;
    startDuel(this.sim, who, () => { this.duel = null; this.sim.emit('right'); this.finish(n, `${who.name} gives up. Grade: F, but you may go`); });
  }
  finish(n, text, top) {
    const s = this.sim; this.done[n] = true; if (top) s.player.fitness++;
    s.minutes = PERIODS.find(q => q.block === n).end; this.checkpoint(this.schedule[n]); s.emit('toast', text, 4);
  }
  grab() {
    const s = this.sim, b = this.hunt.boss, type = b.type === 'janitor' && s.quests.dividers === 'done' ? 'karen' : b.type;
    s.emit('evidence', EVIDENCE[this.day - 2]); this.go('flee');
    const who = s.spawn(type, b.at);
    if (b.burst) { const d = this.door(b.burst); d.open = true; d.auto = 4; s.emit('burst', who); }
    if (s.chase) { s.chase.level = Math.max(s.chase.level, b.level); s.join(who); } else s.startChase(b.level, [who], b.why, true);
    if (type === b.type) who.shout(b.shout);
  }
  // Caught with the evidence: they take it back, and you start again from the end of your last class
  checkpoint(name) { const s = this.sim; this.last = { name, minutes: s.minutes, bag: { ...s.bag }, gear: [...s.gear], favours: this.favours }; }
  rewind() {
    const s = this.sim, { name, minutes, bag, gear, favours } = this.last, at = name ? classSpot(CLASSES[name].room) : null, to = at ? { ...at.front, yaw: at.yaw + Math.PI } : SPAWN.full;
    s.people = s.people.filter(q => !(q.staff && q.extra)); // whoever was sent after you
    s.minutes = minutes; s.bag = { ...bag }; s.gear = new Set(gear); s.disguised = false; this.favours = favours;
    s.health = s.maxHealth; s.shots = []; s.offence = null; s.cool = { 1: 0, 2: 0, 3: 0 }; s.player.warp(to.x, to.z, to.f, to.yaw);
    this.go('search');
    s.emit('busted', { title: 'Caught!', text: `They took ${this.item.name} back.\nYou are back at ${name ? `the end of ${name}` : 'the start of the day'}. You cannot go home without the evidence.` });
  }
  caught(c) {
    if (this.step === 'flee') return this.rewind();
    super.caught(c); if (this.frozen) this.sim.emit('toast', 'Caught! Back to Student Services', 4); // no time to lose: the clock is stopped
  }
  safe() { this.go('done'); this.sim.emit('toast', `Evidence ${this.day - 1} of 3 is safe`, 4); }
  escaped() { super.escaped(); if (this.step === 'flee') this.safe(); }
}

export class Finale extends Campus {
  constructor(sim, save) {
    super(sim, save); this.day = 5; this.step = 'meet'; this.favours = 3; sim.minutes = at(8); sim.clockRate = 0.1;
    this.cast(); this.addDrCat(SPOTS.vpOffice, SPOTS.byDesk); this.students('halls');
    sim.rules = { skip: false, staff: true, phone: true };
    this.key = { kind: 'key', name: 'the intercom key', ...SPOTS.desk, shown: false, take: () => this.grab() }; sim.items.push(this.key);
    sim.spots.push({ ...SPOTS.mic, text: 'Press E to tell the whole school', shown: false, use: () => this.broadcast() }); this.mic = sim.spots.at(-1);
    this.door('entrance').locked = 'Not today. Today you finish this';
    sim.text('Arjun', `today is the day. nick says take three things, then meet me in the ${WORDS.meet}`);
  }
  steps = {
    meet: [`Meet Arjun in the ${WORDS.meet}`, 'Nick will lend you three things today: a disguise, a hall pass, drinks', PLACES.arjun],
    office: ["Take the intercom key from Dr. Cat's office", `Dr. Cat is on her way down to the ${WORDS.meet}. Class is in session, so stay out of sight`, SPOTS.byDesk],
    run: ['Get to the main office intercom', `${WORDS.run}, then the intercom. Bring everything you have`, SPOTS.toMic],
    end: ['Tell everyone', '', null],
  };
  get goal() { return this.steps[this.step][0]; }
  get hint() { return this.steps[this.step][1]; }
  get target() { return this.steps[this.step][2]; }
  tip() { return `${this.goal}. ${this.hint}`.toLowerCase(); }
  update() { this.sim.rules.skip = this.step === 'office'; }
  talkArjun() {
    if (this.step !== 'meet') return super.talkArjun();
    this.sim.say([
      { who: 'Arjun', text: 'We have the phones, the budget and the tape. Now everybody needs to hear it.' },
      { who: 'Arjun', text: 'The intercom is in the main office, but it needs a key. The key is on Dr. Cat\'s desk.' },
      { who: 'You', text: 'And she is AT the desk.' },
      { who: 'Arjun', text: `Not for long. I just told the front desk there is a carrot in the ${WORDS.meet}.` },
      { who: 'Arjun', text: 'The second you touch that key, they send everyone. Even the Resource Officer. Run.' },
    ], () => { this.step = 'office'; this.key.shown = true; const v = this.vp; v.pool = SPOTS.vpFinale.map(pt); v.mode = 'roam'; v.wait = 0; v.stop(); this.students(null); this.sim.minutes = at(9); this.sim.emit('bell'); }, this.arjun);
  }
  grab() {
    const s = this.sim; this.step = 'run'; this.mic.shown = true;
    if (s.chase) s.endChase();
    const o = s.spawn('officer', SPOTS.officer);
    s.startChase(5, [o], 'Stealing the intercom key', true); s.join(this.vp); o.shout('That is SCHOOL PROPERTY!');
  }
  caught() {
    this.marched();
    if (this.step === 'run') {
      this.sim.mercy = Math.min(3, this.sim.mercy + 1); // each failed run, the reinforcements come a little slower
      this.step = 'office'; this.key.shown = true; this.mic.shown = false; this.sim.emit('toast', 'Caught! The key is back on the desk', 5); }
    else this.sim.emit('toast', 'Caught! Back to Student Services');
  }
  escaped() { this.sim.emit('toast', this.step === 'run' ? 'You lost ALL of them. Now the intercom!' : 'You lost them', 4); }
  broadcast() {
    const s = this.sim; this.step = 'end'; this.mic.shown = false; s.rules = {}; if (s.chase) s.endChase();
    for (const q of s.staff) { q.mode = 'stand'; q.home = q.yaw; q.stop(); }
    s.emit('bell');
    s.say([
      { who: 'You', text: `*tap tap* Good morning, ${SCHOOL.split(' ')[0]}. This is not Dr. Cat.` },
      { who: 'You', text: 'Exhibit one. A crate of your phones. With price tags on them.' },
      { who: 'You', text: 'Exhibit two. Four thousand dollars for bathroom dividers. Spent on one large portrait.' },
      { who: 'You', text: 'And exhibit three. *click*' },
      { who: 'Tape', text: '"Memo to self. Sell the phones. Blame the janitor. Buy a bigger portrait."' },
      { who: 'Everyone', text: '...' }, { who: 'Everyone', text: 'WE WANT DIVIDERS! WE WANT DIVIDERS!' },
    ], () => s.emit('ending'));
  }
}
