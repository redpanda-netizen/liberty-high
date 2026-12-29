import * as THREE from 'three';
import { Sim, MOVES, ESCAPE_TIME } from './sim.js';
import { Monday } from './story.js';
import { FreeRoam } from './campus.js';
import { SchoolDay, Finale, DAYS, EVIDENCE } from './days.js';
import { ITEMS } from './combat.js';
import { GRIP } from './grip.js';
import { asTexture } from './classic/textures.js';
import { createView, Model, HEROES, makeItem, blocks, forearm, makeCarrot } from './look.js';
import { MOMENTS, FRAME, frameWidth, halfAngle, finder, zoom, found, maxZoom } from './photo.js';
import { drawPlan } from './plan.js';
import { PANELS, ENDING } from './intro.js';
import { createCredits, SHOTS } from './credits.js';
import { SPAWN, FRAMES, MAPS, MAP, MAP_KEY, SCHOOL, CLASSIC, CAMERA, WORDS, roomAt } from './layout.js';
import { inZone } from './world.js';
import { createTouch, inTouch, buttonFor } from './touch.js';
import * as audio from './audio.js';

const $ = id => document.getElementById(id), one = (id, q) => $(id).querySelector(q);
const canvas = $('view'), view = createView(canvas), cam = view.camera;
const keys = {}, pressed = new Set();
let mode = 'title'; // title, select, intro, credits, play, menu (paused or a day card)
let sim, scene, models = new Map(), items = new Map(), heroes = [], restart = null, mapOpen = false, saving = true; // mapOpen: the map or the album is up, and the school waits
document.title = SCHOOL;

// ---- Touchscreen ----
let shown = {}; // what the HUD last wrote: it only changes the page when something is different
const touch = createTouch({
  keys, look: (dx, dy) => look(dx, dy), playing: () => mode === 'play' && !touch.sideways, changed: relabel,
  press(code) { if (!opens(code) && !mapOpen) pressed.add(code); },
});
const say = s => touch.on && s ? inTouch(s) : s;
function relabel(on) { // also runs once at the start
  shown = {}; if (on) unlock();
  one('struggle', 'p').innerHTML = on ? 'Tap the screen, <u>fast</u>' : 'Mash <u>Space</u>';
  one('intro', 'small').textContent = on ? 'Tap to continue' : 'Space to continue, Esc to skip';
  one('credits', 'small').textContent = on ? 'Tap to skip' : 'Space to skip';
  one('album', 'button').textContent = on ? 'Close' : 'Close (G)';
}

// ---- Saves ----
const SAVE = 'liberty-save';
const load = () => { try { return JSON.parse(localStorage.getItem(SAVE)); } catch { return null; } };
const store = s => { try { localStorage.setItem(SAVE, JSON.stringify(s)); } catch { /* private window: play on without saving */ } };

// ---- The photo album: the best picture of each moment. It belongs to you, not to a save ----
const ALBUM = 'liberty-album';
let album = {}; try { album = JSON.parse(localStorage.getItem(ALBUM)) || {}; } catch { /* private window, or never used */ }
const stars = n => '★'.repeat(n) + '☆'.repeat(5 - n);
function keepPhoto(pic, img) {
  album[pic.id] = { stars: pic.stars, caption: pic.caption, img };
  try { localStorage.setItem(ALBUM, JSON.stringify(album)); } catch { toast('No room left to save photos'); }
}
function showAlbum(on) {
  if (on) $('map').hidden = true;
  mapOpen = on; $('album').hidden = !on; if (!on) return;
  one('album', 'header').innerHTML = `<h2>Photo album</h2><span>${Object.keys(album).length} of ${MOMENTS.length} moments. Show Mr. Yoder: he gives things for 4, 8, 14 and all ${MOMENTS.length}</span>`;
  one('album', 'div').innerHTML = MOMENTS.map(m => { const p = album[m.id]; return p ? `<figure><img src="${esc(p.img)}" alt=""><b>${m.name}</b><small>${esc(p.caption)}</small><s>${stars(p.stars)}</s></figure>` : `<figure class="missing"><i>?</i><b>???</b><small>${say(m.hint)}</small></figure>`; }).join('');
  one('album', 'div').scrollTop = 0;
}

// ---- Which school: each comes with its own look, so changing it starts the page again ----
const others = Object.values(MAPS).filter(m => m.id !== MAP);
const mapButtons = () => others.map(m => [`Map: ${SCHOOL} (change to ${m.SCHOOL})`, () => { try { localStorage.setItem(MAP_KEY, m.id); } catch { return toast('This window cannot remember the map'); } location.reload(); }, true]);

// ---- Graphics setting ----
const GRAPHICS = 'liberty-graphics', CHOICES = ['Auto', 'Ultra', 'High', 'Medium', 'Retro'];
let graphics = 'Auto'; try { graphics = localStorage.getItem(GRAPHICS) || 'Auto'; } catch { /* private window */ }
view.setQuality(graphics);
const graphicsButton = () => CLASSIC ? [] : [[`Graphics: ${graphics}`, b => {
  graphics = CHOICES[(CHOICES.indexOf(graphics) + 1) % CHOICES.length]; view.setQuality(graphics); b.textContent = `Graphics: ${graphics}`;
  try { localStorage.setItem(GRAPHICS, graphics); } catch { /* not remembered, still applied */ }
}, true]];

