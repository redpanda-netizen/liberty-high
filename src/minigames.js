// Classes and the coffee shop job. Each game is plain logic; main.js draws whatever view() returns.
// good() is the winning key right now (or null), so the tests can play along.
const digits = p => [1, 2, 3, 4, 5, 6].find(k => p.has('Digit' + k));
const shuffle = (a, r) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

class Game {
  constructor(sim, title, who) { this.sim = sim; this.r = sim.rand; this.title = title; this.who = who; this.over = false; this.points = 0; this.total = 1; this.pause = 0; this.say = ''; }
  get score() { return this.failed ? 0 : this.points / this.total; }
  end(say) { this.say = say; this.ending = 1.8; }
  step(dt, pressed) {
    if (this.ending !== undefined) { if ((this.ending -= dt) <= 0) this.over = true; return; }
    if (this.pause > 0) { if ((this.pause -= dt) <= 0) this.next(); return; }
    this.play(dt, pressed);
  }
  mark(ok, say, wait = 1) { this.flash = ok; this.say = say; this.pause = wait; this.sim.emit(ok ? 'right' : 'wrong'); if (ok) this.points++; }
}

// ---- Multiple choice. Language teachers lose their temper easily. ----
const WORDS = {
  English: { tardy: 'late', pilfer: 'to steal', feline: 'like a cat', culprit: 'the guilty one', clandestine: 'secret', abscond: 'to run away', verbose: 'using too many words', futile: 'pointless', lethargic: 'tired', pristine: 'spotless', colossal: 'enormous', irate: 'very angry' },
  French: { chien: 'dog', chat: 'cat', 'école': 'school', livre: 'book', crayon: 'pencil', carotte: 'carrot', courir: 'to run', 'fenêtre': 'window', chaise: 'chair', fromage: 'cheese', porte: 'door', eau: 'water' },
  German: { Hund: 'dog', Katze: 'cat', Schule: 'school', Buch: 'book', Bleistift: 'pencil', Karotte: 'carrot', laufen: 'to run', Fenster: 'window', Stuhl: 'chair', 'Käse': 'cheese', 'Tür': 'door', Wasser: 'water' },
};
const ANGRY = ['WRONG!', 'My ears! MY EARS!', 'I spent four years at university for THIS?', 'Did you learn that from a cereal box?'];
export class Quiz extends Game {
  constructor(sim, title, who, items, hothead) {
    super(sim, title, who); this.items = shuffle(items, this.r).slice(0, 5); this.total = 5; this.i = -1; this.temper = 0; this.hothead = hothead; this.next();
  }
  next() {
    if (this.failed) return this.end(this.say);
    if (++this.i >= this.items.length) return this.end(this.points >= 4 ? 'Hm. Acceptable. Do not get used to it.' : 'Class dismissed. Sadly.');
    const q = this.items[this.i]; this.q = q; this.options = shuffle([q.a, ...q.wrong.slice(0, 3)], this.r); this.time = 8; this.flash = null; this.say = q.q;
  }
  play(dt, pressed) {
    this.time -= dt; if (this.hothead) this.temper = Math.max(0, this.temper - dt * 0.01);
    const n = digits(pressed);
    if (this.time > 0 && (!n || n > 4)) return;
    const ok = this.options[n - 1] === this.q.a;
    if (ok) return this.mark(true, 'Correct.', 0.7);
    if (this.hothead) this.temper += this.time <= 0 ? 0.3 : 0.36;
    if (this.temper >= 1) { this.failed = true; this.mark(false, 'OUT! GET OUT! TAKE THE CHAIR WITH YOU!', 1.6); this.sim.health = Math.max(20, this.sim.health - 15); return; }
    this.mark(false, `${this.hothead ? ANGRY[Math.floor(this.r() * ANGRY.length)] : this.time <= 0 ? 'Too slow.' : 'No.'} It's "${this.q.a}".`, 1.5);
  }
  good() { return this.pause > 0 || this.ending !== undefined ? null : 'Digit' + (this.options.indexOf(this.q.a) + 1); }
  view() { return { say: this.say, options: this.options, time: this.time / 8, temper: this.hothead ? this.temper : null, progress: `${Math.min(5, this.i + 1)} of 5` }; }
}
const words = lang => { const W = Object.entries(WORDS[lang]); return r => W.map(([w, a]) => ({ q: `What does "${w}" mean?`, a, wrong: shuffle(W.filter(x => x[1] !== a).map(x => x[1]), r) })); };
const HISTORY = [
  ['Who was the first US president?', 'George Washington', 'Abraham Lincoln', 'Benjamin Franklin', 'Thomas Jefferson'],
  ['In what year did World War II end?', '1945', '1918', '1939', '1963'],
  ['Which ship sank on its first voyage in 1912?', 'Titanic', 'Lusitania', 'Mayflower', 'Bismarck'],
  ['Which city did Mount Vesuvius bury in 79 AD?', 'Pompeii', 'Athens', 'Carthage', 'Troy'],
  ['In what year did the French Revolution begin?', '1789', '1066', '1492', '1914'],
  ['Who painted the Mona Lisa?', 'Leonardo da Vinci', 'Michelangelo', 'Rembrandt', 'Van Gogh'],
  ['The Berlin Wall fell in which year?', '1989', '1961', '1975', '2001'],
].map(([q, a, ...wrong]) => ({ q, a, wrong }));
const sums = r => Array.from({ length: 5 }, () => {
  const a = 3 + Math.floor(r() * 10), b = 3 + Math.floor(r() * 10), t = r(), [q, v] = t < 0.5 ? [`${a} × ${b}`, a * b] : t < 0.75 ? [`${a * b} ÷ ${a}`, b] : [`${a * 7} − ${b * 3}`, a * 7 - b * 3];
  return { q: `${q} = ?`, a: String(v), wrong: shuffle([v + 1, v - 2, v + 10, v - 1, v + 3], r).map(String) };
});

