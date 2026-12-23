// The phone's own software: status bar, tabs, home screen, sheets, toasts, and the place where labs run.
import { h, svg, away, emitter, wait } from '../util.js';
import { icon } from '../icons.js';
import { Feed, placeOf } from './feed.js';
import { stars, cloned } from './cards.js';
import { PAGES } from './pages.js';
import { awards } from './awards.js';
import { LABS, lies } from '../labs/index.js';

const TABS = [['feed', 'Feed', 'feed'], ['topics', 'Lessons', 'topics'], ['labs', 'Labs', 'labs'], ['you', 'You', 'you']];
const LIGHT = new Set(['yellow', 'paper', 'coral']); // topic colours that carry dark text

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
  const hint = h('button.tap-sound', { type: 'button', onclick: () => app.setSound(true) }, svg(icon.soundOff), h('span.long', 'Tap for sound'), h('span.brief', 'Sound'));

  const tabs = h('nav.tabs', { 'aria-label': 'Phone' }, TABS.map(([id, label, ic]) =>
    h('button', { type: 'button', 'data-tab': id, onclick: () => app.show(id) }, svg(icon[ic]), h('span', label))));
  const homebar = h('button.homebar', { type: 'button', 'aria-label': 'Home screen', onclick: () => app.show('home') }, h('i'));
  const labHost = h('div.lab-host', { hidden: true });
  const sheet = h('div.sheet', { hidden: true });
  const toast = h('div.toast', { role: 'status' });
  root.append(panes, tabs, labHost, sheet, toast, status, homebar);

  app.feed = new Feed(app, feedPane);
  feedPane.append(chrome, hint);
  app.belowTop = () => chrome.offsetTop + 46;

  /* ---------- moving around ---------- */
  let now = '';
  let page = null;
  const kept = {};

  app.show = (id, arg) => {
    if (app.lab) app.lab.close({ quiet: true });
    closeSheet();
    if (id === now && id !== 'app' && id !== 'creator') {
      if (id === 'feed') app.feed.go(1);
      else page?.scrollTo({ top: 0, behavior: env.reduced ? 'auto' : 'smooth' });
      return;
    }
    if (page) { kept[now] = page.scrollTop; page.dispose?.(); page.remove(); page = null; }
    const before = now;
    now = id;
    root.dataset.page = id;
    app.feed.sleep(id !== 'feed');
    feedPane.inert = id !== 'feed';
    if (id !== 'feed') {
      getUp();
      page = PAGES[id](app, arg);
      page.classList.add('pane', `pane-${id}`);
      page.dataset.scroll = '';
      panes.append(page);
      page.scrollTop = before === 'creator' || before === 'app' ? 0 : kept[id] || 0;
    }
    tabs.querySelectorAll('button').forEach(b => {
      const on = b.dataset.tab === (id === 'creator' ? 'you' : id);
      b.classList.toggle('on', on);
      on ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current');
    });
    tone();
    route();
    bus.emit('page', id);
  };
  app.page = () => now;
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
  };

  app.openTopic = (id, cardId) => {
    if (now !== 'feed') app.show('feed');
    closeSheet();
    app.feed.open(id, cardId);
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

  let routeTimer = 0;
  function route() {
    clearTimeout(routeTimer);
    routeTimer = setTimeout(() => {
      const v = app.feed.current;
      const id = now === 'feed' ? v && placeOf(v.card) : now === 'app' ? 'home' : now;
      if (!id || !/^[\w-]+$/.test(id)) return;
      try { history.replaceState(history.state, '', '#' + id); } catch { /* sandboxed */ }
    }, 350);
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
  env.onClipFail = card => { paintSound(); paintFrame(); bus.emit('clipfail', card); };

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
  /** Up again, unless somebody holds a real phone that way. */
  const getUp = () => (view.facing === 'land' && (view.sideways || !view.real) ? app.turn('port') : null);
  /** The feed calls this when it stands still on a card. */
  app.rest = v => { if (lyingFor && lyingFor !== v.card.id && !app.lab) getUp(); };
  const layout = () => {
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

  let back = null;
  function closeSheet() {
    if (sheet.hidden) return;
    sheet.classList.remove('on');
    app.feed.hold(false);
    const hide = () => { sheet.hidden = true; sheet.replaceChildren(); };
    env.reduced ? hide() : setTimeout(() => sheet.classList.contains('on') || hide(), 260);
    back?.focus?.({ preventScroll: true });
    back = null;
  }
  app.closeSheet = closeSheet;
  app.sheet = (title, ...body) => {
    back = document.activeElement;
    app.feed.hold(true);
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
  app.playLab = async (id, { from } = {}) => {
    if (app.lab) return;
    const meta = LABS[id];
    if (now !== 'feed' && now !== 'labs') app.show('labs');
    app.feed.sleep(true);
    const session = {};
    app.lab = session;
    root.classList.add('in-lab');
    root.dataset.lab = id;
    labHost.replaceChildren(h('div.lab-load', h('span', 'Setting up…')));
    labHost.hidden = false;
    tabs.inert = panes.inert = true;
    status.classList.add('away');

    await app.turn(lies(meta, view) ? 'land' : 'port', { auto: true });
    if (app.lab !== session) return;

    let stop = null;
    const run = async () => {
      const mod = await meta.load();
      if (app.lab !== session) return;
      const stage = h('div.lab-stage', { class: `lab-stage lab-${id}` });
      const x = h('button.round.lab-x', { type: 'button', 'aria-label': 'Leave the lab', onclick: () => session.close() }, svg(icon.close));
      labHost.replaceChildren(stage, x);
      const ctx = {
        root: stage, app, sound, store, env, view,
        get w() { return view.W; },
        get h() { return view.H; },
        local: e => view.toLocal(e.clientX, e.clientY),
        finish: result => finish(result),
        leave: () => session.close(),
      };
      stop = mod.default(ctx) || (() => {});
      session.key = ctx.key;
      session.resize = () => ctx.resize?.();
      stage.focus?.();
    };

    const finish = result => {
      store.lab(id, result);
      result.stars >= 2 ? sound.win() : sound.right();
      if (result.stars === 3) view.pulse?.();
      from?.finished?.();
      const panel = h('div.lab-result', { role: 'dialog', 'aria-label': 'Result' },
        h('div.lab-result-card',
          stars(result.stars),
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
      root.classList.remove('in-lab');
      delete root.dataset.lab;
      labHost.hidden = true;
      labHost.replaceChildren();
      tabs.inert = panes.inert = false;
      status.classList.remove('away');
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
    if (app.lab) {
      if (e.key === 'Escape') { app.lab.close(); return true; }
      return !!app.lab.key?.(e);
    }
    if (!sheet.hidden) { if (e.key === 'Escape') { closeSheet(); return true; } return false; }
    if (e.key === 'Escape') { now === 'feed' ? app.show('home') : app.show('feed'); return true; }
    if (now === 'feed') return app.feed.key(e);
    const d = { ArrowDown: 90, ArrowUp: -90, PageDown: 400, PageUp: -400 }[e.key];
    if (d && page) { page.scrollBy({ top: d, behavior: env.reduced ? 'auto' : 'smooth' }); return true; }
    return false;
  };
  /** Wheel turns that happen outside the phone still move what is on it. */
  app.wheel = e => {
    if (app.lab) return;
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

  app.start = () => {
    layout();
    paintSound();
    app.light();
    // The address of a card is a wish, unless it is only where this phone left off.
    const want = decodeURIComponent(location.hash.slice(1));
    if (PAGES[want] && want !== 'app') { openFeed(); app.show(want); }
    else if (!want || want === store.state.at?.card || !app.openCard(want)) openFeed();
  };
  function openFeed() {
    app.show('feed');
    app.feed.open(...content.start(store), { quiet: true });
  }
  addEventListener('hashchange', () => {
    const want = decodeURIComponent(location.hash.slice(1));
    if (PAGES[want] && want !== 'app') { if (want !== now) app.show(want); return; }
    const v = app.feed.current;
    if (want && want !== (v && placeOf(v.card))) app.openCard(want);
  });
  return app;
}
