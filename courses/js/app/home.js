// The phone's home page: what to go on with, and one icon for every course.
// The icons come from `home` in content/config.json. An icon opens a course or one lesson, so it can stand for a
// tool, a project or a way of working, and moving one is a small change there. Without `opens` it is coming soon.
import { h, svg, away, plural, inkOn } from '../util.js';
import { icon } from '../icons.js';
import { sticker, waferMark, appArt } from '../art.js';

/** The rows of icons. A course that nobody gave an icon still gets one, so it can always be opened. */
function rowsOf({ config, courses }) {
  const rows = config.home || [];
  const opened = new Set(rows.flatMap(row => row.icons.map(i => i.opens)));
  const rest = courses.filter(c => !opened.has(c.id)).map(c => ({ name: c.title, icon: '📘', opens: c.id }));
  return rest.length ? [...rows, { title: rows.length ? 'More' : 'Courses', icons: rest }] : rows;
}

const isPicture = i => /\.\w+$/.test(i.icon);
/** The square of an icon: the app's own icon as a picture, one of our drawings, or an emoji. */
function face(app, i) {
  const ground = i.color?.startsWith('#') ? { style: { '--bg': i.color, '--fg': inkOn(i.color) } } : { 'data-color': i.color || 'night' };
  return h('span.icon-i', ground, isPicture(i)
    ? h('img', { src: app.content.media(i.icon), alt: '', draggable: 'false', decoding: 'sync', onerror: e => e.target.replaceWith(i.name[0]) })
    : svg(appArt(i.icon)) || i.icon);
}
/** Fetches the pictures early and holds on to them, so the home page has its icons from the first moment. */
export const fetchIcons = content => rowsOf(content).flatMap(r => r.icons).filter(isPicture).map(i => Object.assign(new Image(), { src: content.media(i.icon) }));

const badge = (text, quiet) => h('span', { class: quiet ? 'badge quiet' : 'badge' }, text);
/** Says that a course is a draft, for as long as config.json says so. */
export const draftNote = course => (course.draft ? h('p.draft', badge('Draft'), course.draft) : null);

/** An app that somebody built in the lab. */
export function appIcon(a, app, fresh) {
  return h('button', { type: 'button', class: fresh ? 'icon-b fresh' : 'icon-b', onclick: () => app.show('app', a) },
    h('span.icon-i', { style: { background: a.color, color: inkOn(a.color) } }, a.icon), h('small', a.name));
}

function courseIcon(app, i) {
  const at = app.content.behind(i.opens, app.store.state);
  const pic = face(app, i);
  return h('button', { type: 'button', class: at ? 'icon-b' : 'icon-b soon', 'data-opens': at && i.opens, onclick: () => (at ? app.openApp(i.opens, pic) : soon(app, i)) },
    pic, h('small', i.name), !at ? badge('Soon', true) : at.topic.course.draft ? badge('Draft') : null);
}

/** Nothing behind this icon yet: what it will be about, what is open already, and where to hear of it. */
function soon(app, i) {
  const { content, store } = app;
  const { follow = [] } = content.config;
  const open = rowsOf(content).flatMap(r => r.icons).find(k => content.behind(k.opens, store.state));
  const links = content.creator.links.filter(l => follow.includes(l.label));
  app.sheet(i.name,
    h('div.soon-top', face(app, i), h('div', h('p.sheet-hook', 'Coming soon'), h('p', i.line))),
    h('button.big', { type: 'button', onclick: () => { app.closeSheet(); app.openApp(open.opens); } }, svg(icon.play), `Start with ${open.name}`),
    links.length ? h('p.sheet-facts', `To hear when it opens, follow ${content.creator.name.split(' ')[0]} on `, links.map((l, n) => [n ? ' or ' : '', away(l.url, {}, l.label)]), '.') : null);
}

export function home(app, arg) {
  const { content, store } = app;
  const { state } = store;
  const last = content.topic(state.at?.topic) || content.topics[0];
  const at = content.behind(last.course.id, state).topic; // after the end of a lesson: the next one
  const p = content.progress(at, state);
  const due = content.due(store).length;
  const all = content.total(state);
  const row = (title, kids) => h('section', { class: kids.length > 2 ? 'shelf wide' : 'shelf' }, h('h3', title), h('div.icons', kids));

  const widget = h('button.widget', { type: 'button', 'data-color': at.color, onclick: () => app.openApp(at.course.id, widget) },
    h('span.widget-s', { html: sticker(at.sticker, { size: 86 }) }),
    h('small', !state.started ? 'Start here' : p.part < 1 ? 'Keep going' : 'Finished'),
    h('b', at.title),
    h('span.widget-p', h('i', { style: { transform: `scaleX(${Math.max(.03, p.part)})` } })));

  return h('div',
    h('div.today',
      h('div.glance',
        h('b', new Date().toLocaleDateString('en', { weekday: 'long', month: 'long', day: 'numeric' })),
        due ? h('button', { type: 'button', onclick: () => app.openTopic(content.round.id) }, `${plural(due, 'old question')} for you`, svg(icon.next))
          : h('small', all.got ? `${all.got} of ${plural(all.ideas, 'idea')} answered right` : 'Tap an app to start')),
      widget),
    h('div.shelves',
      rowsOf(content).map(r => row(r.title, r.icons.map(i => courseIcon(app, i)))),
      row('Made by you', [
        ...state.apps.map(a => appIcon(a, app, a.id === arg?.fresh)),
        h('button.icon-b.ghosted', { type: 'button', onclick: () => app.playLab('build') }, h('span.icon-i', svg(icon.plus)), h('small', 'Build one')),
      ]),
      row('This phone', [
        h('button.icon-b', { type: 'button', onclick: () => app.show('prefs') }, h('span.icon-i', { 'data-color': 'night' }, svg(icon.gear)), h('small', 'Settings')),
        h('a.icon-b', { href: 'https://zuabi.dev/' }, h('span.icon-i.wafer', svg(waferMark(60))), h('small', 'zuabi.dev')),
      ])));
}