// ---- Stop the needle in the green ----
export class Timing extends Game {
  constructor(sim, title, who, lines) { super(sim, title, who); this.lines = lines; this.total = 5; this.i = -1; this.next(); }
  next() {
    if (++this.i >= 5) return this.end(this.points >= 4 ? this.lines.good : this.lines.bad);
    this.x = 0; this.v = 0.55 + this.i * 0.14; this.w = 0.2 - this.i * 0.02; this.a = 0.15 + this.r() * (0.7 - this.w); this.flash = null; this.say = this.lines.ask[this.i % this.lines.ask.length]; this.swings = 0;
  }
  play(dt, pressed) {
    this.x += this.v * dt; if (this.x > 1 || this.x < 0) { this.v *= -1; this.x = Math.max(0, Math.min(1, this.x)); if (++this.swings > 5) return this.mark(false, 'Too slow!'); }
    if (pressed.has('Space')) { const ok = this.x > this.a && this.x < this.a + this.w; this.mark(ok, ok ? this.lines.hit : this.lines.miss, 0.8); }
  }
  good() { return this.pause <= 0 && this.ending === undefined && this.x > this.a + 0.02 && this.x < this.a + this.w - 0.02 ? 'Space' : null; }
  view() { return { say: this.say, bar: { x: this.x, a: this.a, w: this.w }, keys: 'Space when the needle is in the green', progress: `${Math.min(5, this.i + 1)} of 5` }; }
}

// ---- Art: repeat the colours ----
export class Memory extends Game {
  constructor(sim, title, who) { super(sim, title, who); this.total = 3; this.i = -1; this.next(); }
  next() {
    if (++this.i >= 3) return this.end(this.points >= 2 ? 'Bold! Moving! I am crying a little!' : 'Interesting. By which I mean no.');
    this.seq = Array.from({ length: 3 + this.i }, () => 1 + Math.floor(this.r() * 4)); this.show = 0; this.got = 0; this.time = 9; this.tapFor = 0; this.flash = null; this.say = 'Watch the colors...';
  }
  play(dt, pressed) {
    const len = this.seq.length * 0.7; this.tapFor = Math.max(0, (this.tapFor || 0) - dt);
    if (this.show < len) { this.show += dt; if (this.show >= len) this.say = 'Now paint it back!'; return; }
    if ((this.time -= dt) <= 0) return this.mark(false, 'The paint has dried. So have I.', 1.2);
    const n = digits(pressed); if (!n || n > 4) return;
    this.tap = n; this.tapFor = 0.2;
    if (n !== this.seq[this.got]) return this.mark(false, 'That is not what I felt.', 1.2);
    this.sim.emit('tick'); if (++this.got >= this.seq.length) this.mark(true, 'Yes! YES!');
  }
  good() { return this.pause > 0 || this.ending !== undefined || this.show < this.seq.length * 0.7 ? null : 'Digit' + this.seq[this.got]; }
  view() {
    const t = this.show / 0.7, i = Math.floor(t), lit = i < this.seq.length ? (t - i < 0.7 ? this.seq[i] : 0) : 0;
    return { say: this.say, pads: [1, 2, 3, 4].map(n => ({ n, on: lit === n })), time: this.time / 9, progress: `${Math.min(3, this.i + 1)} of 3`, keys: i < this.seq.length ? '' : `${this.got} of ${this.seq.length}` };
  }
}