// ---- Starting things ----
function begin(opts, story) {
  view.unload(scene); for (const m of models.values()) m.dispose();
  models = new Map(); items = new Map(); heroes = [];
  sim = new Sim({ ...opts, album: Object.fromEntries(Object.entries(album).map(([id, p]) => [id, p.stars])), on: event });
  story(sim);
  scene = view.load(sim.world); dress();
  for (const k in keys) keys[k] = false;
  touch.drop(); pressed.clear(); shown = {}; toast(''); $('shout').textContent = ''; $('slats').hidden = true; audio.music(null);
}
// Start whichever day the save is up to. keep: false for "Pick a day", which leaves your real save alone
function startDay(save, keep = true) {
  if (save.day > 5) return roam(0, save);
  saving = keep; if (keep) store(save); // autosave at the start of the day
  restart = () => startDay(save, keep);
  const { hero, fitness, gear, bag, quests } = save; lock(); // ask for the mouse at once: the browser stops listening a few seconds after a click
  begin({ spawn: SPAWN.full, hero, fitness, gear, quests, bag: { ...bag, carrot: 0 } }, s => save.day === 1 ? new Monday(s) : save.day === 5 ? new Finale(s, save) : new SchoolDay(s, save));
  play(); if (save.day > 1) toast(DAYS[save.day]);
}
function roam(phase, save) {
  const spawn = phase ? SPAWN.phase1 : SPAWN.full;
  restart = () => roam(phase, save);
  saving = false; lock();
  begin({ phase, spawn, hero: save?.hero, fitness: save?.fitness, gear: save?.gear, bag: save?.bag, quests: save?.quests }, s => new FreeRoam(s, phase, spawn, save));
  play();
}
function play() {
  mode = 'play'; show(); lock();
}
const lock = () => touch.on ? fillScreen() : canvas.requestPointerLock?.()?.catch?.(() => { if (mode === 'play') toast('Click to look around'); });
// Phones and tablets: hide the browser's bars and stay sideways, where the browser allows it
const fillScreen = () => { if (touch.small && !document.fullscreenElement) document.documentElement.requestFullscreen?.().then(() => screen.orientation?.lock?.('landscape')).catch(() => {}); };
const unlock = () => { if (document.pointerLockElement) document.exitPointerLock(); };
function show() {
  if (mode !== 'play') hide('game', true); // a class is redrawn when play resumes
  $('hud').hidden = mode !== 'play'; hide('touch', mode !== 'play' || !touch.on); $('menu').hidden = !['title', 'menu'].includes(mode);
  $('select').hidden = mode !== 'select'; $('intro').hidden = mode !== 'intro';
  $('credits').hidden = mode !== 'credits'; document.body.classList.toggle('film', mode === 'credits');
}
function menu(title, text, buttons) {
  one('menu', 'h1').textContent = title; $('menuText').textContent = text;
  $('buttons').replaceChildren(...buttons.map(([label, fn, quiet]) => {
    const b = document.createElement('button'); b.textContent = label; b.onclick = () => { audio.wake(); fn(b); }; b.className = quiet ? 'quiet' : ''; return b;
  }));
}
function title() {
  mode = 'title'; unlock();
  begin({ spawn: SPAWN.full }, s => { new FreeRoam(s, 0, SPAWN.full); s.rules = {}; });
  const save = load();
  menu(SCHOOL, 'One school week. One vice principal. Take down Dr. Cat.', [
    ...(save ? [[`Continue: ${DAYS[save.day] || 'free roam'}`, () => startDay(save)]] : []),
    ['New game', select, !!save],
    ['Pick a day', pickDay, true],
    ['Free roam', () => roam(0, load()), true],
    ['Photo album', () => showAlbum(true), true],
    ['Credits', () => credits(title), true],
    ...mapButtons(),
    ...graphicsButton(),
  ]);
  show();
}
function pickDay() {
  const hero = load()?.hero || 'girl';
  menu('Pick a day', 'Jump straight in. Your own save is not touched.', [
    ...[1, 2, 3, 4, 5].map(day => [DAYS[day], () => startDay({ day, hero, fitness: day - 1, schedule: {} }, false)]),
    ['Back', title, true]]);
}
function select() {
  mode = 'select'; show(); audio.music('intro');
  sim.people = []; // empty the lobby for the photo shoot
  heroes = [['boy', 1.25], ['girl', -1.25]].map(([id, x]) => { const m = new Model(HEROES[id], view.mats); scene.add(m.root); return { m, p: { pos: { x: CAMERA.heroes[0] + x, z: CAMERA.heroes[1] }, y: 0, yaw: 0, moving: 0 } }; });
}
for (const b of document.querySelectorAll('[data-hero]')) {
  const i = b.dataset.hero === 'boy' ? 0 : 1;
  b.onmouseenter = b.onfocus = () => heroes.forEach((h, k) => { h.p.moving = k === i ? 3.4 : 0; });
  b.onclick = () => { audio.wake(); audio.play('pickup'); intro(b.dataset.hero); };
}
let panel = 0, hero = 'girl', reel = PANELS, reelEnd = null;
function intro(id) { film(id, PANELS, () => startDay({ day: 1, hero, fitness: 0, schedule: {} })); }
function film(id, panels, then) { hero = id; reel = panels; reelEnd = then; panel = -1; mode = 'intro'; show(); audio.music('intro'); nextPanel(); }
function nextPanel() {
  if (++panel >= reel.length) return reelEnd();
  reel[panel].draw(one('intro', 'canvas').getContext('2d'), hero);
  one('intro', 'p').textContent = reel[panel].text;
}
// ---- Credits: see credits.js ----
let film3d = null; // { show, end, from, shot, then }
function credits(then) {
  unlock(); begin({ spawn: SPAWN.full }, s => { new FreeRoam(s, 0, SPAWN.full); s.rules = {}; }); hands.visible = false;
  film3d = { ...createCredits({ scene, view, Model, makeCarrot }), from: performance.now(), shot: -1, then }; mode = 'credits'; show(); audio.music('credits');
}
function rollCredits() {
  const now = film3d.show((performance.now() - film3d.from) / 1000); if (!now) return endCredits();
  const { s, i, left } = now, div = one('credits', 'div'), sweep = (c, way) => `<i class="${c} ${way}" style="--tint:${s.tint}"></i>`;
  if (i !== film3d.shot) { film3d.shot = i; film3d.leaving = false; div.innerHTML = `<p class="${s.right ? 'right' : ''}" style="--tint:${s.tint};--time:${(s.bars || 2) * 2.5}s"><span>${esc(s.small)}</span><b>${esc(s.big)}</b></p>${sweep(s.cut, 'in')}`; }
  const next = SHOTS[i + 1]; if (next && left < 0.24 && !film3d.leaving) { film3d.leaving = true; div.insertAdjacentHTML('beforeend', sweep(next.cut, 'out')); }
}
function endCredits() { const { end, then } = film3d; end(); film3d = null; audio.music(null); then(); }
function pause() {
  mode = 'menu'; showMap(false); showAlbum(false); unlock(); audio.music(null); touch.drop();
  for (const k in keys) keys[k] = false;
  menu('Paused', sim.story.goal, [
    ['Resume', () => { play(); if (sim.chase) audio.music('chase'); }],
    [`Restart ${DAYS[sim.story.day || (sim.story instanceof Monday ? 1 : 0)]}`.trim(), () => restart(), true],
    ...graphicsButton(),
    ['Sound on/off', () => toast(audio.toggle() ? 'Sound on' : 'Sound off'), true],
    ['Quit to title', title, true],
  ]);
  show();
}
function card(name, text, buttons) { mode = 'menu'; unlock(); showMap(false); showAlbum(false); audio.music(null); menu(name, text, buttons); show(); }

