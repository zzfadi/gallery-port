// The bench: one small app, really running, scaled to the room there is. People try it here, the robot tests it here,
// and while it is being written, its code runs through.
import { h } from '../util.js';
import { appFrame } from './sandbox.js';

const TALL = 440; // the height a small app needs
const LEAST = .72; // smaller than that nobody can read it

export function bench() {
  const place = h('div.b-app');
  const text = h('pre.b-text', { 'aria-hidden': 'true' });
  const tip = h('i.b-finger', { hidden: true });
  const phone = h('div.b-phone', place, text, tip);
  const el = h('div.b-bench', phone);
  let live = null;

  const sized = new ResizeObserver(() => {
    const { clientWidth: w, clientHeight: tall } = el;
    if (!w || !tall) return;
    const k = Math.min(1, Math.max(LEAST, tall / TALL));
    Object.assign(phone.style, { width: `${Math.min(410, w / k)}px`, height: `${tall / k}px`, transform: `translateX(-50%) scale(${k})` });
  });
  sized.observe(el);

  const clear = () => {
    live?.dispose();
    live = null;
    place.replaceChildren();
    phone.classList.remove('writing');
    tip.hidden = true;
  };
  return {
    el,
    place,
    clear,
    /** An app to try. */
    open(html, options) {
      clear();
      live = appFrame(html, options);
      place.append(live.el);
    },
    /** The end of what has been written so far. */
    code(all) {
      const from = all.search(/<!doctype|<html|<edit>/i);
      if (from < 0) return;
      phone.classList.add('writing');
      text.textContent = all.slice(from).split('\n').slice(-26).join('\n');
    },
    /** The robot's finger. */
    finger(x, y, tap) {
      tip.hidden = x === null || x === undefined;
      if (tip.hidden) return;
      tip.style.transform = `translate(${x}px, ${y}px)`;
      tip.classList.toggle('tap', tap);
    },
    stop() { sized.disconnect(); clear(); },
  };
}
