// Every kind of card in the feed. A card is an object the feed can drive:
// { card, el, clip?, enter(), leave(), setLand(bool), key(event) }
import { h, add, svg, away, mmss, plural, copyText, clamp } from '../util.js';
import { icon } from '../icons.js';
import { sticker, waferMark } from '../art.js';
import { Clip } from './video.js';
import { embedBox } from './embed.js';
import { LABS, lies } from '../labs/index.js';

const btn = (spec, name, label, onclick, extra = {}) =>
  h(`button.${spec}`, { type: 'button', 'aria-label': label, onclick, ...extra }, svg(icon[name]));

const shellCard = (card, kind) => h(`section.card.card-${kind}`, {
  id: 'c-' + card.id,
  'data-id': card.id,
  'data-color': card.topic?.color || '',
  'aria-roledescription': 'card',
});

const PLAIN = { enter() {}, leave() {}, setLand() {}, key() { return false; } };

export function makeCard(card, app) {
  const make = { cover, clip, fun: clip, quiz, lab, embed, full, mission, end }[card.type] || clip;
  const view = make(card, app);
  for (const name of Object.keys(PLAIN)) view[name] ??= PLAIN[name];
  return Object.assign(view, { card, done: false });
}

/* ---------- the start of a topic ---------- */

function cover(card, app) {
  const { topic } = card;
  const { content, store } = app;
  const count = kind => topic.cards.filter(c => c.type === kind).length;
  const labs = count('lab');
  const list = [count('clip') && plural(count('clip'), 'clip'), count('quiz') && plural(count('quiz'), 'question'), labs && (labs > 1 ? `${labs} labs you play` : 'a lab you play')].filter(Boolean);
  const facts = list.length ? (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}.` : `${list[0]}.`).replace(/^a/, 'A') : '';
  const first = !store.state.started;
  const el = shellCard(card, 'cover');
  add(el,
    h('div.cover-n', { 'aria-hidden': 'true' }, topic.n),
    h('div.cover-sticker', { html: sticker(topic.sticker, { size: 150 }) }),
    h('div.cover-text',
      h('p.cover-course', topic.course.title),
      h('h2', topic.title),
      h('p.cover-can', 'At the end, ', topic.can.replace(/^You /, 'you ')),
      h('p.cover-facts', `About ${plural(content.minutes(topic), 'minute')}. ${facts}`)),
    h('button.cover-go', { type: 'button', onclick: () => app.feed.go(1) },
      h('span.finger', { 'aria-hidden': 'true' }, svg(icon.up)),
      first ? 'Swipe up to start' : 'Swipe up'));
  return { el, enter: () => store.state.started || el.classList.add('hello') };
}

/* ---------- clips: the course's own, and the fun ones ---------- */

export function rail(card, app) {
  const { store, sound } = app;
  const { state } = store;
  const flag = (list, name, on, off) => {
    const b = btn('rail-b', name, state[list][card.id] ? on : off, () => {
      const now = store.toggle(list, card.id);
      b.classList.toggle('on', now);
      b.setAttribute('aria-pressed', now);
      b.setAttribute('aria-label', now ? on : off);
      now ? sound.like() : sound.tap();
      if (list === 'saved') app.toast(now ? 'Saved. Find it under You.' : 'Removed from saved');
    }, { 'aria-pressed': String(!!state[list][card.id]), 'data-list': list });
    b.classList.toggle('on', !!state[list][card.id]);
    return b;
  };
  return h('div.rail',
    flag('liked', 'heart', 'Unlike', 'Like'),
    flag('saved', 'save', 'Remove from saved', 'Save for later'),
    card.more || card.take ? btn('rail-b', 'text', 'Read this', () => app.sheetFor(card)) : null,
    btn('rail-b', 'share', 'Copy a link to this', () => share(card, app)));
}

export async function share(card, app) {
  const base = app.content.config.share;
  if (!base) { app.toast('Links work once this is on your site'); return; }
  const url = `${base}#${card.of || card.id}`;
  if (app.env.touch && navigator.share) {
    try { await navigator.share({ title: card.title || card.topic.title, url }); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  app.toast((await copyText(url)) ? 'Link copied' : url);
}

function clip(card, app) {
  const { store, sound, content } = app;
  const el = shellCard(card, card.type === 'fun' ? 'fun' : 'clip');
  const bar = h('i');
  const state = h('div.clip-state', { 'aria-hidden': 'true' });
  const scrub = h('div.scrub', { role: 'slider', tabindex: 0, 'aria-label': 'Position in the clip', 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': 0 }, bar);
  const player = new Clip({
    card, content, env: app.env,
    room: () => [app.belowTop(), foot.offsetTop - 10],
    onProgress: p => {
      bar.style.transform = `scaleX(${p})`;
      scrub.setAttribute('aria-valuenow', Math.round(p * 100));
      app.feed.segment(p);
      if (p > .82) app.feed.complete(view);
    },
    onEnd: first => {
      app.feed.complete(view);
      if (store.pref('auto')) app.feed.go(1);
      else if (first) app.feed.nudge();
    },
    onState: () => {
      el.classList.toggle('is-paused', player.paused);
      state.replaceChildren(svg(player.paused ? icon.play : icon.pause));
      if (!card.secs && player.duration) when.textContent = mmss(player.duration);
    },
  });
  const when = h('span.when', card.secs ? mmss(card.secs) : '');

  const tap = h('button.tap', { type: 'button', 'aria-label': 'Play or pause' });
  let last = 0;
  let one = 0;
  tap.addEventListener('click', e => {
    const now = performance.now();
    if (e.detail && now - last < 300) { // double tap: like it
      clearTimeout(one);
      last = 0;
      if (!store.state.liked[card.id]) el.querySelector('[data-list=liked]')?.click();
      else sound.like();
      heart(el, e, app);
      return;
    }
    last = now;
    one = setTimeout(() => { player.toggle(); }, e.detail ? 230 : 0);
  });

  const who = card.mine ? (card.by || 'Added by you') : card.type === 'fun' ? 'Break' : content.creator.name;
  const seekTo = e => {
    const r = scrub.getBoundingClientRect();
    const [x0] = app.view.toLocal(r.left, r.top);
    const [x] = app.view.toLocal(e.clientX, e.clientY);
    const wide = scrub.offsetWidth || 1;
    player.seek(clamp((x - x0) / wide));
  };
  scrub.addEventListener('pointerdown', e => {
    e.stopPropagation();
    scrub.setPointerCapture(e.pointerId);
    seekTo(e);
    const move = ev => seekTo(ev);
    scrub.addEventListener('pointermove', move);
    scrub.addEventListener('pointerup', () => scrub.removeEventListener('pointermove', move), { once: true });
  });
  scrub.addEventListener('keydown', e => {
    const d = { ArrowLeft: -.05, ArrowRight: .05 }[e.key];
    if (!d) return;
    e.preventDefault();
    e.stopPropagation();
    player.seek(player.time / (player.duration || 1) + d);
  });

  const foot = h('div.clip-foot',
    h('div.clip-who',
      h('button.avatar', { type: 'button', 'aria-label': `About ${content.creator.name}`, onclick: () => app.openCreator() }, svg(waferMark(34))),
      h('b', who),
      card.type === 'fun' ? h('span.chip', 'Just for fun') : when),
    h('h3', card.title),
    card.hook ? h('p', card.hook) : null);
  if (card.frame) {
    el.classList.add('framed');
    el.classList.toggle('titled', !!card.frame.titled);
    el.style.setProperty('--back', card.frame.back);
    player.watch.observe(foot);
  }
  add(el, player.box, tap, state, foot,
    rail(card, app),
    scrub);

  const view = {
    el,
    clip: player,
    enter() { player.enter(); },
    leave() { player.leave(); },
    setLand(on) { player.setLand(on); },
    key(e) {
      if (e.key === ' ') { player.toggle(); return true; }
      if (e.key === 'l') { el.querySelector('[data-list=liked]')?.click(); return true; }
      return false;
    },
  };
  return view;
}

function heart(el, e, app) {
  const [x, y] = app.view.toLocal(e.clientX, e.clientY);
  const pop = h('div.heart-pop', { style: { left: x + 'px', top: y + 'px' } }, svg(icon.heart));
  el.append(pop);
  pop.addEventListener('animationend', () => pop.remove());
}

/* ---------- questions ---------- */

function quiz(card, app) {
  const { store, sound } = app;
  const id = card.of || card.id;
  const el = shellCard(card, 'quiz');
  const why = h('div.quiz-why', { 'aria-live': 'polite' });
  const list = h('div.quiz-options');
  let answered = false;

  const choose = (i, b) => {
    if (answered) return;
    answered = true;
    const right = i === card.right;
    store.answer(id, right);
    el.classList.add('answered', right ? 'was-right' : 'was-wrong');
    list.querySelectorAll('button').forEach((o, n) => {
      o.classList.toggle('right', n === card.right);
      o.classList.toggle('wrong', n === i && !right);
      o.setAttribute('aria-disabled', 'true');
    });
    right ? sound.right() : sound.wrong();
    why.replaceChildren(
      h('b', right ? 'Yes.' : 'Not this time.'), ' ', card.why,
      right ? '' : h('span.quiz-later', ' This one comes back later.'));
    if (right) app.view.pulse?.();
    app.feed.complete(view);
    if (!right && !card.retry) app.feed.askAgain(card);
    app.feed.nudge();
  };

  card.options.forEach((text, i) => {
    const b = h('button.option', { type: 'button', onclick: () => choose(i, b) }, h('span.key', { 'aria-hidden': 'true' }, 'ABCD'[i]), h('span', text));
    list.append(b);
  });
  add(el,
    h('div.quiz-body',
      h('p.kicker', card.back ? `From “${card.back}”` : card.retry ? 'Once more' : 'Quick question'),
      h('h3', card.q), list, why));
  const view = {
    el,
    key(e) {
      const i = 'abcd'.indexOf(e.key.toLowerCase());
      const n = i >= 0 ? i : Number(e.key) - 1;
      const b = list.children[n];
      if (!b || e.key === ' ') return false;
      b.click();
      return true;
    },
  };
  return view;
}

/* ---------- labs ---------- */

function lab(card, app) {
  const meta = LABS[card.lab];
  const el = shellCard(card, 'lab');
  el.dataset.lab = card.lab;
  const best = h('p.lab-best');
  const show = () => {
    const r = app.store.state.labs[card.lab];
    best.replaceChildren(...(r ? [stars(r.best), h('span', r.note || 'Played')] : []));
  };
  show();
  add(el,
    h('div.lab-art', { html: meta.art, 'aria-hidden': 'true' }),
    h('div.lab-text',
      h('p.kicker', meta.wide ? 'Lab, played sideways' : 'Lab'),
      h('h3', meta.title),
      h('p', meta.line),
      best,
      h('button.big', { type: 'button', onclick: () => app.playLab(card.lab, { from: view }) }, svg(icon.play), 'Play')));
  let timer = 0;
  const view = {
    el,
    enter() {
      show();
      // Sliding into a lab that is played sideways turns the phone, once you have really stopped here.
      const lie = () => { app.feed.busy ? timer = setTimeout(lie, 150) : app.turn('land', { auto: true }); };
      if (app.view.canTurn() && lies(meta, app.view)) timer = setTimeout(lie, 620);
    },
    leave() { clearTimeout(timer); },
    key(e) {
      if (e.key !== 'Enter') return false;
      app.playLab(card.lab, { from: view });
      return true;
    },
    finished() { show(); app.feed.complete(view); app.feed.nudge(); },
  };
  return view;
}

export const stars = n => h('span.stars', { role: 'img', 'aria-label': `${n} of 3 stars` },
  [1, 2, 3].map(i => svg(`<svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="M10 1.7l2.5 5.3 5.8.7-4.3 4 1.2 5.8L10 14.6l-5.2 2.9L6 11.7l-4.3-4 5.8-.7z" fill="${i <= n ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>`)));

/* ---------- recommended videos from other people ---------- */

function embed(card, app) {
  const el = shellCard(card, 'embed');
  const box = embedBox(card, app, () => app.feed.complete(view));
  add(el,
    h('div.embed-body',
      box.el,
      h('div.embed-text',
        h('p.kicker', card.mine ? 'Added by you' : `Recommended, by ${card.by}`),
        h('h3', card.title),
        card.hook ? h('p', card.hook) : null,
        h('p.embed-links',
          away(box.url, {}, `Open on ${box.site}`), ' ', svg(icon.out)))));
  const view = {
    el,
    leave() { box.stop(); },
    enter() { setTimeout(() => app.feed.current === view && app.feed.complete(view), 6000); },
  };
  return view;
}

/* ---------- the full lesson, widescreen ---------- */

function full(card, app) {
  const { content } = app;
  const el = shellCard(card, 'full');
  const steps = card.steps.map((s, i) => h('li',
    h('button', { type: 'button', onclick: () => jump(i) },
      h('time', mmss(s.t)), h('span', h('b', s.title), h('small', s.text)))));
  const bar = h('i');
  const player = new Clip({
    card: { ...card, take: '', more: [] }, content, env: app.env,
    onProgress: p => {
      bar.style.transform = `scaleX(${p})`;
      app.feed.segment(p);
      const t = p * player.duration;
      let now = 0;
      card.steps.forEach((s, i) => { if (s.t <= t + .2) now = i; });
      steps.forEach((li, i) => li.classList.toggle('now', i === now && !player.reader));
      if (p > .9) app.feed.complete(view);
    },
    onEnd: () => { app.feed.complete(view); app.feed.nudge(); },
    onState: () => { el.classList.toggle('is-paused', player.paused); el.classList.toggle('no-video', player.failed); },
  });
  const jump = i => {
    if (player.failed) { steps[i].classList.toggle('open'); return; }
    if (player.paused) player.toggle();
    player.seek(card.steps[i].t / (player.duration || card.secs));
  };
  // A full lesson waits for a tap: it is minutes long, so it should be a choice.
  const play = h('button.full-play', { type: 'button', onclick: () => { el.classList.add('started'); player.paused = false; player.start(); } },
    svg(icon.play), h('span', `Watch the full lesson, ${mmss(card.secs)}`));
  add(el,
    h('div.full-screen', player.box,
      h('button.tap', { type: 'button', 'aria-label': 'Play or pause', onclick: () => (el.classList.contains('started') ? player.toggle() : play.click()) }),
      play, h('div.scrub.thin', bar)),
    h('div.full-body',
      h('p.kicker', 'The full lesson'),
      h('h3', card.title),
      h('p.full-none', 'The video cannot load here. These are its steps.'),
      h('ol.steps', { 'data-scroll': '' }, steps),
      h('button.ghost.turn-me', { type: 'button', onclick: () => app.turn() }, svg(icon.turn), 'Turn the phone')));
  const view = {
    el,
    clip: player,
    enter() {
      player.live = true;
      if (player.failed) { el.classList.add('no-video'); setTimeout(() => app.feed.current === view && app.feed.complete(view), 8000); return; }
      if (el.classList.contains('started')) { player.paused = true; el.classList.add('is-paused'); }
    },
    leave() { player.leave(); },
    setLand(on) { player.setLand(on); },
    key(e) { if (e.key === ' ') { el.classList.contains('started') ? player.toggle() : play.click(); return true; } return false; },
  };
  return view;
}

/* ---------- your turn, for real ---------- */

function mission(card, app) {
  const { store } = app;
  const el = shellCard(card, 'mission');
  const done = () => !!store.state.missions[card.id];
  const b = h('button.big', { type: 'button' });
  const show = () => {
    b.replaceChildren(done() ? svg(icon.check) : '', done() ? 'Done' : 'I did it');
    b.classList.toggle('is-done', done());
    b.setAttribute('aria-pressed', done());
  };
  b.addEventListener('click', () => {
    const now = store.toggle('missions', card.id);
    show();
    if (now) { app.sound.right(); app.view.pulse?.(); app.feed.nudge(); }
  });
  show();
  add(el, h('div.mission-body',
    h('p.kicker', 'Off the phone, on your Mac'),
    h('h3', card.title),
    h('p.mission-text', card.text),
    card.links?.length ? h('ul.mission-links', card.links.map(l => h('li', away(l.url, {}, l.label, svg(icon.out))))) : null,
    b));
  return { el, enter: () => app.feed.complete(app.feed.current) };
}

/* ---------- the end of a topic ---------- */

const ENOUGH = .7; // the sticker is for people who did the topic, not for people who flicked through it

function end(card, app) {
  const { topic } = card;
  const { store, content, sound } = app;
  const el = shellCard(card, 'end');
  const paint = () => {
    const { state } = store;
    const takes = [...new Set(topic.cards.filter(c => c.type === 'clip' && c.take).map(c => c.take))].slice(0, 3);
    const qs = topic.cards.filter(c => c.type === 'quiz');
    const right = qs.filter(q => state.quiz[q.id]?.right).length;
    const p = content.progress(topic, state);
    const got = p.part >= ENOUGH || !!state.stickers[topic.id];
    const next = content.nextTopic(topic.id);
    const missed = topic.cards.find(c => !state.seen[c.id] && (state.prefs.fun || c.type !== 'fun'));
    const onward = next
      ? h('button', { type: 'button', class: got ? 'big' : 'ghost', onclick: () => app.openTopic(next.id) }, `Next: ${next.title}`)
      : h('button', { type: 'button', class: got ? 'big' : 'ghost', onclick: () => app.show('you') }, 'See everything you did');
    el.classList.toggle('not-yet', !got);
    el.replaceChildren(h('div.end-body', { 'data-scroll': '' },
      h('div.end-sticker', { html: sticker(topic.sticker, { size: 132 }) }),
      h('h3', got ? 'Topic done' : 'The end, almost'),
      h('p.end-line', got
        ? app.view.canFlip?.() ? 'The sticker is on the back of your phone.' : 'The sticker is yours.'
        : `You skipped ${plural(p.total - p.done, 'card')}. Do a few more and the sticker is yours.`),
      h('ul.end-takes', takes.map(t => h('li', t))),
      h('p.end-score', `Questions right: ${right} of ${qs.length}`),
      h('div.end-go',
        got ? null : h('button.big', { type: 'button', onclick: () => app.openCard(missed.id) }, 'Back to what I skipped'),
        onward,
        got ? h('button.ghost', { type: 'button', onclick: () => app.show('home') }, 'Stop here for today') : null)));
    return got;
  };
  paint();
  return {
    el,
    enter() {
      if (!paint()) return;
      const before = app.stickers();
      if (store.finishTopic(topic.id, topic.course.classicDone)) { sound.win(); app.view.celebrate(before, app.stickers()); el.classList.add('first'); }
    },
  };
}