// ---- Things the game tells us about ----
let toastFor = 0, shoutFor = 0;
function toast(text, time = 3) { $('toast').textContent = say(text); toastFor = time; }
const EVENTS = {
  toast: (t, secs) => toast(t, secs),
  punch: who => { swing = 1; audio.play(who ? 'thump' : 'punch'); },
  throw: who => { if (who === sim.player) swing = 1; audio.play('throw'); },
  splat: s => { audio.play('splat'); splat(s); },
  hurt: ({ why }) => { audio.play('hurt'); flash = 1; toast(why, 1.2); },
  smack: ({ who, combo }) => { audio.play('thump'); comic(combo % 3 ? ['BIFF!', 'BONK!', 'BOP!', 'WAP!'][Math.random() * 4 | 0] : 'KAPOW!', who.pos.x + Math.random() * 0.5 - 0.25, who.y + 2.1, who.pos.z, combo % 3 ? 0.42 : 1); if (combo % 3 === 0) { kick = 0.8; audio.play('whoosh'); } if (combo > 1) toast(`${combo} hit combo!`, 1.1); },
  won: ({ wins }) => { audio.play('win'); toast(`You won! ${wins} ${wins > 1 ? 'fights' : 'fight'} won today${wins % 2 ? '' : '. Athleticism up'}`, 3); },
  lost: () => { audio.play('caught'); toast('You lost. They are doing a little dance about it', 3.5); },
  sleep: who => { swing = shove = 0.9; audio.play('hush'); toast(`${who.name} is having a nap. Nobody heard a thing`, 2.5); },
  grab: () => { audio.play('grab'); sim.player.shake = 0.5; }, strain: () => audio.play('strain'),
  free: who => { shove = 1; audio.play('free'); toast('You broke free! RUN!', 2); },
  held: () => toast('They held on', 2), focus: () => audio.play('slow'),
  ko: who => { audio.play('boom'); toast(`${who.name} is out cold`); },
  swing: ({ swing: k }) => audio.play({ taser: 'zap', spray: 'hiss', launch: 'boom' }[k] || 'punch'),
  zap: () => audio.play('zap'), sprayed: () => audio.play('hiss'), burst: () => { audio.play('boom'); sim.player.shake = 0.9; toast('GORLOCK THE DESTROYER', 2.5); },
  stands: () => { audio.play('boom'); sim.player.shake = 0.6; },
  arrive: who => { if (['janitor', 'buff', 'officer'].includes(who.type)) toast(`${who.name} has joined the chase`); },
  foodfight: () => { audio.play('shout'); toast('FOOD FIGHT!'); },
  photo: pic => { audio.play('camera'); flash = -1; if (pic) wanted = pic; else toast('A lovely photo of nobody', 1.5); },
  camera: () => audio.play('tick'), dazzle: () => { audio.play('zap'); toast('FLASH!', 1); },
  use: () => audio.play('pickup'),
  right: () => audio.play('right'), wrong: () => audio.play('wrong'), tick: () => audio.play('tick'),
  evidence: text => { audio.play('win'); toast(`Evidence: ${text}`, 5); },
  door: d => { if (Math.hypot(sim.player.pos.x - d.x, sim.player.pos.z - d.z) < 14) audio.play('door'); },
  buzz: () => { audio.play('buzz'); if (!sim.phone.open) toast('New message. Press P'); },
  phone: open => { if (open) toast(''); },
  bell: () => audio.play('bell'),
  talk: () => audio.play('talk'),
  pickup: () => audio.play('pickup'),
  taken: () => { audio.play('caught'); toast('Your phone has been confiscated'); },
  hide: spot => { audio.play('door'); $('slats').hidden = !spot; $('slats').className = spot?.type || ''; },
  shout: ({ who, text }) => { $('shout').textContent = `${who.name}: ${text}`; shoutFor = 2.6; audio.play('shout'); },
  chase: c => { audio.play('alarm'); audio.music('chase'); toast(c.why ? `${c.why}! Run!` : 'Run!', 2); },
  level: n => { audio.play('alarm'); toast(`Wanted level ${n}`); },
  escaped: () => { audio.play('win'); audio.music(null); },
  caught: () => { audio.play('caught'); audio.music(null); },
  move: ({ n, who }) => { audio.play(n); if (n === 2 && who.fly) { shove = kick = 1; audio.play('whoosh'); if (!who.staff) comic('WHAM!', who.pos.x, who.y + 1.7, who.pos.z, 1.1); } },
  crash: c => { const q = c.who; audio.play('crash'); sim.player.shake = 0.9; if (!q.staff) comic(c.locker ? 'CLANG!' : c.wall ? 'CRASH!' : 'THUD!', q.pos.x + c.dx * 0.5, q.y + 2.1, q.pos.z + c.dz * 0.5, 1.5); papers(q, c.locker ? 26 : 12); },
  busted: ({ title: name, text }) => card(name, text, [['Try again', play], ['Quit to title', title, true]]),
  ending: () => {
    const save = snapshot(6), stats = `Athleticism: ${sim.player.fitness}`;
    if (saving) store(save);
    unlock(); film(sim.hero, ENDING, () => credits(() => { audio.play('win'); card('You did it', `Dr. Cat is gone.\n${stats}\n\nThe school is yours.`, [['Free roam', () => roam(0, save)], ['Back to title', title, true]]); }));
  },
  dayDone: ({ schedule }) => {
    const day = sim.story.day || 1, save = { ...snapshot(day + 1), schedule }, keep = saving;
    if (keep) store(save); audio.play('win');
    if (day > 1) return card(`${DAYS[day]} survived`, `Evidence ${day - 1} of 3: ${EVIDENCE[day - 2]}\n\nAthleticism: ${save.fitness}`, [[`On to ${DAYS[day + 1]}`, () => startDay(save, keep)], ['Back to title', title, true]]);
    card('Monday survived', `Phone: recovered\nAthleticism: ${save.fitness}\nClasses: ${Object.values(schedule).join(', ')}\n\nDr. Cat is hiding something. Three pieces of evidence would end it.`,
      [['On to Tuesday', () => startDay(save, keep)], ['Back to title', title, true]]);
  },
};
const snapshot = day => ({ day, hero: sim.hero, fitness: sim.player.fitness, gear: [...sim.gear], bag: { ...sim.bag }, quests: { ...sim.quests }, schedule: sim.story.schedule || {} });
function event(name, data, more) { if (mode === 'title' || mode === 'select') return; EVENTS[name]?.(data, more); }

