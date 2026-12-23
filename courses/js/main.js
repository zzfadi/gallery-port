// Start here. Reads what this device can do, loads the course, puts the phone in the room.
import { h, svg, wait } from './util.js';
import { icon } from './icons.js';
import { createStore } from './store.js';
import { loadContent } from './content.js';
import { createSound } from './sound.js';
import { createView } from './view.js';
import { createApp } from './app/shell.js';

const $ = id => document.getElementById(id);
const query = new URLSearchParams(location.search);
const phone = $('phone');
const calmQuery = matchMedia('(prefers-reduced-motion: reduce)');

const env = {
  touch: matchMedia('(pointer: coarse)').matches,
  get reduced() { return calmQuery.matches; },
  get phone() { return innerWidth < 500 || (env.touch && Math.min(innerWidth, innerHeight) < 560); },
  mediaCors: /(^|\.)zuabi\.dev$|^localhost$|^127\.0\.0\.1$/.test(location.hostname),
};

const store = createStore();
const sound = createSound(store);
const view = createView({ phone, env, store });

phone.classList.add('wait');
const content = await loadContent();
const app = createApp({ root: phone, content, store, sound, env, view });

const mode = () => (env.phone && !env.room ? 'full' : view.stage ? 'stage' : 'flat');
const sideways = () => innerWidth > innerHeight * 1.05;
let small = env.phone;
let trip = 0;    // the last move into the screen or out of it wins
let hurry = null; // ends the first look at once
const relayout = () => {
  if (env.phone !== small) { small = env.phone; swap(); return; }
  if (hurry && sideways()) { trip++; hurry = null; env.room = false; stage?.sleep(true); }
  return mode() === view.mode && view.real === env.phone ? view.layout() : view.setMode(mode());
};
addEventListener('resize', relayout);
store.on('pref:size', () => view.layout());

/* ---------- the room ---------- */
let stage = null;
let loading = null;
let losses = 0;

/** three.js and the room come after the first paint, and only where they can run. */
function buildRoom() {
  loading ??= (async () => {
    const test = document.createElement('canvas').getContext('webgl2');
    if (!test) return false;
    test.getExtension('WEBGL_lose_context')?.loseContext();
    const { createStage } = await import('./stage/stage.js');
    stage = await createStage({ canvas: $('stage'), phone, space: $('space'), view, store, env, sound, stickers: app.stickers, live: app.liveVideo });
    stage.onLost = lost;
    stage.onFlip = on => document.body.classList.toggle('flipped', on);
    stage.onTap = tapped;
    if (mode() === 'full') stage.sleep(true);
    view.stage = stage;
    view.celebrate = (before, after) => stage?.celebrate(before, after);
    view.lab = () => !!app.lab;
    app.relight();
    return true;
  })().catch(err => { console.warn('The room could not be built, showing the plain phone.', err); return false; });
  return loading;
}

/** Phones and tablets take the 3D away from pages in the background. The drawn phone stands in, and the room can be built again. */
function lost() {
  const old = $('stage');
  const canvas = old.cloneNode();
  canvas.removeAttribute('style');
  old.replaceWith(canvas);
  view.stage = stage = loading = null;
  document.body.classList.remove('hand', 'holding', 'flipped');
  view.setMode(mode());
  paintTools();
  if (++losses < 4) setTimeout(() => (document.hidden ? document.addEventListener('visibilitychange', rebuild, { once: true }) : rebuild()), 1000);
}
async function rebuild() {
  const needed = () => !env.phone || app.out; // inside a real phone nobody sees the room. The next step out builds it
  if (!needed() || !(await buildRoom()) || !needed()) return;
  if (env.phone) appear(); else view.setMode(mode());
  stage.place(!env.phone);
  paintTools();
}

/* ---------- a real phone: into its screen, and out again ---------- */

/** Show the phone from far: in 3D, or drawn as long as the room is not there. `out`: it flies there from where the screen is now. */
function appear(out) {
  const glass = out && view.mode === 'full';
  env.room = true;
  stage?.sleep(false);
  view.setMode(mode());
  stage?.surface(glass);
  app.light();
}
const tapped = () => (app.out ? app.stepIn() : hurry?.());

/** The first look: the phone rises over the wafer, hangs there for a moment, and you fall into its screen. */
async function intro() {
  const mine = ++trip;
  const ready = !sideways() && await Promise.race([buildRoom(), wait(2500)]);
  if (mine !== trip) return;
  if (!ready || sideways()) { view.setMode('full'); reveal(); return; }
  appear();
  reveal();
  const enough = new Promise(ok => { hurry = ok; });
  stage.arrived().then(() => wait(store.state.started ? 350 : 1000)).then(hurry);
  await enough;
  hurry = null;
  if (mine === trip) await stepIn();
}

async function stepOut() {
  const mine = ++trip;
  hurry = null;
  document.body.classList.add('out');
  phone.inert = true;
  appear(true);
  $('keep').focus({ preventScroll: true });
  if (stage) return;
  await wait(env.reduced ? 60 : 450); // building the room takes all a phone has, so the drawn one comes to rest first
  if (mine !== trip || !(await buildRoom()) || mine !== trip) return;
  appear();
  stage.place();
}

async function stepIn() {
  if (!env.phone) return;
  const mine = ++trip;
  document.body.classList.remove('out');
  phone.inert = false;
  await (view.mode === 'stage' ? stage.dive() : view.fill());
  if (mine !== trip) return;
  env.room = false;
  view.setMode(mode());
  stage?.sleep(true);
}