// ---- Computer lab: typing ----
const TYPE = ['CARROT', 'HALLWAY', 'DETENTION', 'LOCKER', 'PRINTER', 'PASSWORD', 'KEYBOARD', 'HOMEWORK', 'CAFETERIA', 'VENDING'];
export class Typing extends Game {
  constructor(sim, title, who) { super(sim, title, who); this.words = shuffle(TYPE, this.r).slice(0, 5); this.total = 5; this.i = -1; this.next(); }
  next() {
    if (++this.i >= 5) return this.end(this.points >= 4 ? 'You are hired. I mean, you pass.' : 'Please stop hitting the keyboard.');
    this.word = this.words[this.i]; this.at = 0; this.time = 9; this.flash = null; this.say = 'Type it before the computer updates!';
  }
  play(dt, pressed) {
    if ((this.time -= dt) <= 0) return this.mark(false, 'Installing update 1 of 412...');
    for (const c of pressed) if (c === 'Key' + this.word[this.at]) { this.sim.emit('tick'); if (++this.at >= this.word.length) return this.mark(true, 'Saved!', 0.6); }
  }
  good() { return this.pause > 0 || this.ending !== undefined ? null : 'Key' + this.word[this.at]; }
  view() { return { say: this.say, word: [this.word.slice(0, this.at), this.word.slice(this.at)], time: this.time / 9, progress: `${Math.min(5, this.i + 1)} of 5` }; }
}

// ---- Coffee shop shift: build each order before the customer gives up ----
const MENU = [['Small', 'Medium', 'Large'], ['latte', 'mocha', 'tea'], ['oat milk', 'cinnamon', 'whipped cream']];
const PEOPLE = ['A tired teacher', 'A kid with six backpacks', 'Karen', 'Somebody\'s dad', 'A student on their fourth coffee', 'Super Buff (it is decaf)'];
export class Coffee extends Game {
  constructor(sim) { super(sim, 'Coffee shop shift', 'Paxton'); this.total = 5; this.i = -1; this.line = shuffle(PEOPLE, this.r); this.next(); }
  next() {
    if (++this.i >= 5) return this.end(this.points >= 4 ? 'Shift over. Nobody cried. That is a record.' : 'Shift over. We do not talk about this.');
    this.order = MENU.map(o => Math.floor(this.r() * 3)); this.at = 0; this.time = this.max = 11 - this.i; this.flash = null;
    this.say = `${this.line[this.i]}: "${MENU[0][this.order[0]]} ${MENU[1][this.order[1]]} with ${MENU[2][this.order[2]]}."`;
  }
  play(dt, pressed) {
    if ((this.time -= dt) <= 0) return this.mark(false, 'They left. They will be writing a review.');
    const n = digits(pressed); if (!n || n > 3) return;
    if (n - 1 !== this.order[this.at]) { this.time -= 2.5; this.sim.emit('wrong'); return; }
    this.sim.emit('tick');
    if (++this.at >= 3) this.mark(true, this.time / this.max > 0.5 ? 'Fast AND correct? Who are you?' : 'Order up!', 0.9);
  }
  good() { return this.pause > 0 || this.ending !== undefined ? null : 'Digit' + (this.order[this.at] + 1); }
  view() { return { say: this.say, options: this.at < 3 ? MENU[this.at] : [], keys: ['Pick the size', 'Pick the drink', 'Pick the extra', ''][this.at], time: this.time / this.max, progress: `Customer ${Math.min(5, this.i + 1)} of 5` }; }
}

// Which game each class on the schedule plays, and who teaches it where
const quiz = (who, room, items, hothead) => ({ who, room, make: (s, t) => new Quiz(s, t, who, items(s.rand), hothead) });
export const CLASSES = {
  English: quiz('Ms. Quill', 'lang1', words('English'), true),
  French: quiz('Monsieur Petit', 'lang2', words('French'), true),
  German: quiz('Frau Keller', 'lang3', words('German'), true),
  'Room 201: History': quiz('Mr. Stone', 'r201', () => HISTORY, false),
  'Room 204: Math': quiz('Ms. Prime', 'r204', sums, false),
  Art: { who: 'Mr. Bloom', room: 'art', make: (s, t) => new Memory(s, t, 'Mr. Bloom') },
  'Computer Lab': { who: 'Ms. Byte', room: 'lab', make: (s, t) => new Typing(s, t, 'Ms. Byte') },
  Photography: { who: 'Mr. Yoder', room: 'photo', make: (s, t) => new Timing(s, t, 'Mr. Yoder', { ask: ['Get the pigeon!', 'Get the pigeon LANDING!', 'Two pigeons!', 'The pigeon has my sandwich!', 'Just me, smiling. Quickly.'], hit: 'Got it!', miss: 'That is your thumb.', good: 'These go on the wall!', bad: 'These go in a drawer.' }) },
  Science: { who: 'Dr. Fizz', room: 'science', make: (s, t) => new Timing(s, t, 'Dr. Fizz', { ask: ['Stop pouring at the line.', 'Now the purple one.', 'Now the one that hums.', 'Do not breathe in.', 'Last one. Goggles on.'], hit: 'Perfect. Nothing exploded.', miss: 'My EYEBROWS!', good: 'Everyone still has ten fingers. A plus.', bad: 'We will need a new table.' }) },
};
