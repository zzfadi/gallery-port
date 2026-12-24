// The phone's own software: status bar, tabs, home screen, sheets, toasts, and the place where labs run.
import { h, svg, away, emitter, wait } from '../util.js';
import { icon } from '../icons.js';
import { Feed, placeOf } from './feed.js';
import { createTrail } from './trail.js';
import { createZoom } from './zoom.js';
import { stars, cloned } from './cards.js';
import { PAGES } from './pages.js';
import { fetchIcons } from './home.js';
import { awards } from './awards.js';
import { LABS, lies } from '../labs/index.js';

const TABS = [['home', 'Home', 'home'], ['feed', 'Feed', 'feed'], ['topics', 'Lessons', 'topics'], ['labs', 'Labs', 'labs'], ['you', 'You', 'you']];
const LIGHT = new Set(['yellow', 'paper', 'coral', 'mint']); // topic colours that carry dark text

export function createApp({ root, content, store, sound, env, view }) {
  const bus = emitter();
  const app = { root, content, store, sound, env, view, on: bus.on, emit: bus.emit };

  /* ---------- frame ---------- */
  const clock = h('span.clock');
  const tick = () => { clock.textContent = new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }).replace(/\s?[AP]M/i, ''); };
  tick();
  setInterval(tick, 15e3);
  const status = h('div.status', { 'aria-hidden': 'true' }, clock, h('span.cam'),
    h('span.bars', svg('<svg viewBox="0 0 46 14" width="46" height="14"><path d="M1 13V9M5 13V7M9 13V4.5M13 13V1.5" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><rect x="21.5" y="1.5" width="20" height="11" rx="3.4" fill="none" stroke="currentColor" stroke-width="1.3" opacity=".55"/><rect x="23.5" y="3.5" width="14" height="7" rx="1.7" fill="currentColor"/><path d="M43.6 5.2v3.6" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" opacity=".55"/></svg>')));

  const panes = h('div.panes');
  const feedPane = h('div.pane.pane-feed', { 'data-pane': 'feed' });
  panes.append(feedPane);
  const titleB = h('button.feed-title', { type: 'button', onclick: () => app.show('topics') });
  const soundB = h('button.round.sound', { type: 'button', onclick: () => app.setSound(!store.pref('sound')) });
  const chrome = h('div.feed-chrome', titleB, soundB);
  const up = h('button.round.up', { type: 'button', onclick: () => app.back() }, svg(icon.back));
  const hint = h('button.tap-sound', { type: 'button', onclick: () => app.setSound(true) }, svg(icon.soundOff), h('span.long', 'Tap for sound'), h('span.brief', 'Sound'));

  const tabs = h('nav.tabs', { 'aria-label': 'Phone' }, TABS.map(([id, label, ic]) =>
    h('button', { type: 'button', 'data-tab': id, onclick: () => app.show(id) }, svg(icon[ic]), h('span', label))));
  const homebar = h('button.homebar', { type: 'button', 'aria-label': 'Home screen', onclick: () => app.show('home') }, h('i'));
  const labHost = h('div.lab-host', { hidden: true });
  const sheet = h('div.sheet', { hidden: true });
  const toast = h('div.toast', { role: 'status' });
  root.append(up, panes, tabs, labHost, sheet, toast, status, homebar);

  app.feed = new Feed(app, feedPane);
  feedPane.append(chrome, hint);
  app.belowTop = () => chrome.offsetTop + 46;

  /* ---------- moving around ---------- */
  // Where you are is a path, such as room, home, feed. Every step on it is one press of the browser's Back button.
  // It starts on the phone's home page. On a real phone the room comes before that, where you see the phone from
  // far. A computer is always there.
  const MAIN = TABS.map(([id]) => id);
  const base = () => (env.phone ? ['room', 'home'] : ['home']);
  const main = id => (id === 'home' ? base() : [...base(), id]);
  const fitting = way => (env.phone && way.at(-1) === 'room' ? ['room'] : [...base(), ...way.filter(s => s !== 'room' && s !== 'home')]);
  const screens = way => way.filter(s => s !== 'sheet' && !s.startsWith('lab:')); // those two lie over a screen
  let path = main('feed');
  let inner = path; // the way to the screen you left when you stepped out into the room
  let now = '';     // the screen that shows: home, feed, topics, … app
  let page = null;
  const scrolls = {};
  const trail = createTrail({ go, name });
  const zoom = createZoom({ feed: feedPane, panes, env });

  app.page = () => now;
  /** Has a real phone been left, so that you see it from far? */
  Object.defineProperty(app, 'out', { get: () => path.at(-1) === 'room' });
  const here = () => screens(app.out ? inner : path);

  /** What you see has changed already. Everything else hears of it here. */
  function walked(next) {
    const was = app.out;
    if (!was && next.at(-1) === 'room') inner = screens(path);
    path = next;
    trail.set(path);
    paintWay();
    if (app.out !== was) bus.emit('room', app.out);
  }

  function put(id, arg, back) {
    if (page) { scrolls[now] = page.scrollTop; page.dispose?.(); page.remove(); page = null; }
    now = id;
    root.dataset.page = id;
    app.feed.sleep(id !== 'feed');
    feedPane.inert = id !== 'feed';
    if (id !== 'feed') {
      getUp();
      page = PAGES[id](app, arg);
      page.classList.add('pane', `pane-${id}`);
      if (back) page.classList.add('still'); // Safari has moved the page itself already when you swipe back
      page.dataset.scroll = '';
      panes.append(page);
      page.scrollTop = back || MAIN.includes(id) ? scrolls[id] || 0 : 0;
    }
    tone();
    route();
    bus.emit('page', id);
  }

  /** Open a screen. A tab always starts its own way, everything else is one step further from where you are. */
  app.show = (id, arg) => {
    app.lab?.close({ quiet: true });
    closeSheet();
    if (id === now && !arg && !app.out) {
      if (id === 'feed') app.feed.go(1);
      else page.scrollTo({ top: 0, behavior: env.reduced ? 'auto' : 'smooth' });
      return;
    }
    const way = here();
    const step = id === 'app' ? `app:${arg.id}` : id;
    const at = way.indexOf(step);
    const closes = now === 'feed' && id === 'home' && !arg && !laid();
    put(id, arg);
    if (closes) zoom.into(iconOf(app.feed.topic), page);
    if (MAIN.includes(id)) walked(main(id));
    else walked(at < 0 ? [...way, step] : way.slice(0, at + 1));
  };
  /** The icon on the home page behind which a lesson lies. */
  const iconOf = topic => [topic.id, topic.course.id].map(id => page.querySelector(`[data-opens="${id}"] .icon-i`)).find(Boolean);

  /** Go to any place on a path. Back and Forward do this. `closes`: not the browser, which moves the page in its own way. Returns where it ended. */
  function go(next, closes) {
    const lab = next.find(s => s.startsWith('lab:'))?.slice(4);
    let way = fitting(screens(next));
    let [id, key] = way.at(-1).replace('+', '').split(':');
    const arg = id === 'app' ? store.state.apps.find(a => a.id === key) : undefined;
    closeSheet();
    if (id === 'room') { app.lab?.close(); walked(way); return path; }
    if (id === 'app' ? !arg : id !== 'feed' && !PAGES[id]) { id = 'home'; way = base(); } // an app that was deleted meanwhile
    const moves = id !== now || (arg && page.arg !== arg);
    if (app.lab && app.lab.id !== lab) app.lab.close({ quiet: moves });
    closes &&= now === 'feed' && id === 'home' && !laid();
    if (moves) put(id, arg, true);
    if (closes) zoom.into(iconOf(app.feed.topic), page);
    walked(app.lab ? [...way, `lab:${lab}`] : way);
    if (lab && !app.lab) app.playLab(lab, { from: id === 'feed' && app.feed.current?.card.lab === lab ? app.feed.current : null });
    return path;
  }
  app.back = () => { if (path.length > 1) go(path.slice(0, -1), true); };
  app.stepOut = () => { if (env.phone && !app.out) go(['room']); };
  /** Into the phone again: to the screen it shows, or to the one you name. */
  app.stepIn = to => { if (app.out) go(to ? main(to) : inner); };

  /** The arrow at the top goes one step back, like the browser's button. An app from the lab has an arrow of its own. */
  function paintWay() {
    const way = here();
    const to = now === 'app' ? '' : way.at(-2);
    up.hidden = !to;
    up.setAttribute('aria-label', { room: 'Step back and see the phone from far', home: 'Back to the home page' }[to] || 'Back');
    root.toggleAttribute('data-up', !!to);
    page?.toggleAttribute('data-up', !!to);
    const lit = way.map(s => s.replace('+', '')).filter(s => MAIN.includes(s)).at(-1);
    tabs.querySelectorAll('button').forEach(b => {
      const on = b.dataset.tab === lit;
      b.classList.toggle('on', on);
      on && now === lit ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current');
    });
  }

  app.repaint = () => {
    if (now === 'feed' || !page) return;
    const { scrollTop } = page;
    const fresh = PAGES[now](app, page.arg);
    fresh.classList.add('pane', `pane-${now}`, 'still');
    fresh.dataset.scroll = '';
    page.dispose?.();
    page.replaceWith(fresh);
    page = fresh;
    page.scrollTop = scrollTop;
    paintWay();
  };

  /** Opened from a list, the feed is one step further than usual: Back leads to that list again. */
  app.openTopic = (id, cardId) => {
    app.lab?.close({ quiet: now !== 'feed' });
    closeSheet();
    const way = here();
    if (now !== 'feed') { put('feed'); way.push(way.at(-1) === 'home' ? 'feed' : 'feed+'); }
    walked(way);
    app.feed.open(id, cardId);
  };
  /** From the home page into what an icon stands for: a course, where somebody left off, or one lesson. It opens out of `from`. */
  app.openApp = (opens, from) => {
    const at = content.behind(opens, store.state);
    if (!at) return;
    const { topic, current } = app.feed;
    const there = topic === at.topic && placeOf(current.card) === (at.card || `cover-${topic.id}`);
    const open = zoom.from(from || iconOf(at.topic), page);
    if (there) app.show('feed'); else app.openTopic(at.topic.id, at.card);
    open?.();
  };
  app.openCard = id => {
    const mine = store.state.mine.find(m => m.id === id);
    const topic = mine ? content.topic(mine.topic) : content.byCard.get(id)?.topic || content.topics.find(t => id === `cover-${t.id}` || id === `end-${t.id}`);
    if (!topic) return false;
    app.openTopic(topic.id, id);
    return true;
  };
  app.openCreator = () => app.show('creator');

  /** The colour of the status bar follows what is under it. */
  function tone() {
    const v = app.feed.current;
    let ink = 'light';
    if (now === 'feed' && v && ['cover', 'read', 'quiz', 'mission', 'end', 'lab'].includes(v.card.type)) ink = LIGHT.has(v.card.topic.color) ? 'dark' : 'light';
    root.dataset.ink = ink;
  }

  app.onCard = v => {
    const { topic } = v.card;
    titleB.replaceChildren(topic.n ? h('b', topic.n) : '', h('span', topic.title));
    titleB.setAttribute('aria-label', `${topic.n ? `Lesson ${topic.n}, ` : ''}${topic.title}. Open all lessons`);
    root.dataset.kind = v.card.type;
    root.dataset.color = topic.color;
    tone();
    paintSound();
    paintFrame();
    app.relight();
    route();
  };
  app.relight = () => {
    const v = app.feed.current;
    if (v) view.tint(getComputedStyle(v.el).getPropertyValue('--glow').trim() || '#f7ac08');
    app.light();
  };
  app.light = () => { const t = content.total(store.state); view.light?.(t.done, t.total); bus.emit('light', t); };

  /** What the address says after the #: the card or the screen. */
  function name() {
    const v = app.feed.current;
    const id = now === 'feed' ? v && placeOf(v.card) : now === 'app' ? 'home' : now;
    return id && /^[\w-]+$/.test(id) ? id : '';
  }
  let routeTimer = 0;
  function route() {
    clearTimeout(routeTimer);
    routeTimer = setTimeout(trail.rename, 350);
  }

  /** A clip that shows its own title: the feed keeps its buttons small. */
  function paintFrame() {
    const v = app.feed.current;
    root.toggleAttribute('data-framed', !!v?.card.frame && !v.clip.failed);
  }

  /* ---------- sound ---------- */
  function paintSound() {
    const on = !!store.pref('sound');
    soundB.replaceChildren(svg(on ? icon.soundOn : icon.soundOff));
    soundB.setAttribute('aria-label', on ? 'Turn sound off' : 'Turn sound on');
    soundB.setAttribute('aria-pressed', on);
    const v = app.feed.current;
    const talks = v && ['clip', 'fun', 'full'].includes(v.card.type) && !v.clip?.failed;
    root.classList.toggle('want-sound', !on && !!talks && now === 'feed');
  }
  app.setSound = on => {
    store.pref('sound', on);
    app.feed.pool.unlock(on);
    if (on) { sound.ready(); sound.tap(); }
    paintSound();
    bus.emit('sound', on);
  };
  env.sound = () => !!store.pref('sound');
  /** The clip on screen, if its pixels may be read. The room takes its light from it. */
  app.liveVideo = () => {
    const v = app.feed.current?.clip?.video;
    return now === 'feed' && !app.lab && v?.dataset.live && v.readyState > 1 && (v.crossOrigin || new URL(v.src, location.href).origin === location.origin) ? v : null;
  };
  env.onWords = () => { paintSound(); paintFrame(); }; // a clip went from its picture to its words, or back

  /* ---------- turning ---------- */
  let lyingFor = ''; // the card the phone lies down for. On another card it gets up again
  app.turn = (to, { auto } = {}) => {
    const next = to || (view.facing === 'land' ? 'port' : 'land');
    if (next !== view.facing) {
      const card = now === 'feed' && app.feed.current?.card;
      lyingFor = next === 'land' && card && (auto || (!to && card.type === 'full')) ? card.id : '';
      sound.turn();
    }
    return view.turn(next);
  };
  /** Has the phone been laid on its side? Holding a real one that way does not count. */
  const laid = () => view.facing === 'land' && (view.sideways || !view.real);
  const getUp = () => (laid() ? app.turn('port') : null);
  /** The feed calls this when it stands still on a card. */
  app.rest = v => { if (lyingFor && lyingFor !== v.card.id && !app.lab) getUp(); };
  const layout = () => {
    if ((path[0] === 'room') !== env.phone) walked(fitting(app.out ? inner : path)); // the window became as narrow as a phone, or wide again
    const land = view.orient === 'land';
    root.classList.toggle('land', land);
    root.classList.toggle('port', !land);
    root.classList.toggle('short', view.H < (land ? 350 : 690));
    app.feed.setLand(land, !!lyingFor);
    app.lab?.resize?.();
    bus.emit('layout', land);
  };
  view.on('layout', layout);

  /* ---------- sheets and toasts ---------- */
  let toastTimer = 0;
  app.toast = text => {
    toast.textContent = text;
    toast.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('on'), 2400);
  };

  let cameFrom = null;
  function closeSheet() {
    if (sheet.hidden) return;
    if (path.includes('sheet')) walked(path.filter(s => s !== 'sheet'));
    sheet.classList.remove('on');
    app.feed.hold(false);
    const hide = () => { sheet.hidden = true; sheet.replaceChildren(); };
    env.reduced ? hide() : setTimeout(() => sheet.classList.contains('on') || hide(), 260);
    cameFrom?.focus?.({ preventScroll: true });
    cameFrom = null;
  }
  app.closeSheet = closeSheet;
  app.sheet = (title, ...body) => {
    cameFrom = document.activeElement;
    app.feed.hold(true);
    walked([...path.filter(s => s !== 'sheet'), 'sheet']);
    const x = h('button.round', { type: 'button', 'aria-label': 'Close', onclick: closeSheet }, svg(icon.close));
    sheet.replaceChildren(
      h('div.sheet-shade', { onclick: closeSheet }),
      h('div.sheet-card', { role: 'dialog', 'aria-label': title }, h('div.sheet-top', h('h3', title), x), h('div.sheet-body', { 'data-scroll': '' }, body)));
    sheet.hidden = false;
    requestAnimationFrame(() => sheet.classList.add('on'));
    x.focus({ preventScroll: true });
  };
  app.sheetFor = card => {
    const { course } = card.topic;
    const own = !card.credit && card.idea && course.classic;
    app.sheet(card.title,
      card.hook && h('p.sheet-hook', card.hook),
      card.since && h('p', h('b', 'Since then: '), card.since),
      (card.more || []).map(p => h('p', p)),
      card.take && h('p.sheet-take', card.take),
      own && h('p.sheet-link', away(own + '#courses', {}, 'Open the course page', svg(icon.out))),
      h('p.sheet-facts', about(card, course)));
  };
  /** When a card was made and last checked, whose voice it has, and whose work it is. */
  function about(card, course) {
    const day = (text, form) => new Date(`${text}T12:00`).toLocaleDateString('en', form);
    const filmed = card.src && (card.filmed ?? course.filmed);
    const checked = card.checked ?? course.checked;
    const { by, licence } = card.credit || {};
    return [
      filmed && `Filmed in ${day(`${filmed}-01`, { month: 'long', year: 'numeric' })}.`,
      checked && `Checked on ${day(checked, { month: 'long', day: 'numeric', year: 'numeric' })}.`,
      card.voice === 'clone' && `${cloned(course)}.`,
      by && `${by}, ${licence}.`,
    ].filter(Boolean).join(' ');
  }

  /* ---------- labs ---------- */
  /** `from` is the card it was opened on. `straight` leads past the rounds before, if the lab has something to do without them. */
  app.playLab = async (id, { from, straight } = {}) => {
    const meta = LABS[id];
    if (app.lab || !meta) return;
    if (!['feed', 'labs', 'home'].includes(now)) app.show('labs');
    app.feed.sleep(true);
    const session = { id };
    app.lab = session;
    walked([...screens(path), `lab:${id}`]);
    root.classList.add('in-lab');
    root.dataset.lab = id;
    labHost.replaceChildren(h('div.lab-load', h('span', 'Setting up…')));
    labHost.hidden = false;
    tabs.inert = panes.inert = up.inert = true;
    status.classList.add('away');

    const way = lies(meta, view) ? 'land' : 'port';
    view.setDense(!!meta.dense);
    await app.turn(way, { auto: true });
    if (app.lab !== session) return;

    let stop = null;
    const run = async () => {
      const mod = await meta.load();
      if (app.lab !== session) return;
      const stage = h('div.lab-stage', { class: `lab-stage lab-${id}` });
      const x = h('button.round.lab-x', { type: 'button', 'aria-label': 'Leave the lab', onclick: () => session.close() }, svg(icon.close));
      labHost.replaceChildren(stage, x);
      const ctx = {
        id, root: stage, app, sound, store, env, view, straight,
        get w() { return view.W; },
        get h() { return view.H; },
        local: e => view.toLocal(e.clientX, e.clientY),
        finish: result => finish(result),
        leave: () => session.close(),
        again: () => { stop?.(); run(); },
      };
      stop = mod.default(ctx) || (() => {});
      session.key = ctx.key;
      session.resize = () => ctx.resize?.();
      stage.focus?.();
    };

    const finish = result => {
      const { stars: got = null } = result; // without stars it doesn’t count as played
      if (got !== null) store.lab(id, result);
      got === null || got >= 2 ? sound.win() : sound.right();
      if (got === 3) view.pulse?.();
      from?.finished?.();
      const panel = h('div.lab-result', { role: 'dialog', 'aria-label': 'Result' },
        h('div.lab-result-card',
          got !== null && stars(got),
          h('h3', result.title),
          (result.lines || []).map(t => h('p', t)),
          h('div.row',
            result.open ? h('button.big', { type: 'button', onclick: result.open.run }, result.open.label) : null,
            h('button', { type: 'button', class: result.open ? 'ghost' : 'big', onclick: () => session.close({ next: true }) }, from ? 'Keep scrolling' : 'Done'),
            result.open ? null : h('button.ghost', { type: 'button', onclick: () => { stop?.(); run(); } }, svg(icon.retry), 'Again'))));
      labHost.append(panel);
      requestAnimationFrame(() => panel.classList.add('on'));
      panel.querySelector('button').focus({ preventScroll: true });
    };

    session.close = async ({ next, quiet } = {}) => {
      if (app.lab !== session) return;
      stop?.();
      app.lab = null;
      walked(screens(path));
      root.classList.remove('in-lab');
      delete root.dataset.lab;
      labHost.hidden = true;
      labHost.replaceChildren();
      tabs.inert = panes.inert = up.inert = false;
      status.classList.remove('away');
      view.setDense(false);
      if (quiet) { getUp(); return; }
      if (now !== 'feed') { await getUp(); app.repaint(); return; }
      if (view.sideways) getUp(); // a real phone: the feed is upright
      app.feed.sleep(false);
      if (next) { app.feed.go(1); await wait(120); }
    };

    try { await run(); } catch (err) {
      console.error(err);
      app.toast('This lab could not start');
      session.close();
    }
  };

  /* ---------- keys ---------- */
  app.key = e => {
    if (app.out) { if (e.key === 'Escape') app.stepIn(); return e.key === 'Escape'; }
    if (app.lab) {
      if (e.key === 'Escape') { app.lab.close(); return true; }
      return !!app.lab.key?.(e);
    }
    if (!sheet.hidden) { if (e.key === 'Escape') { closeSheet(); return true; } return false; }
    if (e.key === 'Escape') { app.back(); return true; }
    if (now === 'feed') return app.feed.key(e);
    const d = { ArrowDown: 90, ArrowUp: -90, PageDown: 400, PageUp: -400 }[e.key];
    if (d && page) { page.scrollBy({ top: d, behavior: env.reduced ? 'auto' : 'smooth' }); return true; }
    return false;
  };
  /** Wheel turns that happen outside the phone still move what is on it. */
  app.wheel = e => {
    if (app.lab) return;
    if (app.out) { app.stepIn(); return; }
    if (!sheet.hidden) { sheet.querySelector('.sheet-body')?.scrollBy(0, e.deltaY); return; }
    if (now === 'feed') app.feed.wheel.feed(e);
    else page?.scrollBy(0, e.deltaY);
  };

  store.on('pref:fun', () => app.feed.refresh());
  document.addEventListener('visibilitychange', () => { if (now === 'feed' && !app.lab) app.feed.hold(document.hidden); });

  app.stickers = () => {
    const { stickers, gold } = store.state;
    return content.topics.map((t, spot) => ({ id: t.id, art: t.sticker + (gold[t.id] ? ':gold' : ''), spot })).filter(s => stickers[s.id]);
  };
  awards(app);

  const wayTo = id => (MAIN.includes(id) ? main(id) : [...main('you'), id]);
  const isScreen = id => !!PAGES[id] && id !== 'app';
  const typed = () => { try { return decodeURIComponent(location.hash.slice(1)); } catch { return ''; } };

  app.start = () => {
    app.icons = fetchIcons(content);
    layout();
    paintSound();
    app.light();
    const old = trail.begin(); // after a reload: the way to where the phone was
    const want = typed();
    put('feed');
    // The address of a card is a wish, unless it is only where this phone left off.
    const wish = want && !isScreen(want) && want !== store.state.at?.card;
    if (!(wish && app.openCard(want))) app.feed.open(...content.start(store), { quiet: true });
    let way = main('feed');
    if (isScreen(want)) { put(want); way = wayTo(want); }
    if (old && old[0] === way[0]) {
      const last = screens(old).at(-1);
      if (last.replace('+', '') === now) way = screens(old);
      else if (last === 'room') { walked(way); way = old; }
    }
    walked(way);
  };
  addEventListener('hashchange', () => {
    const want = typed();
    if (!want || want === name()) return;
    if (isScreen(want)) { closeSheet(); app.lab?.close({ quiet: true }); put(want); walked(wayTo(want)); } else if (app.openCard(want)) walked(main('feed'));
  });
  return app;
}
