// The browser's own Back and Forward buttons.
// The shell says where the phone is as a path, such as room, feed, you, prefs. This file keeps the browser's
// history equal to it: one entry for every step, and each entry knows the whole way to itself.
//
// Browsers skip entries that a page adds by itself, and Safari marks such entries for good. So a step is only
// added while somebody touches the page or types. Until then the newest entry remembers the rest of the way in `at`.

const PATIENCE = 1500; // how long one of our own history.go() calls may take before we stop waiting for it

const list = v => (Array.isArray(v) && v.length && v.every(s => typeof s === 'string') ? v.slice() : null);
const read = state => {
  const steps = list(state?.trail);
  return steps && { steps, at: list(state.at) };
};

/**
 * go(path): the browser moved. Show that place, and return where the phone really is after it.
 * name():   what the address says after the #.
 */
export function createTrail({ go, name }) {
  let path = [];       // where the phone is
  let kept = ['?'];    // the same way as the browser's entries tell it, up to the one it is on. '?' tells nothing
  let rest = '';       // what that entry has in `at`
  let walk = null;     // { depth, timer } while a history.go() of ours is under way
  let queued = false;
  let works = false;   // some places do not let a page touch the history at all
  let off = false;
  let clicked = -1e4;

  const awake = () => (navigator.userActivation ? navigator.userActivation.isActive : performance.now() - clicked < 1000);

  /** Browsers also refuse when a page asks too often. Then the next touch tries again. */
  function write(how, state) {
    const n = name();
    try { history[how](state, '', n ? '#' + n : undefined); works = true; return true; } catch { off = !works; return false; }
  }

  /** The address belongs to the screen, whichever entry the browser is on. */
  const rename = () => { if (!off && !walk) write('replaceState', history.state); };

  function sync() {
    if (off || walk || !path.length) return;
    let same = 0;
    while (same < kept.length && same < path.length && kept[same] === path[same]) same++;
    const depth = Math.min(kept.length, path.length, same + 1); // so many entries can stay, the last one perhaps with a new text
    if (depth < kept.length) {
      walk = { depth, timer: setTimeout(() => arrive(null), PATIENCE) };
      history.go(depth - kept.length);
      return;
    }
    const add = path.length > depth && awake();
    const at = path.length > depth && !add ? path.slice() : null;
    if (same < depth || rest !== String(at || '')) {
      const steps = path.slice(0, depth);
      if (!write('replaceState', at ? { trail: steps, at } : { trail: steps })) return;
      kept = steps;
      rest = String(at || '');
    }
    while (add && kept.length < path.length) {
      const steps = path.slice(0, kept.length + 1);
      if (!write('pushState', { trail: steps })) return;
      kept = steps;
    }
  }

  /** Our own history.go() is over. Without a state it went somewhere else, or nowhere. */
  function arrive(state) {
    clearTimeout(walk.timer);
    walk = null;
    kept = state?.steps || ['?'];
    rest = String(state?.at || '');
    rename();
    sync();
  }

  addEventListener('popstate', e => {
    const state = read(e.state);
    if (walk) {
      if (!state || state.steps.length >= walk.depth) { arrive(state); return; }
      clearTimeout(walk.timer); // somebody pressed Back while we were still on our way
      walk = null;
    }
    if (!state) { // an address typed by hand: the shell hears of it through hashchange
      kept.push('?');
      rest = '';
      return;
    }
    kept = state.steps;
    rest = String(state.at || '');
    path = go(state.at || state.steps.slice()).slice();
    rename();
    sync();
  });

  function soon() {
    if (queued) return;
    queued = true;
    queueMicrotask(() => { queued = false; sync(); });
  }

  // The first touch after a while without one: the steps that had to wait can be added now.
  for (const type of ['pointerup', 'touchend', 'click', 'keydown']) {
    addEventListener(type, e => {
      if (type === 'click' || (type === 'keydown' && e.key !== 'Escape')) clicked = performance.now();
      if (kept.length < path.length) soon();
    }, { capture: true, passive: true });
  }

  return {
    /** After a reload: the way to where the phone was. On a fresh visit: null. */
    begin() {
      let state = null;
      try { state = read(history.state); } catch { off = true; }
      if (!state) return null;
      kept = state.steps;
      rest = String(state.at || '');
      return state.at || state.steps.slice();
    },
    /** Several moves in one go count as one. */
    set(next) { path = next.slice(); soon(); },
    rename,
  };
}