// ---- Input ----
document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement && mode === 'play' && !touch.on) pause(); });
const look = (dx, dy) => { if (mode === 'play' && !mapOpen && !sim.dialog && !sim.lesson && !sim.game && sim.player.stunned <= 0) { const k = Math.min(1, cam.fov / 74); sim.player.look(dx * k, dy * k); } }; // steadier when zoomed in
document.addEventListener('mousemove', e => { if (document.pointerLockElement) look(e.movementX, e.movementY); });
document.addEventListener('visibilitychange', () => { if (document.hidden && touch.on && mode === 'play') pause(); }); // switched to another app
addEventListener('wheel', e => { if (mode === 'play' && !mapOpen && sim.phone.camera && e.deltaY) zoom(sim, e.deltaY < 0 ? 1.15 : 1 / 1.15); }, { passive: true });
addEventListener('mousedown', e => { if (mode === 'play' && !mapOpen && e.button === 0 && document.pointerLockElement) pressed.add('Click'); });
// Browsers can refuse the mouse right after Esc, so a click grabs it again
canvas.onclick = () => { if (!touch.on && mode === 'play' && !document.pointerLockElement) lock(); };
$('intro').onclick = nextPanel; $('credits').onclick = () => { if (mode === 'credits') endCredits(); };
$('map').onpointerdown = () => { if (touch.on) showMap(false); };
one('album', 'button').onclick = () => { showAlbum(false); if (mode === 'play') lock(); };
// Keys that open something, rather than play. True if this was one
function opens(code) {
  if (code === 'Escape') pause();
  else if (code === 'KeyM' && !sim.game) showMap($('map').hidden);
  else if (code === 'KeyG' && !sim.game) showAlbum($('album').hidden);
  else return false;
  return true;
}
addEventListener('keydown', e => {
  if (mode === 'credits') { if (!e.repeat && ['Escape', 'Space', 'Enter'].includes(e.code)) { e.preventDefault(); endCredits(); } return; }
  if (mode === 'intro') { if (e.repeat) return; if (e.code === 'Escape') { panel = reel.length; nextPanel(); } else if (['Space', 'Enter'].includes(e.code)) { e.preventDefault(); nextPanel(); } return; }
  if (mode !== 'play') { if (!$('album').hidden && ['Escape', 'KeyG'].includes(e.code)) showAlbum(false); return; }
  if (['Space', 'Tab'].includes(e.code)) e.preventDefault();
  if (e.repeat && e.code !== 'Escape' || opens(e.code)) return;
  if (mapOpen && ['ArrowDown', 'ArrowUp', 'KeyS', 'KeyW'].includes(e.code)) one('album', 'div').scrollBy({ top: ['ArrowDown', 'KeyS'].includes(e.code) ? 220 : -220, behavior: 'smooth' });
  keys[e.code] = true; pressed.add(e.code);
});
addEventListener('keyup', e => { keys[e.code] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
function showMap(on) { if (on) $('album').hidden = true; mapOpen = on; $('map').hidden = !on; if (on) drawPlan($('plan'), sim.world, sim.player, sim.story.target); }

const put = (id, value, apply) => { if (shown[id] !== value) { shown[id] = value; apply(value); } };
const text = (id, v) => put(id, v, x => { $(id).textContent = x; });
const hide = (id, v) => put(id + '?', v, x => { $(id).hidden = x; });
const fill = (id, v) => { one(id, 'i').style.width = `${Math.round(v * 100)}%`; };
const esc = s => s.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));

