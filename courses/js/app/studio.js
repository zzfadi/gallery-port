// Studio: put a video into the feed, by link or from this device, and get the lines that make it permanent.
import { h, svg, uid, copyText } from '../util.js';
import { icon } from '../icons.js';
import { readLink, watchPage } from './embed.js';

const local = new Map(); // files picked on this device, for as long as the page is open

/** What you typed stays while you look at something else, and through a reload. */
const KEY = 'zd-courses.draft';
const typed = () => { try { return JSON.parse(sessionStorage.getItem(KEY)) || {}; } catch { return {}; } };
const keep = v => { try { v ? sessionStorage.setItem(KEY, JSON.stringify(v)) : sessionStorage.removeItem(KEY); } catch { /* private window */ } };

export function studio(app) {
  const { content, store } = app;
  const { state } = store;
  const old = typed();
  const draft = { kind: old.kind || 'clip', topic: old.topic || state.at?.topic || content.topics[0].id };
  let source = null;

  const says = h('p.form-says', { 'aria-live': 'polite' });
  const link = h('input', { type: 'url', id: 'st-link', inputmode: 'url', autocomplete: 'off', placeholder: 'https://…', value: old.link || '' });
  const file = h('input', { type: 'file', accept: 'video/*', id: 'st-file', class: 'sr' });
  const title = h('input', { type: 'text', id: 'st-title', maxlength: 80, autocomplete: 'off', value: old.title || '' });
  const hook = h('input', { type: 'text', id: 'st-hook', maxlength: 120, autocomplete: 'off', value: old.hook || '' });
  const topic = h('select', { id: 'st-topic', onchange: () => { draft.topic = topic.value; places(); } }, content.topics.map(t => h('option', { value: t.id, selected: t.id === draft.topic }, `${t.n}. ${t.title}`)));
  const after = h('select', { id: 'st-after' });
  const places = () => {
    const cards = content.topic(draft.topic).cards.filter(c => !c.later);
    after.replaceChildren(...cards.map(c => h('option', { value: c.id }, `After: ${c.title || c.q || (c.type === 'lab' ? 'the lab' : c.type)}`)));
  };
  places();
  if (old.after) after.value = old.after;

  const readIt = () => {
    const hit = readLink(link.value.trim());
    source = hit;
    says.textContent = !link.value.trim() ? '' : hit
      ? { youtube: 'YouTube video. It will play in YouTube’s own player.', tiktok: 'TikTok video. It will play in TikTok’s own player.', vimeo: 'Vimeo video. It will play in Vimeo’s own player.', file: 'A video file. It will play like your own clips.' }[hit.site]
      : 'I can’t read this link. It takes YouTube, TikTok, Vimeo, or a direct link to an .mp4.';
  };
  link.addEventListener('input', readIt);
  if (link.value) readIt();
  file.addEventListener('change', () => {
    const f = file.files[0];
    if (!f) return;
    link.value = '';
    source = { site: 'local', file: f };
    if (!title.value) title.value = f.name.replace(/\.\w+$/, '').replace(/[-_]+/g, ' ');
    says.textContent = `${f.name}. It plays here until you close the page. To publish it, put the file on your media bucket.`;
  });

  const kinds = h('div.chips', { role: 'radiogroup', 'aria-label': 'What it is' }, [['clip', 'It teaches'], ['fun', 'Just for fun']].map(([v, label]) => {
    const b = h('button.chip-b', { type: 'button', role: 'radio', 'aria-checked': String(draft.kind === v), onclick: () => {
      draft.kind = v;
      kinds.querySelectorAll('button').forEach(o => o.setAttribute('aria-checked', String(o === b)));
      note();
    } }, label);
    return b;
  }));

  const note = () => keep({ ...draft, link: link.value, title: title.value, hook: hook.value, after: after.value });
  const form = h('form.form', { oninput: note, onsubmit: e => {
    e.preventDefault();
    if (!source) { says.textContent = 'Paste a link or pick a video first.'; link.focus(); return; }
    if (!title.value.trim()) { says.textContent = 'Give it a title.'; title.focus(); return; }
    const id = 'mine-' + uid();
    const base = { id, topic: draft.topic, after: after.value, title: title.value.trim(), hook: hook.value.trim(), mine: true };
    let clip;
    if (source.site === 'local') {
      const url = URL.createObjectURL(source.file);
      local.set(id, url);
      clip = { ...base, type: draft.kind, src: url, file: source.file.name, secs: 0 };
    } else if (source.site === 'file') clip = { ...base, type: draft.kind, src: source.src, secs: 0 };
    else clip = { ...base, type: 'embed', site: source.site, video: source.video, tall: source.tall, by: '' };
    state.mine.push(clip);
    store.touch('mine');
    keep(null);
    app.sound.right();
    app.openCard(id);
    app.toast('It is in your feed now');
  } },
    h('label', { for: 'st-link' }, 'Link'), link,
    h('div.or', 'or'), h('label.ghost.file-b', { for: 'st-file' }, svg(icon.plus), 'Pick a video on this device'), file, says,
    h('label', { for: 'st-title' }, 'Title'), title,
    h('label', { for: 'st-hook' }, 'One line under it, if you want'), hook,
    h('span.label', 'What it is'), kinds,
    h('label', { for: 'st-topic' }, 'Lesson'), topic,
    h('label', { for: 'st-after' }, 'Where'), after,
    h('button.big', { type: 'submit' }, 'Put it in the feed'));

  // Files picked in an earlier visit are gone, so their cards go too.
  const before = state.mine.length;
  state.mine = state.mine.filter(m => !m.src?.startsWith('blob:') || local.has(m.id));
  if (state.mine.length !== before) store.touch('mine');

  /** A card as feed.json needs it. What nobody typed in stays empty, and the checker asks for it. */
  const lines = clip => {
    const { mine, id, type, topic: t, after: a, file: name, title: says, ...rest } = clip;
    const idea = type === 'fun' ? {} : { idea: content.card(a)?.idea || '' };
    const from = type === 'embed'
      ? { start: 0, end: 0, credit: { by: '', source: watchPage(clip), licence: 'Plays in its own player' } }
      : { filmed: '' };
    return { type, id: id.replace('mine-', 'x-'), ...idea, title: says, ...rest, ...(name ? { src: `vv/${name}` } : {}), ...from };
  };
  const mine = h('div.rows', state.mine.map(m => h('div.row-b.flat',
    h('span.row-t', h('b', m.title), h('small', content.topic(m.topic)?.title)),
    h('button.round', { type: 'button', 'aria-label': `Remove ${m.title}`, onclick: () => {
      state.mine = state.mine.filter(x => x.id !== m.id);
      store.touch('mine');
      app.feed.refresh();
      app.repaint();
    } }, svg(icon.trash)))));

  return h('div',
    h('header.page-top', h('h2', 'Studio'), h('p', 'Add your own video, or one you found and like. It shows up in the feed on this device right away.')),
    form,
    state.mine.length ? h('section', h('h3', 'Added on this device'), mine,
      h('button.ghost', { type: 'button', onclick: async () => {
        const text = state.mine.map(m => `// lesson "${m.topic}", after "${m.after}"\n${JSON.stringify(lines(m), null, 1)}`).join('\n');
        app.toast((await copyText(text)) ? 'Copied. Paste it into content/feed.json' : 'Copying is not allowed here');
      } }, svg(icon.link), 'Copy the lines for feed.json'),
      h('p.page-note', 'Everyone sees a video once its lines are in content/feed.json on your site.')) : null);
}
