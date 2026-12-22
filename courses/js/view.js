// Where the phone's screen is on this page, and how big.
//   stage: a 3D phone in the room (computers, tablets)
//   full:  the page itself is the screen (real phones, narrow windows)
//   flat:  a drawn phone, for browsers without WebGL
import { emitter, wait, clamp } from './util.js';

export const ASPECT = 390 / 844;
const SIZE = { s: .72, m: .87, l: .965 };

/** Logical screen size and scale for a window. Text stays 1:1 whenever the window allows it. */
export function fit(orient, winW, winH, size = 'm') {
  if (orient === 'port') {
    const h = Math.min(winH * SIZE[size] - 22, (winW - 46) / ASPECT, 1010);
    const w = h * ASPECT;
    const W = clamp(Math.round(w), 375, 430);
    return { W, H: Math.round(W / ASPECT), scale: w / W };
  }
  const w = Math.min(winW * (size === 's' ? .78 : .93) - 26, ((winH * .86 - 22) / ASPECT), 1320);
  const W = clamp(Math.round(w / 1.25), 844, 1000);
  return { W, H: Math.round(W * ASPECT), scale: w / W };
}

export function createView({ phone, env, store }) {
  const bus = emitter();
  const view = {
    W: 390, H: 844, scale: 1, orient: 'port',
    mode: '', real: false, sideways: false, stage: null,
    own: null, // a real phone keeps its own proportions, also while it is shown in the room
    on: bus.on,
    get has3d() { return !!view.stage; },

    fitFor(orient) {
      const h = document.documentElement.clientHeight || innerHeight;
      if (view.own) return { ...view.own, scale: Math.min(.8, (h - 150) / view.own.H) };
      return fit(orient, innerWidth, h, store.pref('size'));
    },

    /** Pick the way of showing the phone and lay it out. */
    setMode(mode) {
      const was = view.mode;
      view.mode = mode;
      view.real = env.phone;
      phone.classList.toggle('real', view.real);
      document.body.classList.toggle('inside', mode === 'full');
      document.body.classList.toggle('room', view.real && mode === 'stage');
      document.body.classList.toggle('no-stage', mode === 'flat');
      phone.classList.toggle('flat', mode === 'flat');
      if (mode !== 'full') { view.sideways = false; phone.classList.remove('sideways'); phone.style.visibility = ''; }
      if (was && was !== mode) view.orient = view.real && innerWidth > innerHeight ? 'land' : view.real ? 'port' : view.orient;
      view.layout();
    },

    layout() {
      const w = innerWidth;
      const h = document.documentElement.clientHeight || innerHeight;
      if (view.mode === 'full') {
        const wide = w > h * 1.05;
        if (wide) view.sideways = false;
        view.orient = wide || view.sideways ? 'land' : 'port';
        [view.W, view.H] = view.sideways ? [h, w] : [w, h];
        view.scale = 1;
        size(view.W, view.H);
        phone.classList.toggle('sideways', view.sideways);
        phone.style.transform = view.sideways ? `translateX(${w}px) rotate(90deg)` : 'none';
        phone.style.visibility = '';
      } else {
        if (view.real) { view.own = { W: w, H: h }; view.orient = 'port'; } else view.own = null;
        const f = view.fitFor(view.orient);
        Object.assign(view, f);
        size(f.W, f.H);
        if (view.mode === 'stage') view.stage?.layout(view);
        else {
          const x = (w - f.W * f.scale) / 2;
          const y = (h - f.H * f.scale) / 2;
          phone.style.transform = `translate(${x}px, ${y}px) scale(${f.scale})`;
        }
      }
      bus.emit('layout');
    },

    canTurn: () => !view.real,

    async turn(to, { auto } = {}) {
      if (to === view.orient) return;
      if (view.mode === 'full') {
        // A page cannot turn a real phone. It can lay its own picture sideways, and the hand follows.
        if (innerWidth > innerHeight) return;
        view.sideways = to === 'land';
        view.layout();
        return;
      }
      if (view.mode === 'stage' && view.stage) {
        await view.stage.turn(to, () => { // called halfway, when the picture should change
          view.orient = to;
          const f = view.fitFor(to);
          Object.assign(view, f);
          size(f.W, f.H);
          bus.emit('layout');
        });
        return;
      }
      phone.classList.add('blink');
      await wait(env.reduced ? 0 : 90);
      view.orient = to;
      view.layout();
      phone.classList.remove('blink');
    },

    /** From window pixels to the phone's own pixels, whichever way it is lying. */
    toLocal(x, y) {
      if (view.mode === 'stage' && view.stage) return view.stage.toLocal(x, y);
      if (view.sideways) return [y, innerWidth - x];
      if (view.mode === 'full') return [x, y];
      const r = phone.getBoundingClientRect();
      return [(x - r.left) / view.scale, (y - r.top) / view.scale];
    },

    tint: c => view.stage?.tint(c),
    light: (n, total) => view.stage?.light(n, total),
    pulse: () => view.stage?.pulse(),
    celebrate: () => {}, // set in main.js, once there is a room to celebrate in
    clear: on => view.stage?.clear(on),
    canFlip: () => view.mode === 'stage' && !!view.stage,
    flip: () => view.stage?.flip(),
  };
  function size(w, h) {
    phone.style.width = w + 'px';
    phone.style.height = h + 'px';
  }
  return view;
}
