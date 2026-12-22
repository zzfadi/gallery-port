// Small helpers shared by every module. Nothing here knows about the phone.

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const ease = {
  out: t => 1 - Math.pow(1 - t, 3),
  inOut: t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  back: t => 1 + 2.4 * Math.pow(t - 1, 3) + 1.4 * Math.pow(t - 1, 2),
};
export const wait = ms => new Promise(r => setTimeout(r, ms));
export const uid = () => Math.random().toString(36).slice(2, 9);
export const pick = list => list[Math.floor(Math.random() * list.length)];
export const mmss = secs => { const s = Math.round(secs); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
export const plural = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`;

export function shuffle(list) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Build a DOM node: h('button.big#go', { onclick, 'aria-label': 'Go' }, 'text', childNode, …)
 * Strings always become text nodes, so words from people, links or a model can never turn into markup.
 */
export function h(spec, props, ...kids) {
  const [, tag = 'div', rest = ''] = spec.match(/^([a-z0-9-]+)?(.*)$/i);
  const node = document.createElement(tag || 'div');
  for (const part of rest.match(/[.#][^.#]+/g) || []) {
    if (part[0] === '#') node.id = part.slice(1);
    else node.classList.add(part.slice(1));
  }
  if (props && (typeof props !== 'object' || props instanceof Node || Array.isArray(props))) {
    kids.unshift(props);
    props = null;
  }
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on') && typeof v === 'function') node.addEventListener(k.slice(2), v);
    else if (k === 'style' && typeof v === 'object') {
      for (const [p, val] of Object.entries(v)) p.startsWith('--') ? node.style.setProperty(p, val) : (node.style[p] = val);
    } else if (k === 'html') node.innerHTML = v; // only ever called with strings written in this code base
    else if (k in node && typeof v === 'boolean') node[k] = v;
    else node.setAttribute(k, v === true ? '' : v);
  }
  add(node, kids);
  return node;
}

export function add(node, ...kids) {
  for (const kid of kids.flat(Infinity)) {
    if (kid == null || kid === false) continue;
    node.append(kid instanceof Node ? kid : document.createTextNode(String(kid)));
  }
  return node;
}

/** Turn a trusted SVG or HTML string (from this code base only) into a node. */
export function svg(markup) {
  const t = document.createElement('template');
  t.innerHTML = markup.trim();
  return t.content.firstElementChild;
}

/** requestAnimationFrame tween that can be cancelled. */
export function tween(ms, step, done, curve = ease.out) {
  let raf = 0;
  let over = false;
  const t0 = performance.now();
  const tick = now => {
    if (over) return;
    const t = clamp((now - t0) / ms);
    step(curve(t), t);
    if (t < 1) raf = requestAnimationFrame(tick);
    else { over = true; done?.(); }
  };
  raf = requestAnimationFrame(tick);
  return () => { over = true; cancelAnimationFrame(raf); };
}

export function emitter() {
  const map = new Map();
  return {
    on(name, fn) {
      if (!map.has(name)) map.set(name, new Set());
      map.get(name).add(fn);
      return () => map.get(name).delete(fn);
    },
    emit(name, ...args) { for (const fn of [...(map.get(name) || [])]) fn(...args); },
  };
}

/** Relative luminance decides whether text on a colour should be dark or light. */
export function inkOn(hex) {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [n >> 16, (n >> 8) & 255, n & 255].map(v => {
    v /= 255;
    return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4;
  });
  return .2126 * r + .7152 * g + .0722 * b > .32 ? '#0A0C14' : '#F5F3EE';
}

/** A link that leaves the phone. Inside claude.ai the viewer opens it, everywhere else it gets a tab of its own. */
export const away = (href, props, ...kids) => h('a', { href, ...(window.claude ? {} : { target: '_blank', rel: 'noopener' }), ...props }, kids);

export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const area = h('textarea', { style: { position: 'fixed', opacity: 0 } });
    area.value = text;
    document.body.append(area);
    area.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch { /* not allowed here */ }
    area.remove();
    return ok;
  }
}
