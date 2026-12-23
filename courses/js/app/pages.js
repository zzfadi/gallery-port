// The other screens of the phone: home, lessons (called topics in the code), labs, you, the creator, settings, and apps built in the lab.
import { h, svg, away, plural, mmss, inkOn } from '../util.js';
import { icon } from '../icons.js';
import { sticker, waferMark } from '../art.js';
import { LABS, labList } from '../labs/index.js';
import { stars } from './cards.js';
import { studio } from './studio.js';
import { appFrame } from '../labs/sandbox.js';
import { FINISHES } from '../stage/finishes.js';

const ring = part => svg(`<svg class="ring" viewBox="0 0 36 36" width="36" height="36" aria-hidden="true"><circle cx="18" cy="18" r="15" fill="none" stroke="currentColor" stroke-opacity=".22" stroke-width="4"/><circle cx="18" cy="18" r="15" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-dasharray="${(94.25 * part).toFixed(1)} 200" transform="rotate(-90 18 18)" opacity="${part ? 1 : 0}"/></svg>`);
const row = (ic, title, sub, onclick) => h('button.row-b', { type: 'button', onclick }, h('span.row-ic', svg(icon[ic])), h('span.row-t', h('b', title), sub ? h('small', sub) : null), svg(icon.next));

const word = n => ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'][n] || String(n);
const badge = (topic, state) => topic.sticker + (state.gold[topic.id] ? ':gold' : '');
/** What somebody knows in one course, or in all of them. */
const known = t => `${t.got} of ${plural(t.ideas, 'idea')} answered right${t.kept ? `, ${t.kept} for good` : ''}`;

function topics(app) {
  const { content, store } = app;
  const { state } = store;
  const old = content.due(store).length > 0;
  return h('div', content.courses.map((course, i) => {
    const list = content.topics.filter(t => t.course === course);
    const all = content.total(state, list);
    const at = state.started && list.some(t => !state.stickers[t.id]) && content.resume(course, state);
    return h('section.course',
      h('header.page-top', h('h2', course.title), h('p', course.pitch), all.got ? h('p.known', `${known(all)}.`) : null),
      at ? h('button.big.wide', { type: 'button', onclick: () => app.openTopic(at.topic.id, at.card) }, svg(icon.play), `${at.card ? 'Continue' : 'Next'}: ${at.topic.title}`) : null,
      !i && old ? h('button.ghost.wide.old-ones', { type: 'button', onclick: () => app.openTopic(content.round.id) }, svg(icon.retry), 'A few old questions') : null,
      h('ol.topics', list.map(t => {
        const p = content.progress(t, state);
        return h('li', h('button.topic', { type: 'button', 'data-color': t.color, onclick: () => app.openTopic(t.id, at?.topic === t ? at.card : '') },
          h('span.topic-n', { 'aria-hidden': 'true' }, t.n),
          h('span.topic-t', h('b', t.title), h('small', t.can)),
          state.stickers[t.id]
            ? h('span.topic-s', { html: sticker(badge(t, state), { size: 54 }), title: state.gold[t.id] ? 'Every idea has stuck' : 'Finished' })
            : h('span.topic-p', { title: 'Ideas answered right, and the lab' }, ring(p.part), h('small', `${p.done}/${p.total}`))));
      })),
      course.classic ? h('p.page-note', 'Prefer a normal page? ', h('a', { href: course.classic }, 'Open the course website'), '.') : null);
  }));
}

function labs(app) {
  const { content, store } = app;
  const all = labList(content);
  return h('div',
    h('header.page-top', h('h2', 'Labs'), h('p', `${word(all.length)} small games. In each one you try the thing itself.`)),
    content.courses.map(course => [
      content.courses.length > 1 ? h('h3.labs-of', course.title) : null,
      h('div.labs', all.filter(l => l.topic.course === course).map(({ id, topic }) => {
        const meta = LABS[id];
        const r = store.state.labs[id];
        return h('button.lab-tile', { type: 'button', 'data-lab': id, 'data-color': topic.color, onclick: () => app.playLab(id) },
          h('span.lab-art', { html: meta.art, 'aria-hidden': 'true' }),
          h('span.lab-tile-t', h('b', meta.title), h('small', meta.short)),
          r ? stars(r.best) : h('small.lab-new', 'Not played yet'));
      }))]));
}