let swing = 0, flash = 0;
const PADS = ['', '#e04848', '#3a8ad8', '#e8b820', '#3aa858'];
const LETTERS = `<div class="letters">${['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'].map(r => `<div>${[...r].map(c => `<b data-key="Key${c}">${c}</b>`).join('')}</div>`).join('')}</div>`; // for typing on a touchscreen
function gameScreen(g) {
  hide('game', !g); if (!g) return;
  const v = g.view(), q = s => $('game').querySelector(s);
  put('gt', g.title, x => { q('header b').textContent = x; }); put('gp', v.progress, x => { q('header span').textContent = x; });
  put('gs', g.say, x => { q('p').textContent = x; });
  put('gspace', !!v.bar, x => { if (x) q('.panel').dataset.key = 'Space'; else delete q('.panel').dataset.key; });
  put('gf', g.pause > 0 ? g.flash : null, x => { q('.panel').className = `panel ${x === true ? 'right' : x === false ? 'wrong' : ''}`; });
  put('gk', say(v.keys || ''), x => { q('small').textContent = x; });
  q('.temper').hidden = v.temper === null || v.temper === undefined; q('.temper i').style.width = `${Math.min(1, v.temper || 0) * 100}%`;
  q('.time').hidden = v.time === undefined; q('.time i').style.width = `${Math.max(0, v.time || 0) * 100}%`;
  const html = v.options ? `<div class="options">${v.options.map((o, i) => `<div data-key="Digit${i + 1}"><u>${i + 1}</u>${esc(o)}</div>`).join('')}</div>`
    : v.bar ? `<div class="needle"><i style="left:${v.bar.a * 100}%;width:${v.bar.w * 100}%"></i><b style="left:${v.bar.x * 100}%"></b></div>`
    : v.pads ? `<div class="pads">${v.pads.map(p => `<div data-key="Digit${p.n}" class="${p.on || (g.tapFor > 0 && g.tap === p.n) ? 'on' : ''}" style="background:${PADS[p.n]}">${p.n}</div>`).join('')}</div>`
    : v.word ? `<div class="word"><s>${v.word[0]}</s>${v.word[1]}</div>${touch.on ? LETTERS : ''}` : '';
  put('gh', html, x => { q('.play').innerHTML = x; });
}
// The buttons a touchscreen needs right now
function buttons(f, does) {
  put('acts', [f.item && `<button data-key="KeyQ">Pick up ${esc(f.item.name)}</button>`, f.talk && `<button data-key="Space">Talk to ${esc(f.talk.name)}</button>`, f.sleeper && '<button data-key="Click">Quiet knockout</button>', does && `<button data-key="KeyE">${esc(does)}</button>`].filter(Boolean).join(''), v => { one('touch', '.acts').innerHTML = v; });
  const camera = sim.phone.camera;
  put('hit', camera ? 'Take photo' : sim.canFight ? sim.bag.carrot > 0 ? 'Throw' : 'Hit' : '', v => { const b = one('touch', '.hit'); b.hidden = !v; b.textContent = v; });
  put('zoom', camera, v => { one('touch', '.zoom').hidden = !v; });
  put('sneak', !!keys.KeyC, v => { one('touch', '.sneak').classList.toggle('on', v); });
  put('busy', sim.game || sim.dialog || sim.lesson ? 'busy' : sim.struggle ? 'busy held' : sim.phone.open ? 'reading' : '', v => { $('touch').className = v; });
}
function hud(dt) {
  gameScreen(sim.game); hide('touch', !touch.on);
  const p = sim.player, c = sim.chase, st = sim.story, f = sim.focus;
  text('goal', st.goal); text('hint', say(st.hint));
  const h = Math.floor(sim.minutes / 60), m = Math.floor(sim.minutes % 60);
  text('clock', `${(h + 11) % 12 + 1}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`);
  const r = roomAt(p.floor, p.pos.x, p.pos.z), z = sim.world.hides.find(q => q.type === 'zone' && p.y < 0.1 && inZone(q, p.pos.x, p.pos.z));
  text('place', p.hiding ? `Hiding: ${p.hiding.name}` : z ? z.name : r ? r.name + (r.staffOnly ? ' (staff only)' : '') : $('place').textContent);
  put('stars', c ? c.level : 0, n => { $('stars').innerHTML = n ? `<b>${'★'.repeat(n)}</b>${'★'.repeat(5 - n)}` : ''; });

  hide('notice', sim.notice < 0.02 || !!c); fill('notice', sim.notice);
  put('why', sim.broken?.why || 'They lost interest', v => { one('notice', 'span').textContent = v; });
  hide('lose', !c || !!sim.lesson); if (c) { fill('lose', c.unseen / ESCAPE_TIME); put('unseen', c.exposed ? 'They know where you are!' : c.unseen > 0 ? `Out of sight: ${Math.ceil(ESCAPE_TIME - c.unseen)}` : 'They can see you', v => { one('lose', 'span').textContent = v; }); }

  const only = !f.item && !f.talk && !f.sleeper && f.use?.text, does = touch.on && buttonFor(only);
  text('prompt', touch.on ? (!does && only) || '' : [f.item && `Q to pick up ${f.item.name}`, f.talk && `Space to talk to ${f.talk.name}`, f.sleeper && 'Left click for a quiet knockout', only].filter(Boolean).join('   '));
  if (touch.on) buttons(f, does);
  if (toastFor > 0 && (toastFor -= dt) <= 0) $('toast').textContent = '';
  if (shoutFor > 0 && (shoutFor -= dt) <= 0) $('shout').textContent = '';

  put('moves', [1, 2, 3].filter(n => sim.known[n]).join(''), v => { $('moves').innerHTML = [...v].map(n => `<div data-key="Digit${n}"><i></i><span><b>${n}</b>${MOVES[n].name}</span></div>`).join(''); });
  [1, 2, 3].filter(n => sim.known[n]).forEach((n, i) => { $('moves').children[i].firstElementChild.style.height = `${sim.cool[n] / MOVES[n].cooldown * 100}%`; });
  put('now', sim.focusFor > 0, v => { $('moves').className = v ? 'now' : ''; });
  const g = sim.struggle; hide('struggle', !g);
  if (g) { fill('struggle', g.odds); text('odds', `${Math.round(g.odds * 100)}% chance`); one('struggle', 's').style.width = `${Math.max(0, g.left / GRIP.time) * 100}%`; put('mash', g.presses, () => { const k = one('struggle', 'u'); k.classList.remove('hit'); void k.offsetWidth; k.classList.add('hit'); }); }
  text('notes', say((st.notes || []).join('\n'))); text('period', st.period?.name || '');
  fill('health', sim.health / sim.maxHealth); put('low', sim.health < 35, v => { $('health').className = v ? 'low' : ''; });
  put('belt', [sim.bag.carrot && `<div data-key="Click"><b>${sim.bag.carrot}</b>Carrots</div>`, ...Object.entries(ITEMS).map(([id, i]) => sim.bag[id] > 0 && `<div data-key="Digit${i.key}" class="${id === 'disguise' && sim.disguised ? 'on' : ''}"><b>${i.key}</b>${i.name}${sim.bag[id] > 1 ? ` x${sim.bag[id]}` : ''}</div>`)].filter(Boolean).join(''), v => { $('belt').innerHTML = v; });
  flash = flash > 0 ? Math.max(0, flash - dt * 2.5) : Math.min(0, flash + dt * 5);
  put('flash', flash.toFixed(2), () => { $('hurt').style.opacity = Math.abs(flash) * 0.8; $('hurt').style.background = flash < 0 ? '#fff' : ''; });
  put('blind', Math.min(1, p.blind / 1.5).toFixed(2), v => { $('blind').style.opacity = v * 0.94; });
  viewfinder();
  const l = sim.lesson; hide('lesson', !l); hide('shout', !!l); hide('toast', !!l); hide('cross', !!l);
  put('lesson', l, v => { if (v) { one('lesson', 'b').textContent = v.n; one('lesson', 'h2').textContent = v.name; one('lesson', 'p').textContent = say(v.text); $('lesson').dataset.key = `Digit${v.n}`; } });
  hide('phone', !sim.phone.open);
  put('msgs', sim.phone.messages.length, () => { one('phone', 'div').innerHTML = sim.phone.messages.slice(-3).map(q => `<p><small>${esc(q.from)}</small>${esc(q.text)}</p>`).join(''); });
  put('calls', `${!!c}${sim.photos.length}`, () => { const n = found(sim); one('phone', 'footer').innerHTML = `${st.contacts && !c ? st.contacts.map((n, i) => `<em data-key="Digit${i + 1}"><u>${i + 1}</u>${n}</em>`).join('') : ''}<br><em data-key="KeyF"><u>F</u>Camera</em><em data-key="KeyG"><u>G</u>Album ${n}/${MOMENTS.length}</em>${sim.photos.length ? `<br>${sim.photos.length} photo${sim.photos.length > 1 ? 's' : ''} to show Mr. Yoder` : ''}`; });
  const d = sim.dialog, line = d?.lines[d.i]; hide('dialog', !d);
  put('line', line, v => { if (!v) return; one('dialog', 'b').textContent = v.who; one('dialog', 'p').textContent = say(v.text); if (v.choices) delete $('dialog').dataset.key; else $('dialog').dataset.key = 'Space'; one('dialog', 'div').innerHTML = v.choices ? v.choices.map((q, i) => `<em data-key="Digit${i + 1}"><u>${i + 1}</u>${esc(q)}${v.about?.[i] ? ` <small>${esc(v.about[i])}</small>` : ''}</em>`).join('') : `<em><u>${touch.on ? 'Tap' : 'Space'}</u>Next</em>`; });
  marker(dt);
}
// What the camera sees, before you press the button
let seenNow = null, lookIn = 0;
function viewfinder() {
  const on = sim.phone.camera; hide('viewfinder', !on); put('snapping', on, v => { $('hud').classList.toggle('snapping', v); }); if (!on) { lookIn = 0; return; }
  if (--lookIn <= 0) { lookIn = 3; seenNow = finder(sim); }
  const f = seenNow, s = $('viewfinder').style, w = frameWidth(cam.aspect); s.width = `${w * 100}vw`; s.height = `${FRAME * 100}vh`; s.left = `${(1 - w) * 50}vw`; s.top = `${(1 - FRAME) * 50}vh`;
  const b = one('viewfinder', 'i'); b.hidden = !f;
  if (f) { const W = Math.max(0.04, Math.min(1, f.box.w)), H = Math.max(0.06, Math.min(1, f.box.h)); b.style.left = `${50 + f.box.x * 50 - W * 50}%`; b.style.top = `${50 - f.box.y * 50 - H * 50}%`; b.style.width = `${W * 100}%`; b.style.height = `${H * 100}%`; }
  put('vfgood', f ? f.stars > 3 ? 'good' : '' : 'none', v => { $('viewfinder').className = v; });
  put('vfname', f ? `${f.name || f.caption}${f.fresh ? '  NEW' : ''}` : 'Nobody in the picture', v => { one('viewfinder', 'b').textContent = v; });
  put('vfstars', f ? stars(f.stars) : '', v => { one('viewfinder', 'u').textContent = v; });
  put('vftip', say(`${f ? f.tip + '. ' : ''}Left click: take it`), v => { one('viewfinder', 'p').textContent = v; });
  put('vfzoom', say(`${sim.phone.zoom.toFixed(1)}x of ${maxZoom(sim)}x, mouse wheel${sim.gear.has('flash') ? sim.flashIn > 0 ? `. Flash in ${Math.ceil(sim.flashIn)}` : '. Flash ready' : ''}. F: put away`), v => { one('viewfinder', 'small').textContent = v; });
}
// Copy the picture straight off the screen, then hand it over as a print
let wanted = null, printFor = 0;
function develop(pic) {
  const c = one('print', 'canvas'), w = frameWidth(cam.aspect) * canvas.width, h = FRAME * canvas.height, g = c.getContext('2d');
  g.imageSmoothingEnabled = !CLASSIC; g.drawImage(canvas, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h, 0, 0, c.width, c.height);
  if (sim.gear.has('golden')) { g.strokeStyle = '#ffc830'; g.lineWidth = 8; g.strokeRect(0, 0, c.width, c.height); }
  if (pic.best) keepPhoto(pic, c.toDataURL('image/jpeg', 0.8));
  one('print', 'p').textContent = pic.caption; one('print', 's').textContent = stars(pic.stars);
  one('print', 'b').textContent = pic.fresh ? 'NEW!' : pic.best ? 'Your best yet' : pic.candid && pic.id ? 'Candid' : '';
  $('print').hidden = false; $('print').className = ''; void $('print').offsetWidth; $('print').className = 'drop'; printFor = 2.8;
  if (pic.fresh) audio.play('win');
}
// The yellow marker points at the goal, or at the right staircase if it's on the other floor
let guide = null, guideIn = 0; const v3 = new THREE.Vector3();
function marker(dt) {
  const p = sim.player, t = sim.story.target;
  if ((guideIn -= dt) <= 0 || !guide) {
    guideIn = 0.5; guide = null;
    if (t && t.f === p.floor) guide = { x: t.x, y: t.f * 4 + (t.y || 1.9), z: t.z };
    else if (t) { const n = sim.nav.path(p.pos.x, p.pos.z, p.y, t.x, t.z, t.f * 4).find(q => Math.abs(q.y - p.y) > 0.5); if (n) guide = { x: n.x, y: n.y + 1.4, z: n.z, stairs: true }; }
  }
  const d = guide && Math.hypot(guide.x - p.pos.x, guide.z - p.pos.z);
  hide('marker', !guide || !!sim.dialog || !!sim.lesson || p.hiding || (d < 2 && !guide.stairs));
  if (!guide) return;
  v3.set(guide.x, guide.y, guide.z).project(cam);
  let { x, y } = v3; if (v3.z > 1) { x = x > 0 ? -1 : 1; y = -0.2; }
  const s = $('marker').style; s.left = `${50 + Math.max(-0.84, Math.min(0.84, x)) * 50}%`; s.top = `${50 - Math.max(-0.6, Math.min(0.55, y)) * 50}%`;
  put('mdist', `${guide.stairs ? 'Stairs ' : ''}${Math.round(d)} m`, v => { one('marker', 'span').textContent = v; });
}

