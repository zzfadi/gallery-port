// The frame that the labs share: a calm, dark tool, as you would have it on your computer. A title on top, something to
// look at, and a card that asks. Lying down, the card stands beside it. Its look is in css/labs.css, under “The tool”.
import { h, add } from '../util.js';

/** Put the frame into ctx.root, around `view`, the thing to look at. `opens` names the button for what you should know. */
export function tool(ctx, view, { opens = 'What you know' } = {}) {
  const { root, sound, env, store, id } = ctx;
  const keys = !env.touch && !env.phone; // show which key does it
  root.classList.add('tool');

  /** The key that does the same, for whoever has a keyboard. */
  const kbd = key => (keys && key && key !== 'enter' ? h('kbd', { 'aria-hidden': 'true' }, key.toUpperCase()) : null);
  const button = (name, key, cls, run) => h(`button.t-b${cls ? `.${cls}` : ''}`, { type: 'button', 'data-key': key, onclick: run }, name, kbd(key));

  const title = h('div.t-title');
  const facts = h('aside.t-facts');
  const notes = h('button.t-b.t-notes', { type: 'button', 'aria-expanded': 'false', onclick: () => open(!all.hasAttribute('data-notes')) }, opens);
  const body = h('div.t-body', { 'data-scroll': '' });
  const go = h('div.t-go');
  const card = h('section.t-card', { 'aria-live': 'polite' }, body, go);
  const side = h('div.t-side', facts, card);
  const all = h('div.t-all', h('header.t-top', title, notes), view, side);
  const scroll = h('div.t-scroll', { 'data-scroll': '' });
  const sheet = h('div.t-sheet', { hidden: true }, scroll);
  // The bar with the button lies over what scrolls. The wheel works there too.
  sheet.addEventListener('wheel', e => { if (!scroll.contains(e.target)) scroll.scrollTop += e.deltaY; }, { passive: true });
  root.append(all, sheet);

  function open(on) {
    all.toggleAttribute('data-notes', on);
    notes.setAttribute('aria-expanded', String(on));
  }
  const know = list => h('ul.t-know', list.map(k => h('li', k)));

  /** What the card shows. Where it is cut off, it fades out, so everybody sees that there is more. */
  function fill(...kids) {
    body.replaceChildren();
    add(body, kids);
    body.scrollTop = 0;
  }
  const edge = () => body.classList.toggle('more', body.scrollTop + body.clientHeight < body.scrollHeight - 2);
  body.addEventListener('scroll', edge, { passive: true });
  const sized = new ResizeObserver(edge);
  const filled = new MutationObserver(edge);
  sized.observe(body);
  filled.observe(body, { childList: true, subtree: true });

  /** Ask something in the card, and wait for one of the buttons: [name, key, class, value]. */
  function ask(mode, kids, buttons) {
    card.dataset.mode = mode;
    fill(kids);
    const t0 = performance.now();
    return new Promise(done => {
      go.replaceChildren(...buttons.map(([name, key, cls, value]) => button(name, key, cls, () => {
        if (performance.now() - t0 < 250) return; // the second half of a double click is not an answer
        open(false);
        done(value);
      })));
      if (buttons[0]?.[1] === 'enter') go.firstChild.focus({ preventScroll: true });
    });
  }
  /** The same with answers that need a line each: [text, value, off]. With `back` there is a way back, which answers null. */
  function choose(mode, kids, answers, back) {
    card.dataset.mode = mode;
    go.replaceChildren();
    const t0 = performance.now();
    return new Promise(done => {
      const run = value => () => { if (performance.now() - t0 > 250) { open(false); done(value); } };
      fill(kids, h('div.t-opts', answers.map(([text, value, off], n) =>
        h('button', { type: 'button', 'data-key': String(n + 1), disabled: !!off, onclick: run(value) }, h('span', text), kbd(String(n + 1))))));
      if (back) go.append(button('Back', 'b', '', run(null)));
    });
  }

  /**
   * A page over everything, with one button at its end. It resolves when that is pressed. `content` can be a function: it gets
   * `leave(value)`, which closes the page with another answer, the button, and the bar with the button, which stays in view.
   */
  function page(label, content) {
    return new Promise(done => {
      const leave = value => { sheet.hidden = true; sound.tick(); done(value); };
      const next = button(label, 'enter', 'main', () => leave());
      const foot = h('div.t-foot', next, back && button('From round 1', '', '', () => { store.begun(id, null); ctx.again(); }));
      back = false;
      scroll.replaceChildren(h('div.t-page', typeof content === 'function' ? content(leave, next, foot) : content));
      sheet.replaceChildren(scroll, foot);
      sheet.hidden = false;
      scroll.scrollTop = 0;
      next.focus({ preventScroll: true });
    });
  }

  /**
   * The rounds, one after the other, and then `end`. What the finished ones add up to, `sum`, is plain data and is kept: whoever
   * leaves in the middle goes on with the next round. A lab begins with { …zeros, ...t.kept } and changes that.
   */
  const half = store.state.begun[id];
  let back = half && !ctx.straight;
  let gone = false;
  async function rounds(list, sum, end) {
    for (let n = half?.done || 0; n < list.length; n++) {
      await list[n]();
      if (gone) return;
      if (n + 1 < list.length) store.begun(id, { done: n + 1, of: list.length, sum });
    }
    end();
  }

  /** Every button says which key presses it. */
  ctx.key = e => {
    const key = e.key.toLowerCase();
    const b = [...(sheet.hidden ? all : sheet).querySelectorAll('[data-key]')].find(x => x.dataset.key === key && x.offsetParent && !x.disabled && x.getAttribute('aria-disabled') !== 'true');
    b?.click();
    return !!b;
  };

  return {
    title: (small, big) => title.replaceChildren(h('small', small), h('b', big)),
    /** What stands behind the button on top. It can get another name on the way. */
    facts(list, name = opens) { notes.textContent = name; facts.replaceChildren(h('p.t-cap', name), know(list)); },
    know, kbd, button, fill, ask, choose, page, rounds, open, side, card, body, go, sheet, scroll,
    kept: half?.sum,
    stop() { gone = true; sized.disconnect(); filled.disconnect(); },
  };
}

/** A list of what happened. It shows its end, also when the card takes some of its room, unless somebody scrolled back in it. */
export function log(ctx, label) {
  const list = h('ol');
  const el = h('div.t-log', { role: 'log', tabindex: 0, 'aria-label': label, 'data-scroll': '' }, list);
  let follow = true;
  const sized = new ResizeObserver(() => { if (follow) el.scrollTop = el.scrollHeight; });
  sized.observe(el);
  for (const what of ['wheel', 'touchmove', 'keydown']) el.addEventListener(what, () => { follow = false; }, { passive: true });
  return {
    el,
    clear: (...lines) => list.replaceChildren(...lines),
    add(line) {
      list.append(line);
      follow = true;
      el.scrollTo({ top: el.scrollHeight, behavior: ctx.env.reduced ? 'auto' : 'smooth' });
    },
    stop: () => sized.disconnect(),
  };
}
