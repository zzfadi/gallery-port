// On the home page an app opens out of its icon, and shrinks back into it when you leave.
import { h } from '../util.js';

const TIME = { duration: 380, easing: 'cubic-bezier(.22, .8, .24, 1)' };
const FULL = { transform: 'none', clipPath: 'inset(0 0 0 0 round 0px)' };

/** Where something lies on the phone, in the phone's own pixels. The phone may hang in the room, turned and far away, so getBoundingClientRect is no help. */
function place(el, host) {
  const at = { x: 0, y: 0, w: el.offsetWidth, h: el.offsetHeight, round: parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0 };
  for (let box = el; box && box !== host; box = box.offsetParent) {
    at.x += box.offsetLeft;
    at.y += box.offsetTop - (box === el ? 0 : box.scrollTop);
  }
  return at;
}

/** `feed` is the pane that opens and closes, `panes` the place where all of them lie. */
export function createZoom({ feed, panes, env }) {
  let end = null;

  /** `opens`: from the icon to the whole screen. Otherwise the way back. */
  function run(icon, at, home, opens) {
    const [w, tall] = [feed.offsetWidth, feed.offsetHeight];
    const s = Math.max(at.w / w, at.h / tall);
    const small = { transform: `translate(${at.x}px, ${at.y}px) scale(${s})`, clipPath: `inset(0 ${w - at.w / s}px ${tall - at.h / s}px 0 round ${at.round / s}px)` };
    const face = h('div.zoom', { 'data-color': icon.dataset.color, style: icon.getAttribute('style') }, h('span', { style: { width: `${at.w / s}px`, height: `${at.h / s}px` } }, icon.matches('.icon-i') ? [...icon.cloneNode(true).childNodes] : null));
    const away = { opacity: 0, transform: 'scale(1.07)' };
    const still = { opacity: 1, transform: 'none' };
    feed.append(face);
    feed.classList.add('zooming');
    home.classList.add('still');
    const moves = [
      feed.animate(opens ? [small, FULL] : [FULL, small], TIME),
      home.animate(opens ? [still, away] : [away, still], TIME),
      face.animate(opens ? [{ opacity: 1 }, { opacity: 0, offset: .45 }, { opacity: 0 }] : [{ opacity: 0 }, { opacity: 1, offset: .5 }, { opacity: 1 }], TIME.duration),
    ];
    end = () => {
      end = null;
      moves.forEach(m => m.cancel());
      face.remove();
      feed.classList.remove('zooming');
      if (opens) home.remove();
    };
    moves[0].onfinish = () => end?.();
  }

  return {
    /** Ask before the feed opens, while the icon is still there. Call what comes back once the feed is in its place. */
    from(icon, home) {
      end?.();
      if (!icon || !home || env.reduced) return null;
      const at = place(icon, panes);
      const { scrollTop } = home;
      return () => {
        home.inert = true;
        panes.prepend(home);
        home.scrollTop = scrollTop;
        run(icon, at, home, true);
      };
    },
    /** The home page is there again: the feed goes back to where it came from. */
    into(icon, home) {
      end?.();
      if (icon && !env.reduced) run(icon, place(icon, panes), home, false);
    },
  };
}