// ---- Hands, carrots and splats ----
let hands, fist, other, carrot, phoneModel, flying = [], splats = [], decor = null, decorCount = 0;
function dress() {
  cam.clear(); scene.add(cam); flying = []; splats = []; bits = []; words = []; shove = kick = 0; decor = null; decorCount = 0;
  bitBatch = new THREE.InstancedMesh(blocks([[-0.5, -0.5, -0.5, 0.5, 0.5, 0.5, 0xffffff, 'crumple']], view.mats).geometry, view.mats.plain, BITS); bitBatch.frustumCulled = false; bitBatch.count = 0; scene.add(bitBatch);
  const L = HEROES[sim.hero], M = view.mats;
  hands = new THREE.Group(); cam.add(hands);
  const glove = sim.gear.has('gloves') ? 0xd8344a : L.skin; fist = forearm(glove, L.shirt, 1, M); other = forearm(glove, L.shirt, -1, M); hands.add(fist, other);
  carrot = makeCarrot(M); carrot.position.set(0, 0.05, -0.12); carrot.rotation.x = 0.9; carrot.scale.setScalar(0.7); fist.add(carrot);
  phoneModel = blocks([[-0.05, -0.1, -0.01, 0.05, 0.1, 0.01, 0x22223a], [-0.045, -0.09, 0.01, 0.045, 0.09, 0.012, 0x5fffe0], [-0.052, -0.17, -0.02, 0.052, -0.02, 0.0, L.skin, 'plush'], [-0.075, -0.13, -0.02, -0.045, 0.0, 0.02, L.skin, 'ball'], [-0.035, -0.32, -0.03, 0.035, -0.12, 0.03, L.skin, 'cyl']], M); phoneModel.position.set(-0.24, -0.16, -0.42); hands.add(phoneModel);
}
// Comic-book words and loose bits: papers out of the lockers, puffs behind anyone in flight
let shove = 0, kick = 0, wide = 74, bits = [], words = [], bitBatch = null;
const BITS = 240, bitAt = new THREE.Object3D(), bitTint = new THREE.Color();
const PAPER = [0xffffff, 0xfff0a0, 0xa8d8ff, 0xffffff, 0xffb8c8];
function bit(x, y, z, vx, vy, vz, life, size, tint, fall = 9) { if (bits.length < BITS) bits.push({ x, y, z, vx, vy, vz, life, full: life, size, tint, fall, turn: Math.random() * 6, spin: Math.random() * 12 - 6 }); }
const papers = (q, n) => { for (let i = 0; i < n; i++) bit(q.pos.x, q.y + 0.6 + Math.random() * 1.2, q.pos.z, Math.random() * 6 - 3, 1.5 + Math.random() * 3.5, Math.random() * 6 - 3, 1.1 + Math.random() * 0.7, 0.05 + Math.random() * 0.06, PAPER[i % 5], 6); };
function comic(s, x, y, z, size) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 72; const g = c.getContext('2d');
  for (const [col, r] of [['#1b2350', 1], ['#ffe14d', 0.92], ['#ff8a2a', 0.66]]) { g.fillStyle = col; g.beginPath(); for (let i = 0; i < 28; i++) { const a = i / 28 * 6.283, k = r * (i % 2 ? 0.66 : 1); g.lineTo(64 + Math.cos(a) * 63 * k, 36 + Math.sin(a) * 35 * k); } g.fill(); }
  g.font = 'bold 27px "Courier New", monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 6; g.strokeStyle = '#1b2350'; g.strokeText(s, 64, 37); g.fillStyle = '#fff'; g.fillText(s, 64, 37);
  const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: asTexture(c), transparent: true, depthTest: false })); m.position.set(x, y, z); m.renderOrder = 9; scene.add(m); words.push({ m, t: 0, size });
}
function stunts(dt) {
  shove = Math.max(0, shove - dt * 3); kick = Math.max(0, kick - dt * 1.6);
  const lens = halfAngle(sim.phone.camera ? sim.phone.zoom : 1) * 360 / Math.PI; wide += (lens - wide) * Math.min(1, dt * 14);
  const fov = wide + Math.sin(kick * Math.PI) * 16; if (Math.abs(cam.fov - fov) > 0.05) { cam.fov = fov; cam.updateProjectionMatrix(); }
  for (const q of sim.people) if (q.fly && dt) for (let i = 0; i < 2; i++) bit(q.pos.x + Math.random() * 0.5 - 0.25, q.y + q.lift + 0.6 + Math.random() * 0.8, q.pos.z + Math.random() * 0.5 - 0.25, 0, 0, 0, 0.4, 0.09, 0xffffff, 0);
  bits = bits.filter(b => { b.life -= dt; b.vy -= b.fall * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.turn += b.spin * dt; return b.life > 0; });
  bits.forEach((b, i) => { bitAt.position.set(b.x, b.y, b.z); bitAt.rotation.set(b.turn, b.turn, 0); const k = Math.min(1, b.life / b.full * 2) * b.size * 2; bitAt.scale.set(k, k * 0.15, k * 1.3); bitAt.updateMatrix(); bitBatch.setMatrixAt(i, bitAt.matrix); bitBatch.setColorAt(i, bitTint.set(b.tint)); });
  bitBatch.count = bits.length; bitBatch.visible = bits.length > 0; bitBatch.instanceMatrix.needsUpdate = true; if (bitBatch.instanceColor) bitBatch.instanceColor.needsUpdate = true;
  words = words.filter(w => { w.t += dt; const k = w.t < 0.12 ? w.t / 0.12 * 1.25 : 1.25 - Math.min(0.25, (w.t - 0.12) * 2); w.m.scale.set(1.8 * w.size * k, 1.01 * w.size * k, 1); w.m.position.y += dt * 0.25; if (w.t < 0.95) return true; scene.remove(w.m); w.m.material.map.dispose(); w.m.material.dispose(); return false; });
}
function splat(s) {
  const m = blocks([[-0.06, -0.06, -0.06, 0.06, 0.06, 0.06, 0xff8a2a, 'crumple'], [0.08, 0.02, 0, 0.14, 0.08, 0.06, 0xffb060, 'crumple'], [-0.15, -0.02, 0.04, -0.09, 0.04, 0.1, 0xff9d3d, 'crumple'], [0, 0.1, -0.1, 0.06, 0.16, -0.04, 0xffb060, 'crumple']], view.mats);
  m.position.set(s.x, s.y, s.z); scene.add(m); splats.push({ m, t: 0.45 });
}
function props(dt) {
  const inHand = mode === 'play' && !sim.player.hiding && !sim.game; if (sim.struggle) shove = 0.55 + Math.sin(performance.now() / 45) * 0.12; // pushing back
  hands.visible = inHand && !sim.phone.camera; swing = Math.max(0, swing - dt * 4.5);
  const reach = Math.sin(swing * Math.PI), bob = Math.sin(sim.player.bob) * 0.012;
  const push = Math.sin(Math.min(1, shove * 1.3) * Math.PI); // both arms up and over for the hit-stick
  fist.visible = (sim.canFight || shove > 0) && !sim.phone.open; fist.position.set(0.24 - reach * 0.16, -0.22 + reach * 0.1 + bob + push * 0.16, -0.38 - reach * 0.34 - push * 0.24); fist.rotation.x = push * 0.5;
  other.visible = shove > 0 && !sim.phone.open; other.position.set(-0.24, -0.22 + push * 0.16, -0.38 - push * 0.24); other.rotation.x = push * 0.5;
  carrot.visible = sim.bag.carrot > 0; phoneModel.visible = sim.phone.open;
  while (flying.length < sim.shots.length) { const m = makeCarrot(view.mats); scene.add(m); flying.push(m); }
  flying.forEach((m, i) => { const s = sim.shots[i]; m.visible = !!s; if (s) { m.position.set(s.x, s.y, s.z); m.rotation.set(s.life * 14, Math.atan2(-s.vx, -s.vz), 0); } });
  splats = splats.filter(s => { s.t -= dt; s.m.scale.setScalar(0.4 + (0.45 - s.t) * 4); s.m.position.y -= dt * 0.6; if (s.t > 0) return true; scene.remove(s.m); s.m.geometry.dispose(); return false; });
  if (sim.decor.length !== decorCount) { decorCount = sim.decor.length; if (decor) { scene.remove(decor); decor.geometry.dispose(); } decor = blocks(sim.decor.map(b => [b.x0, b.y0, b.z0, b.x1, b.y1, b.z1, b.tint]), view.mats); decor.rotation.y = FRAMES.v?.a || 0; scene.add(decor); }
}

