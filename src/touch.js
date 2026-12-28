// Touchscreen controls. They press the same keys a keyboard would, so the rules of the game never know the difference.
// Left thumb: a stick that appears where you touch (all the way out is a sprint). Right thumb: drag to look. Everything else is a button with data-key.

// ---- The game's texts name keys. On a touchscreen they name buttons instead ----
const WORDS = [
  [/Mouse to look, WASD to walk/, 'Left thumb walks, or runs if you push it all the way. Drag on the right to look'], [/Key 2 is involved/, 'The hit-stick is involved'],
  [/Press P to read it, P again to put it away/, 'Tap Phone to read it, and again to put it away'],
  [/Press P\b/, 'Tap Phone'], [/Press M for/, 'Tap Map for'], [/M: map, F: camera/, 'The Map and Camera buttons are at the top'],
  [/press Q\b/, 'tap Pick up'], [/Press Space to talk/, 'Get close and tap Talk'], [/Press 1 to/, 'Tap Juke to'], [/Press 2 to/, 'Tap Hit-stick to'], [/Press 3 to/, 'Tap Spin to'],
  [/Hold C to crouch/, 'Tap Crouch to sneak'], [/Press E at the doors/, 'Go to the doors and tap Go home'], [/Press E to (\w)/, (_, c) => 'Tap to ' + c],
  [/F raises the camera, the mouse wheel zooms, left click takes it/, 'Tap Camera, zoom with + and -, then tap Take photo'], [/phone out, left click/, 'Tap Camera, then Take photo'],
  [/1 juke, 2 hit-stick, 3 spin/, 'Juke, Hit-stick or Spin'], [/Left click punches/, 'Hit punches'], [/left click to throw/, 'tap Hit to throw'],
  [/Left click for a quiet knockout/, 'Quiet knockout'], [/Left click: take it/, ''], [/, mouse wheel/, ''], [/F: put away/, 'Camera: put away'],
  [/press the right keys/, 'tap the right buttons'], [/Space when/, 'Tap when'], [/\(key 6\) /, ''], [/T: track/, 'Tap here: track'], [/the wheel now zooms/, 'the camera now zooms'],
  [/\bLeft click\b/, 'Tap Hit'], [/\bleft click\b/, 'tap Hit'], [/Click to look around/, 'Drag to look around'],
];
export const inTouch = s => WORDS.reduce((t, [from, to]) => t.replace(from, to), s);
// "Press E to open" makes a button that says Open. null: it is only a message, such as a locked door
export const buttonFor = s => { const m = /^Press E to (.)(.*)$/.exec(s || ''); return m && m[1].toUpperCase() + m[2]; };

// ---- The stick: which way, and how far from 0 to 1 ----
export const RIM = 58;
export function steer(dx, dy) {
  const far = Math.hypot(dx, dy), k = Math.min(1, far / RIM);
  return k < 0.2 ? null : { f: -dy / far, r: dx / far, sprint: k > 0.92 };
}
const MOVE = ['KeyW', 'KeyS', 'KeyA', 'KeyD', 'ShiftLeft'];
export function hold(keys, s) {
  keys.stick = s && { f: s.f, r: s.r };
  const on = s ? [s.f > 0.4, s.f < -0.4, s.r < -0.4, s.r > 0.4, s.sprint] : []; // moves such as the juke read these
  MOVE.forEach((k, i) => { keys[k] = !!on[i]; });
}

// ---- Fingers ----
// h: { keys, playing(), look(dx, dy), press(code), changed(on) }
export function createTouch(h) {
  const root = document.getElementById('touch'), stick = root.querySelector('.stick'), knob = stick.firstElementChild;
  const small = matchMedia('(pointer: coarse)').matches, upright = matchMedia('(orientation: portrait) and (max-width: 600px)');
  let walk = null, turn = null, eat = false;
  const drop = () => { walk = turn = null; stick.classList.remove('held', 'fast'); stick.style.left = stick.style.top = knob.style.transform = ''; hold(h.keys, null); };
  const touch = { on: false, small, drop, get sideways() { return touch.on && upright.matches; } };
  const set = on => { if (touch.on === on) return; touch.on = on; document.body.classList.toggle('touch', on); drop(); h.changed(on); };
  addEventListener('pointerdown', e => {
    if (e.pointerType !== 'touch') { if (e.pointerType === 'mouse') set(false); return; }
    set(true); eat = false; if (!h.playing()) return;
    const b = e.target.closest('[data-key]');
    if (b) { eat = true; b.classList.add('down'); setTimeout(() => b.classList.remove('down'), 120); if (b.dataset.key === 'KeyC') h.keys.KeyC = !h.keys.KeyC; else h.press(b.dataset.key); return; }
    if (e.target.closest('.screen')) return;
    eat = true;
    if (e.clientX < innerWidth * 0.42) { if (!walk) { walk = { id: e.pointerId, x: e.clientX, y: e.clientY }; stick.style.left = `${walk.x}px`; stick.style.top = `${walk.y}px`; stick.classList.add('held'); } }
    else if (!turn) turn = { id: e.pointerId, x: e.clientX, y: e.clientY };
  }, true);
  addEventListener('pointermove', e => {
    if (walk?.id === e.pointerId) {
      const dx = e.clientX - walk.x, dy = e.clientY - walk.y, s = steer(dx, dy), k = Math.min(1, RIM / (Math.hypot(dx, dy) || 1));
      hold(h.keys, s); knob.style.transform = `translate(${dx * k}px, ${dy * k}px)`; stick.classList.toggle('fast', !!s?.sprint);
    } else if (turn?.id === e.pointerId) { h.look((e.clientX - turn.x) * 2.6, (e.clientY - turn.y) * 2.2); turn.x = e.clientX; turn.y = e.clientY; }
  });
  for (const type of ['pointerup', 'pointercancel']) addEventListener(type, e => { if (walk?.id === e.pointerId) { const t = turn; drop(); turn = t; } else if (turn?.id === e.pointerId) turn = null; });
  // Without this, a tap that opens a menu would also press whatever menu button turns up under the finger
  addEventListener('touchstart', e => { if (eat && e.cancelable) e.preventDefault(); }, { passive: false });
  for (const type of ['gesturestart', 'contextmenu']) addEventListener(type, e => { if (touch.on) e.preventDefault(); });
  touch.start = () => { if (small) set(true); else h.changed(false); };
  return touch;
}
