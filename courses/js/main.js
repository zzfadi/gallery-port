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
let leaveRoom = null; // set while a real phone stands in the room
const relayout = () => {
  if (leaveRoom && sideways()) { env.room = false; leaveRoom(); }
  return mode() === view.mode && view.real === env.phone ? view.layout() : view.setMode(mode());
};
addEventListener('resize', relayout);
store.on('pref:size', () => view.layout());

/* ---------- the way in ---------- */
let stage = null;
let loading = null;

/** three.js and the room come after the first paint, and only where they can run. */
function buildRoom() {
  loading ??= (async () => {
    const test = document.createElement('canvas').getContext('webgl2');
    if (!test) return false;
    test.getExtension('WEBGL_lose_context')?.loseContext();
    const { createStage } = await import('./stage/stage.js');
    stage = await createStage({ canvas: $('stage'), phone, space: $('space'), view, store, env, sound, stickers: app.stickers, live: app.liveVideo });
    stage.onLost = () => { view.stage = stage = null; env.room = false; view.setMode(mode()); };
    stage.onFlip = on => document.body.classList.toggle('flipped', on);
    view.stage = stage;
    view.celebrate = (before, after) => stage?.celebrate(before, after);
    view.lab = () => !!app.lab;
    app.relight();
    return true;
  })().catch(err => { console.warn('The room could not be built, showing the plain phone.', err); return false; });
  return loading;
}

/** A real phone: it hovers in the room for a moment, then you fall into its screen. */
async function enterRoom({ stay = false } = {}) {
  if (sideways()) { if (stay) app.toast('Hold your phone upright first'); else view.setMode('full'); return; }
  env.room = true;
  if (!stage && !(await buildRoom())) { env.room = false; view.setMode(mode()); return; }
  stage.sleep(false);
  view.setMode('stage');
  stage.surface();
  app.light();
  let tapped;
  const tap = new Promise(ok => { tapped = ok; });
  stage.onTap = tapped;
  if (!stay) stage.arrived().then(() => wait(store.state.started ? 350 : 1000)).then(tapped);
  leaveRoom = tapped;
  await tap;
  leaveRoom = null;
  stage.onTap = null;
  if (!sideways()) await stage.dive();
  env.room = false;
  view.setMode(mode());
  if (view.mode === 'full') stage.sleep(true);
}
app.enterRoom = () => enterRoom({ stay: true });

app.start();
if (env.phone) {
  if (env.reduced) { view.setMode('full'); reveal(); } else {
    const entered = enterRoom();
    await Promise.race([loading, wait(3500)]);
    reveal();
    entered.catch(err => { console.warn(err); env.room = false; view.setMode('full'); });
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
function reveal() { phone.classList.remove('wait'); phone.classList.add('lit'); }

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
handB.hidden = !stage;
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
  if (e.metaKey || e.ctrlKey || e.altKey || typing(e.target)) return;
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