function you(app) {
  const { content, store } = app;
  const { state } = store;
  const all = content.total(state);
  const many = content.courses.length > 1;
  const finished = content.topics.every(t => state.stickers[t.id]);
  const saved = Object.keys(state.saved).map(id => content.card(id) || state.mine.find(m => m.id === id)).filter(Boolean);
  const wrong = Object.entries(state.quiz).filter(([, q]) => !q.right).map(([id]) => content.card(id)).filter(c => c && !state.ideas[c.idea]?.right);
  return h('div',
    h('header.page-top.you-top',
      h('h2', finished ? `All ${word(content.topics.length).toLowerCase()} lessons, done` : all.done ? 'Your progress' : 'Nothing here yet'),
      h('p', all.done ? `${known(all)}, ${plural(all.played, 'lab')} played. Each one lights up more of the wafer.` : 'Answer a question or play a lab, and it shows up here.'),
      h('div.meter', { role: 'img', 'aria-label': `${all.done} of ${all.total} steps` }, h('i', { style: { transform: `scaleX(${all.total ? all.done / all.total : 0})` } }))),
    content.due(store).length ? h('section', h('div.rows', row('retry', 'A few old questions', 'Answering again, days later, makes it stick', () => app.openTopic(content.round.id)))) : null,
    content.courses.map((course, i) => {
      const list = content.topics.filter(t => t.course === course);
      return h('section', h('h3', many ? course.title : 'Stickers'),
        many ? h('p.known', `${known(content.total(state, list))}.`) : null,
        h('div.stickers', list.map(t => h('button', { type: 'button', class: state.stickers[t.id] ? 'st got' : 'st', onclick: () => app.openTopic(t.id), 'aria-label': `${t.title}${state.gold[t.id] ? ', every idea has stuck' : state.stickers[t.id] ? ', finished' : ''}`, html: sticker(badge(t, state), { size: 84 }) }))),
        !i && Object.keys(state.stickers).length && app.view.canFlip?.() ? h('button.ghost', { type: 'button', onclick: () => app.view.flip() }, 'See them on the back of the phone') : null);
    }),
    state.apps.length ? h('section', h('h3', 'Apps you built'), h('div.icons', state.apps.map(a => appIcon(a, app)))) : null,
    wrong.length ? h('section', h('h3', 'Questions to try again'), h('div.rows', wrong.slice(0, 6).map(c => row('retry', c.q, content.byCard.get(c.id).topic.title, () => app.openCard(c.id))))) : null,
    saved.length ? h('section', h('h3', 'Saved'), h('div.rows', saved.map(c => row('save', c.title || c.q, c.secs && c.type !== 'read' ? mmss(c.secs) : c.hook || '', () => app.openCard(c.id))))) : null,
    h('section', h('div.rows',
      row('studio', 'Studio', 'Add a video to the feed', () => app.show('studio')),
      row('gear', 'Settings', 'Fun clips, sound, the phone itself', () => app.show('prefs')),
      row('you', `About ${content.creator.name}`, content.creator.line, () => app.show('creator')))));
}

function creator(app) {
  const { content, store } = app;
  const { creator: c } = content;
  const clips = content.topics.flatMap(t => t.cards.filter(k => k.type === 'clip' || (k.type === 'fun' && k.id.startsWith('m'))).map(k => ({ ...k, topic: t })));
  return h('div',
    h('header.creator-top', h('div.creator-face', svg(waferMark(92))), h('h2', c.name), h('p.creator-line', c.line), h('p.creator-bio', c.bio),
      h('p.creator-links', c.links.map(l => away(l.url, { rel: 'noopener me' }, l.label)))),
    h('h3.creator-h', plural(clips.length, 'clip')),
    h('div.clips', clips.map(k => {
      const poster = content.poster(k);
      const img = poster && h('img', { src: poster, alt: '', loading: 'lazy' });
      if (img) img.addEventListener('error', () => img.remove());
      return h('button.clip-tile', { type: 'button', 'data-color': k.topic.color, onclick: () => app.openCard(k.id), class: store.state.seen[k.id] ? 'clip-tile seen' : 'clip-tile' },
        img, h('span', k.title), h('small', mmss(k.secs)));
    })));
}

export function appIcon(a, app, fresh) {
  const b = h('button', { type: 'button', class: fresh ? 'icon-b fresh' : 'icon-b', onclick: () => app.show('app', a) },
    h('span.icon-i', { style: { background: a.color, color: inkOn(a.color) } }, a.icon), h('small', a.name));
  return b;
}

function home(app, arg) {
  const { content, store } = app;
  const { state } = store;
  const total = content.total(state);
  const at = content.topic(state.at?.topic) || content.topics[0];
  const p = content.progress(at, state);
  const ic = (name, label, color, ink, onclick) => h('button.icon-b', { type: 'button', onclick }, h('span.icon-i', { style: { background: color, color: ink } }, svg(icon[name])), h('small', label));
  return h('div',
    h('button.widget', { type: 'button', 'data-color': at.color, onclick: () => app.show('feed') },
      h('span.widget-s', { html: sticker(at.sticker, { size: 86 }) }),
      h('small', total.done ? 'Keep going' : 'Start here'),
      h('b', at.title),
      h('span.widget-p', h('i', { style: { transform: `scaleX(${Math.max(.03, p.part)})` } }))),
    h('div.icons',
      ic('feed', 'Learn', '#F7AC08', '#0A0C14', () => app.show('feed')),
      ic('topics', 'Topics', '#6D4AE8', '#fff', () => app.show('topics')),
      ic('labs', 'Labs', '#FF7A59', '#2A0E1E', () => app.show('labs')),
      ic('you', 'You', '#17362E', '#9BE3B4', () => app.show('you')),
      ic('studio', 'Studio', '#F5F3EE', '#C2410C', () => app.show('studio')),
      ic('gear', 'Settings', '#3A4058', '#F5F3EE', () => app.show('prefs')),
      h('a.icon-b', { href: 'https://zuabi.dev/' }, h('span.icon-i.wafer', svg(waferMark(60))), h('small', 'zuabi.dev')),
      state.apps.map(a => appIcon(a, app, a.id === arg?.fresh)),
      h('button.icon-b.ghosted', { type: 'button', onclick: () => app.playLab('build') }, h('span.icon-i', svg(icon.plus)), h('small', 'Build one'))));
}