// ---- Loop ----
const idle = { keys: {}, pressed: new Set() };
let stride = 0;
function tick(dt) {
  if (mode === 'credits') { rollCredits(); if (mode === 'credits') return view.draw(scene, dt, { minutes: 870 }); }
  if (mode === 'play' && !mapOpen && !touch.sideways) {
    sim.aspect = cam.aspect; sim.step(dt, { keys, pressed }); pressed.clear();
    if (mode === 'play') hud(dt);
    if ((stride += sim.player.speed * dt) > 2.3) { stride = 0; if (!sim.player.crouching) audio.play('step'); }
  } else if (mode === 'title') sim.step(dt, idle);

  view.animateDoors(sim.world, dt); props(dt); stunts(mode === 'play' && !mapOpen ? dt * (sim.lesson ? 1 : sim.pace) : mode === 'title' ? dt : 0);
  if (mode === 'title') { const [at, turn] = CAMERA.title(performance.now() / 9000); cam.position.set(...at); cam.rotation.set(...turn, 0); }
  else if (mode === 'select') { cam.position.set(...CAMERA.select); cam.rotation.set(-0.06, Math.PI, 0); }
  else sim.player.place(cam);

  const live = mode === 'play' && !mapOpen || mode === 'title', slow = live ? dt * sim.pace : 0;
  for (const p of sim.people) {
    if (!models.has(p)) { const m = new Model(p.look, view.mats); models.set(p, m); scene.add(m.root); }
    const m = models.get(p), away = Math.hypot(p.pos.x - cam.position.x, p.pos.z - cam.position.z); m.focus(away < (m.near ? 8 : 7)); m.update(p, slow, cam.rotation.y);
  }
  for (const [p, m] of models) m.root.visible = sim.people.includes(p);
  for (const h of heroes) h.m.focus(true), h.m.update(h.p, dt, 0);
  for (const i of sim.items) { if (!items.has(i)) { const m = makeItem(i, view.mats); items.set(i, m); scene.add(m); } items.get(i).visible = i.shown; }
  const play = mode === 'play' || mode === 'menu';
  view.draw(scene, dt, play ? { minutes: sim.minutes, level: sim.chase?.level, hiding: !!sim.player.hiding, frozen: !!sim.lesson, slam: sim.slowFor > 0, focus: sim.focusFor > 0, held: !!sim.struggle, health: sim.health / sim.maxHealth } : { minutes: 870 });
  if (wanted) { const pic = wanted; wanted = null; develop(pic); }
  if (printFor > 0 && (printFor -= dt) <= 0 || mode !== 'play') $('print').hidden = true;
}
touch.start(); title();
let last = performance.now();
view.renderer.setAnimationLoop(now => { tick(Math.min(0.1, (now - last) / 1000)); last = now; });
if (import.meta.env.DEV) window.__game = { get sim() { return sim; }, get mode() { return mode; }, get info() { return view.renderer.info.render; }, view, tick, keys, pressed, touch };
