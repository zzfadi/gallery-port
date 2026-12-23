// Where the phone's screen is on this page, and how big.
//   stage: a 3D phone in the room (computers, tablets)
//   full:  the page itself is the screen (real phones, narrow windows)
//   flat:  a drawn phone, for browsers without WebGL
// A real phone can step back out of its screen. Then it is shown from far, in 3D or drawn, the way it is held.
import { emitter, wait, clamp } from './util.js';

export const ASPECT = 390 / 844;
const SIZE = { s: .72, m: .87, l: .965 };

/** Logical screen size and scale for a window. Text stays 1:1 whenever the window allows it. Lying down it is larger, but not when `dense`. */
export function fit(orient, winW, winH, size = 'm', dense = false) {
  if (orient === 'port') {
    const h = Math.min(winH * SIZE[size] - 22, (winW - 46) / ASPECT, 1010);
    const w = h * ASPECT;
    const W = clamp(Math.round(w), 375, 430);
    return { W, H: Math.round(W / ASPECT), scale: w / W };
  }
  const w = Math.min(winW * (size === 's' ? .78 : .93) - 26, ((winH * .86 - 22) / ASPECT), 1320);
  const W = dense ? clamp(Math.round(w / 1.05), 844, 1240) : clamp(Math.round(w / 1.25), 844, 1000);
  return { W, H: Math.round(W * ASPECT), scale: w / W };
}

export function createView({ phone, env, store }) {
  const bus = emitter();
  let turns = 0; // a turn that was overtaken by another one, or by a new window size, does nothing any more
  let turning = Promise.resolve();
  const view = {
    W: 390, H: 844, scale: 1,
    orient: 'port', // how the picture lies now
    facing: 'port', // how it will lie once a turn that has begun is over
    mode: '', real: false, sideways: false, stage: null,
    dense: false, // small text while the phone lies: a lab that looks like a real tool wants it
    own: null, // a real phone keeps its own proportions, also while it is shown in the room
    on: bus.on,
    get has3d() { return !!view.stage; },

    fitFor(orient) {
      const h = document.documentElement.clientHeight || innerHeight;
      if (!view.own) return fit(orient, innerWidth, h, store.pref('size'), view.dense);
      // a real phone from far: `rise` leaves more room below it, for the buttons, than above it
      const { W, H } = view.own;
      return W > H ? { W, H, scale: Math.min(.62, (h - 120) / h), rise: h * .03 } : { W, H, scale: Math.min(.8, (h - 150) / H) * .8, rise: h * .05 };
    },

    /** Pick the way of showing the phone and lay it out. */
    setMode(mode) {
      const was = view.mode;
      view.mode = mode;
      view.real = env.phone;
      phone.classList.toggle('real', view.real);
      document.body.classList.toggle('inside', mode === 'full');
      document.body.classList.toggle('room', view.real && mode !== 'full');
      document.body.classList.toggle('no-stage', mode === 'flat');
      phone.classList.toggle('flat', mode === 'flat');
      if (mode !== 'full') { view.sideways = false; phone.classList.remove('sideways'); phone.style.visibility = ''; }
      if (was && was !== mode) view.facing = view.real && innerWidth > innerHeight ? 'land' : view.real ? 'port' : view.orient;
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
        view.own = view.real ? { W: w, H: h } : null;
        view.orient = !view.real ? view.facing : w > h * 1.05 ? 'land' : 'port';
        turns++;
        const f = view.fitFor(view.orient);
        Object.assign(view, f);
        size(f.W, f.H);
        if (view.mode === 'stage') view.stage?.layout(view);
        else {
          // Its edges lie on whole pixels. Otherwise a line of what is underneath shows around a sheet.
          const wide = Math.round(f.W * f.scale), high = Math.round(f.H * f.scale);
          const x = Math.round((w - wide) / 2), y = Math.round((h - high) / 2 - (f.rise || 0));
          phone.style.transform = `translate(${x}px, ${y}px) scale(${wide / f.W}, ${high / f.H})`;
        }
      }
      view.facing = view.orient;
      bus.emit('layout');
    },

    /** The drawn phone comes so close that its screen fills the window. In 3D the stage does this. */
    async fill() {
      phone.style.transform = 'none';
      await wait(env.reduced ? 0 : 350);
    },

    /** The phone keeps its size and its place, only what is on it gets smaller or larger. */
    setDense(on) {
      if (view.dense === on) return;
      view.dense = on;
      if (view.orient === 'land' && view.facing === 'land') view.layout();
    },

    canTurn: () => !view.real,

    /** On most computers the phone grows when it lies down. Is that a clear gain in this window? */
    get roomier() { return view.mode !== 'full' && !view.real && view.fitFor('land').scale > view.fitFor('port').scale * 1.1; },

    /** Resolves when the phone lies that way, also if it was on its way already. */
    turn(to) {
      if (to === view.facing) return turning;
      if (view.mode === 'full') {
        // A page cannot turn a real phone. It can lay its own picture sideways, and the hand follows.
        if (innerWidth > innerHeight) return turning;
        view.sideways = to === 'land';
        view.layout();
        return turning;
      }
      view.facing = to;
      const mine = ++turns;
      const swap = () => { // the picture changes halfway
        if (mine !== turns) return;
        view.orient = to;
        const f = view.fitFor(to);
        Object.assign(view, f);
        size(f.W, f.H);
        bus.emit('layout');
      };
      turning = view.mode === 'stage' && view.stage ? view.stage.turn(to, swap) : blink();
      return turning;

      async function blink() {
        phone.classList.add('blink');
        await wait(env.reduced ? 0 : 90);
        if (mine === turns) view.layout();
        phone.classList.remove('blink');
      }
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