function prefs(app) {
  const { store, env, view, content } = app;
  const asksClaude = window.claude?.use || content.config.claude?.endpoint;
  const toggle = (name, title, sub, after) => {
    const b = h('button.row-b.switch', { type: 'button', role: 'switch', 'aria-checked': String(!!store.pref(name)), onclick: () => {
      const on = !store.pref(name);
      if (name === 'sound') app.setSound(on); else store.pref(name, on);
      b.setAttribute('aria-checked', String(on));
      after?.(on);
      app.sound.tap();
    } }, h('span.row-t', h('b', title), h('small', sub)), h('i'));
    return b;
  };
  const chips = (name, list) => h('div.chips', { role: 'radiogroup' }, list.map(([value, label, color]) => {
    const b = h('button.chip-b', { type: 'button', role: 'radio', 'aria-checked': String(store.pref(name) === value), onclick: () => {
      store.pref(name, value);
      b.parentNode.querySelectorAll('button').forEach(o => o.setAttribute('aria-checked', String(o === b)));
      app.sound.tap();
    } }, color ? h('span.dot', { style: { background: color } }) : null, label);
    return b;
  }));
  let sure = false;
  const wipe = h('button.ghost.danger', { type: 'button', onclick: () => {
    if (!sure) { sure = true; wipe.textContent = 'Tap again to erase everything'; setTimeout(() => { sure = false; wipe.textContent = 'Start over'; }, 4000); return; }
    store.reset(content.courses.map(c => c.classicDone).filter(Boolean));
    app.light();
    app.openTopic(app.content.topics[0].id);
  } }, 'Start over');
  return h('div',
    h('header.page-top', h('h2', 'Settings')),
    h('section', h('div.rows',
      toggle('fun', 'Fun clips', 'Short breaks between lessons'),
      toggle('auto', 'Hands free', 'Go to the next card when a clip ends'),
      toggle('sound', 'Sound', 'Clips and small phone sounds'),
      view.has3d ? toggle('calm', 'Calm room', 'No dust, no drifting light around the phone') : null)),
    view.has3d && !env.phone ? h('section', h('h3', 'The phone'), chips('finish', Object.entries(FINISHES).map(([id, f]) => [id, f.name, f.chip]))) : null,
    view.has3d && !env.phone ? h('section', h('h3', 'Size'), chips('size', [['s', 'Small'], ['m', 'Normal'], ['l', 'Large']])) : null,
    env.phone && app.enterRoom && !env.reduced ? h('section', h('div.rows', row('phone', 'Step back', 'See the phone in its room, and turn it around', () => app.enterRoom()))) : null,
    h('section', h('h3', 'Your data'), h('p.page-note', `Progress stays in this browser. There is no account.${asksClaude ? ' What you type in the app builder goes to Claude, and nothing else does.' : ''}`), wipe));
}

/** An app the learner built, running full screen in its own sealed box. */
function app_(app, a) {
  const frame = appFrame(a.html, { title: a.name, saved: a.data, onSave: d => { a.data = d; app.store.touch('apps'); } });
  const page = h('div',
    h('div.app-bar', h('button.round', { type: 'button', 'aria-label': 'Back to the home screen', onclick: () => app.show('home') }, svg(icon.back)), h('b', a.name),
      h('button.round', { type: 'button', 'aria-label': 'About this app', onclick: () => about() }, svg(icon.dots))),
    frame.el);
  const about = () => app.sheet(a.name,
    h('p', a.by === 'practice' ? 'Built in practice mode, from a ready-made part with your words in it.' : 'Claude wrote this app from your description.'),
    h('p', 'It runs in a sealed box on this phone. It cannot see the rest of the page or go online. What it remembers stays in this browser.'),
    h('div.row', h('button.big', { type: 'button', onclick: () => { app.closeSheet(); app.playLab('build', { from: null }); } }, 'Build another'),
      h('button.ghost.danger', { type: 'button', onclick: () => { app.store.removeApp(a.id); app.closeSheet(); app.show('home'); } }, svg(icon.trash), 'Delete')));
  page.arg = a;
  page.dispose = frame.dispose;
  return page;
}

export const PAGES = { topics, labs, you, creator, home, prefs, studio, app: app_ };