/** The window became as narrow as a phone, or wide again. */
async function swap() {
  trip++;
  hurry = null;
  env.room = false;
  document.body.classList.remove('out');
  phone.inert = false;
  stage?.sleep(small);
  view.setMode(mode());
  reveal();
  if (small || !(await buildRoom()) || small) return;
  view.setMode(mode());
  stage.place(true);
  paintTools();
}

$('keep').addEventListener('click', () => app.stepIn('feed'));
$('space').addEventListener('click', e => { // the drawn phone has no hands of its own
  const box = phone.getBoundingClientRect();
  if (app.out && view.mode === 'flat' && e.clientX > box.left && e.clientX < box.right && e.clientY > box.top && e.clientY < box.bottom) app.stepIn();
});

app.start();
app.on('room', out => (out ? stepOut() : stepIn()));
if (env.phone) {
  if (app.out) { // reloaded while the phone was seen from far
    await Promise.race([buildRoom(), wait(2500)]);
    stepOut();
    reveal();
  } else if (env.reduced) { view.setMode('full'); reveal(); } else {
    intro().catch(err => { console.warn(err); env.room = false; view.setMode('full'); reveal(); });
    await Promise.race([loading, wait(2500)]);
  }
} else {
  view.setMode('flat');
  await Promise.race([buildRoom(), wait(5000)]);
  view.setMode(mode());
  reveal();
  if (stage) {
    stage.at.near = false;
    stage.layout(view);
    const come = () => stage?.come();
    for (const type of ['wheel', 'keydown', 'pointerdown']) addEventListener(type, come, { once: true, passive: true });
    stage.arrived().then(() => wait(env.reduced ? 0 : store.state.started ? 300 : 1300)).then(come);
  }
}
function reveal() { phone.classList.remove('wait'); phone.classList.add('lit'); document.body.classList.add('lit'); }

/* ---------- the room around the phone ---------- */
const tool = (name, label, key, onclick) => h('button', { type: 'button', 'aria-label': label, onclick, 'data-tool': name }, svg(icon[name]), h('b', { 'aria-hidden': 'true' }, label, key ? h('kbd', key) : null));
const turnB = tool('turn', 'Turn the phone', 'R', () => app.turn());
const soundB = tool('soundOff', 'Sound', 'M', () => app.setSound(!store.pref('sound')));
const handB = tool('hand', 'Pick it up', 'H', () => pickUp());
$('tools').append(turnB, handB, soundB);
/** With the hand on, every touch moves the phone instead of what is on it. */
function pickUp(on = !document.body.classList.contains('hand')) {
  if (!stage) return;
  document.body.classList.toggle('hand', on);
  handB.setAttribute('aria-pressed', on);
  if (!on && stage.at.flip) stage.flip();
  if (on) app.toast('Drag it, throw it, spin it');
}
function paintTools() { document.querySelectorAll('[data-tool=hand]').forEach(b => { b.hidden = !stage; b.setAttribute('aria-pressed', document.body.classList.contains('hand')); }); }
paintTools();
const paintSound = () => {
  const on = !!store.pref('sound');
  soundB.setAttribute('aria-pressed', on);
  soundB.firstElementChild.replaceWith(svg(on ? icon.soundOn : icon.soundOff));
};
app.on('sound', paintSound);
paintSound();

$('lead').append(h('b', content.course.title), content.course.pitch);
const hideLead = () => $('lead').classList.toggle('gone', !!store.state.started);
app.on('started', hideLead);
app.on('layout', land => document.body.classList.toggle('turned', land));
store.on('reset', hideLead);
hideLead();

/* ---------- input that belongs to the page, not to one element ---------- */
const typing = t => t?.closest?.('input, textarea, select, [contenteditable], iframe');
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (typing(e.target)) { if (e.key === 'Escape') e.target.blur(); return; } // the next Escape leads out
  if (e.key === 'r' && !app.lab) { app.turn(); e.preventDefault(); return; }
  if (e.key === 'm') { app.setSound(!store.pref('sound')); e.preventDefault(); return; }
  if (e.key === 'h' && stage && !app.lab) { pickUp(); return; }
  if (e.key === 'f' && stage && !app.lab) { stage.flip(); return; }
  if (e.key === 'Escape' && document.body.classList.contains('hand')) { pickUp(false); return; }
  const onButton = e.target.closest?.('button, a, [role=slider]');
  if (onButton && (e.key === ' ' || e.key === 'Enter')) return;
  if (app.key(e)) e.preventDefault();
});

/** Can this scroll box still move in that direction? */
const room = (el, d) => (d > 0 ? el.scrollTop + el.clientHeight < el.scrollHeight - 1 : el.scrollTop > 0);
addEventListener('wheel', e => {
  if (e.ctrlKey) return;
  const box = e.target.closest?.('[data-scroll]');
  if (box && box.dataset.scroll !== 'feed' && room(box, e.deltaY)) return; // a list inside the phone scrolls by itself
  if (e.target.closest?.('iframe')) return;
  e.preventDefault();
  app.wheel(e);
}, { passive: false });

calmQuery.addEventListener('change', () => view.layout());
if (query.has('debug') || /^(localhost|127\.0\.0\.1)$/.test(location.hostname)) window.courses = { app, view, store, content, env, get stage() { return stage; } };
document.documentElement.dataset.ready = '1';
