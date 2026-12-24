// The small app of lab 7, "Version 2": a list, a page for each thing, and a form. It really runs in the sealed frame, and
// it really has the mistakes the lab talks about. One plain object, the spec, says what it is for, how it looks and what is
// wrong with it, so a message to the agent is a change of the spec. The specs and the changes stand in version2-jobs.js.
//
// name, title   what the app is called, and what stands above the list. A long title is cut off
// things        [{ name, pic, tint, state, … }], in the order in which they came. The rest is what `facts` and `fields` name
// states        what can be true of a thing, such as “here” and “picked up”. Its `state` counts into this list
// lead, tail    the fact that stands before the name in each row, and the one right behind it
// facts         [key, label]: what the page of a thing says about it
// add, acts     the form for something new, and what can be done with a thing: { name, title, fields, set, to, at, unless, clear, says, drops }.
//               `fields` are [key, question] or [key, question, answers], and `set` is filled in by itself. `to` is its new state, `at` and `unless` say when it is
//               offered, `clear` lists what gets emptied, and `drops` takes the thing out of the list
// search        'top', 'menu' or nothing
// bad           the mistakes of this version: { unseen, stale, cut, forget, early }, see below
// look, vars    class names and colors for the style sheet
// full, last, group, sort, idea, sure, jump, log, hides, stuck   more that a message can lead to

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const STYLE = `
:root { --bg: #fff; --ink: #222; --dim: #666; --line: #ccc; --bar: #ececec; --barink: #222; --key: #e4e4e4; --keyink: #222; --mark: #222; --markink: #fff; --round: 3px; --text: 14px; --high: 40px; }
* { box-sizing: border-box; margin: 0; }
body { min-height: 100vh; background: var(--bg); color: var(--ink); font: 14px/1.35 system-ui, sans-serif; overflow-wrap: anywhere; -webkit-text-size-adjust: 100%; text-size-adjust: 100%; }
button, input { font: inherit; color: inherit; }
button { min-height: 36px; padding: 5px 12px; border: 1px solid #aaa; border-radius: var(--round); background: var(--key); color: var(--keyink); cursor: pointer; -webkit-tap-highlight-color: transparent; }
button:active { opacity: .7; }
:focus-visible { outline: 2px solid #2563eb; outline-offset: 1px; }
input { width: 100%; min-height: 38px; padding: 4px 10px; border: 1px solid #aaa; border-radius: var(--round); background: #fff; color: #222; font-size: 16px; }
ul { list-style: none; padding: 0; }
header { display: flex; align-items: center; gap: 8px; min-height: 48px; padding: 6px 10px; background: var(--bar); color: var(--barink); border-bottom: 1px solid var(--line); }
h1 { flex: 1; min-width: 0; font-size: 16px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
header button { flex: none; }
main { display: grid; gap: 10px; padding: 10px 10px 18px; }
h2 { font-size: 17px; line-height: 1.25; }

.row { width: 100%; min-height: var(--high); display: grid; grid-template: "pic lead name state" / auto auto 1fr auto; align-items: center; align-content: center; gap: 1px 9px; padding: 4px 2px; border: 0; border-bottom: 1px solid var(--line); border-radius: 0; background: none; color: inherit; font-size: var(--text); line-height: 1.25; text-align: left; }
.pic { grid-area: pic; width: 26px; height: 26px; display: grid; place-items: center; border-radius: var(--round); background: color-mix(in srgb, var(--t) 28%, var(--bg)); color: var(--ink); font: 600 15px/1 system-ui, sans-serif; }
.pic svg { width: 84%; }
.lead { grid-area: lead; min-width: 3em; font-weight: 700; } .name { grid-area: name; } .state { grid-area: state; text-align: right; } .more { grid-area: more; padding: 3px 0 4px; font-size: .9em; }
.more span { display: block; } .two { grid-template: "pic lead name state" "pic more more more" / auto auto 1fr auto; }
.group { margin-top: 10px; padding-bottom: 5px; border-bottom: 2px solid var(--ink); font-weight: 700; font-size: calc(var(--text) + 1px); } .group:first-child { margin-top: 0; }
.none { padding: 12px 2px; }

.thing { display: flex; align-items: center; gap: 12px; } .thing .pic { flex: none; width: 54px; height: 54px; font-size: 31px; }
dl div { display: flex; gap: 12px; padding: 7px 2px; border-bottom: 1px solid var(--line); } dt { flex: none; width: 92px; color: var(--dim); } dd { flex: 1; margin: 0; }
.todo button { display: flex; align-items: center; gap: 9px; width: 100%; min-height: 34px; padding: 3px 2px; border: 0; background: none; color: inherit; text-align: left; }
.todo i { flex: none; width: 15px; height: 15px; border: 1px solid var(--ink); font: 700 13px/13px system-ui, sans-serif; text-align: center; }
.acts, .answers { display: flex; flex-wrap: wrap; gap: 8px; }
form { display: grid; gap: 13px; } form label, form > div { display: grid; gap: 5px; }
[role=radio][aria-checked=true] { background: var(--mark); border-color: var(--mark); color: var(--markink); }
.toast { pointer-events: none; } .toast, .sure { position: fixed; left: 50%; bottom: 12px; transform: translateX(-50%); padding: 8px 15px; border-radius: 8px; background: #222; box-shadow: 0 0 0 1px rgba(255, 255, 255, .25); color: #fff; white-space: nowrap; }
.sure { display: flex; align-items: center; gap: 9px; padding: 9px 9px 9px 15px; }
.log { padding-top: 6px; color: var(--dim); font-size: 12px; } .log span { display: block; }
.idea { display: grid; gap: 7px; } .idea svg { display: block; width: 100%; height: 150px; border-radius: 8px; }

/* after the agent has worked on the list */
.real { --round: 9px; }
.real header { min-height: 52px; padding: 7px 12px; border: 0; } .real h1 { font-size: 19px; letter-spacing: -.01em; }
.real header button { border-color: transparent; background: var(--barink); color: var(--bar); font-weight: 600; }
.real main { gap: 8px; }
.real input { border-color: transparent; background: color-mix(in srgb, var(--ink) 9%, var(--bg)); color: var(--ink); }
.real .acts button { border-color: transparent; font-weight: 600; }
.real .pic { width: calc(var(--high) - 14px); height: calc(var(--high) - 14px); font-size: calc(var(--high) * .42); }
.real .thing .pic { width: 58px; height: 58px; font-size: 33px; }
.tiny { --text: 11px; --high: 27px; }
.tall { --text: 16.5px; --high: 54px; }

/* what a message about the look leads to */
.names .row { grid-template: "pic name state" "pic lead state" / auto 1fr auto; row-gap: 0; } .names .two { grid-template: "pic name state" "pic lead state" "pic more more" / auto 1fr auto; }
.names .name { font-size: 1.36em; font-weight: 700; letter-spacing: -.012em; line-height: 1.12; } .names .lead { min-width: 0; font-weight: 400; font-size: .88em; color: var(--dim); }
.huge .row { --text: 25px; --high: 84px; overflow-wrap: normal; } .huge .row .pic { width: 46px; height: 46px; font-size: 27px; } .huge .row .state { width: min-content; font-size: .8em; }
.sizes .name b { font-weight: inherit; margin-left: .3em; }
.shout .s1 .state { color: #d92d20; font-weight: 800; font-size: 1.12em; text-transform: uppercase; } .huge.shout .s1 .state { font-size: .66em; }
.off { color: var(--dim); } .off .pic { filter: grayscale(1); opacity: .5; } .off .name { font-weight: 400; }
.strong .state { font-size: .85em; color: var(--dim); } .strong .s1 .state { padding: 5px 11px 6px; border-radius: 7px; background: #ffd400; color: #151515; font-size: 1.12em; font-weight: 800; }
.colors .state { padding: 4px 9px 5px; border-radius: 7px; background: #d92d20; color: #fff; font-weight: 700; } .colors .s1 .state { background: #12924a; } .colors .s2 .state { background: #2563eb; }
.boxes li { margin-bottom: 7px; } .boxes .row { padding: 5px 9px; border: 1.5px solid var(--dim); border-radius: 10px; }
.dots .s0 .state::after { content: ""; display: inline-block; width: 6px; height: 6px; margin-left: 5px; border-radius: 50%; background: #35c46f; vertical-align: 2px; }
.giant .f-until { flex-wrap: wrap; } .giant .f-until dt { width: 100%; } .giant .f-until dd { font-size: 66px; font-weight: 800; line-height: 1; letter-spacing: -.04em; overflow-wrap: normal; }
`;

// This runs inside the frame. `phone` is the frame's small memory, see sandbox.js.
function run(S, phone) {
  let things = S.things.map((t, n) => ({ id: n, state: 0, ...t }));
  const went = []; // the screens and steps so far. The lab reads them
  const opened = {}; // the state that each thing had when the app was opened
  let find = '';
  let timer = 0;

  const make = (tag, set = {}, ...kids) => {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(set)) { if (k in el) el[k] = v; else el.setAttribute(k, v); }
    el.append(...kids.flat().filter(x => x || x === 0));
    return el;
  };
  const button = (name, onclick, label) => make('button', { type: 'button', onclick, ...(label ? { 'aria-label': label } : {}) }, name);
  const pic = t => (t.pic?.startsWith('<') ? make('i', { className: 'pic', style: `--t: ${t.tint}`, innerHTML: t.pic })
    : make('i', { className: 'pic', style: `--t: ${t.tint || '#999'}` }, t.pic || t.name.charAt(0).toUpperCase()));
  const short = day => (/.day$/.test(day) && day !== 'today' ? day.slice(0, 3) : day);

  function keep(step) {
    if (step && step !== went[went.length - 1]) went.push(step);
    phone.save({ things, went: went.slice(-80) });
  }
  function show(step, head, main) {
    clearInterval(timer);
    document.body.replaceChildren(make('header', {}, head), make('main', {}, main, S.log ? make('p', { className: 'log' }, went.slice(-7).map(x => make('span', {}, x))) : ''));
    scrollTo(0, 0);
    keep(step);
  }
  function toast(text) {
    document.querySelector('.toast')?.remove();
    const el = make('p', { className: 'toast', role: 'status' }, text);
    document.body.append(el);
    setTimeout(() => el.remove(), 1500);
  }
  /** Goes on right away, or asks first in a version that asks about everything. */
  function sure(go) {
    if (!S.sure) { go(); return; }
    document.querySelector('.sure')?.remove();
    const el = make('div', { className: 'sure', role: 'alertdialog', 'aria-label': 'Are you sure?' }, 'Are you sure?', button('Yes', () => { el.remove(); go(); }), button('No', () => el.remove()));
    document.body.append(el);
  }

  /* ---------- the list ---------- */
  function row(t) {
    // The mistake “stale”: the list still says what was true when the app was opened.
    const state = S.bad.stale && t.id in opened ? opened[t.id] : t.state;
    return make('li', { className: `s${state}${S.last === state ? ' off' : ''}` }, make('button', { type: 'button', className: S.full.length ? 'row two' : 'row', onclick: () => page(t) },
      pic(t),
      S.lead ? make('span', { className: 'lead' }, short(t[S.lead] || '')) : '',
      make('span', { className: 'name' }, t.name, S.tail && t[S.tail] ? make('b', {}, ` ${t[S.tail]}`) : ''),
      make('span', { className: 'state' }, S.states[state]),
      S.full.length ? make('span', { className: 'more' }, S.full.filter(([key]) => t[key]).map(([key, label]) => make('span', {}, `${label}: ${t[key]}`))) : ''));
  }
  function list() {
    const rows = make('ul');
    const draw = () => {
      let some = things.filter(t => [t.name, t.where, t.who].join(' ').toLowerCase().includes(find.trim().toLowerCase()));
      if (S.sort === 'name') some.sort((a, b) => a.name.localeCompare(b.name));
      if (S.sort === 'price') some.sort((a, b) => parseFloat((a.price || '0').slice(1)) - parseFloat((b.price || '0').slice(1)));
      if (S.last !== undefined) some = [...some.filter(t => t.state !== S.last), ...some.filter(t => t.state === S.last)];
      const [key, now, first, then] = S.group || [];
      const parts = key ? [[first, some.filter(t => t[key] === now)], [then, some.filter(t => t[key] !== now)]] : [['', some]];
      rows.replaceChildren(...parts.flatMap(([title, those]) => (those.length ? [title ? make('li', { className: 'group' }, title) : '', ...those.map(row)] : [])).filter(Boolean));
      if (!some.length) rows.append(make('li', { className: 'none' }, find ? 'Nothing found' : 'Nothing here'));
    };
    const box = make('input', { type: 'search', value: find, placeholder: 'Search', 'aria-label': 'Search', autocomplete: 'off', oninput: () => { find = box.value; draw(); keep('search'); } });
    const search = make('div', { className: 'find', hidden: S.search !== 'top' && !find }, box);
    draw();
    show('list',
      [make('h1', {}, S.title), S.search === 'menu' ? button('☰', () => { search.hidden = !search.hidden; if (!search.hidden) box.focus(); }, 'Menu') : '', button('New', () => form(S.add, add, list))],
      [S.search ? search : '', S.idea ? make('section', { className: 'idea' }, make('h2', {}, S.idea[0]), make('div', { innerHTML: S.idea[1] })) : '', rows]);
    if (S.jump) timer = setInterval(() => { draw(); scrollTo(0, 0); toast('Loading…'); }, 3000);
  }
  function add(given) {
    things.push({ id: things.reduce((n, t) => Math.max(n, t.id), 0) + 1, state: 0, fresh: true, ...S.add.set, ...given });
    find = '';
    keep('new');
    list();
    toast('Saved');
  }

  /* ---------- the page of a thing ---------- */
  function page(t) {
    // The mistake “unseen”: one fact is missing, but only on the pages of things that somebody has written down here.
    const facts = S.facts.filter(([key]) => t[key] && !(S.bad.unseen === key && t.fresh));
    // The mistake “cut”: what is too long for its line stops in the middle.
    const says = key => (S.bad.cut === key && t[key].length > 9 ? `${t[key].slice(0, 9)}…` : t[key]);
    const acts = S.acts.filter(a => (a.at === undefined || a.at === t.state) && !t[a.unless]);
    show(t.fresh ? 'page new' : `page ${t.name}`, [button('‹ List', list, 'Back to the list'), make('h1', {}, '')], [
      make('div', { className: 'thing' }, pic(t), make('h2', {}, t.name)),
      make('dl', {}, facts.map(([key, label]) => make('div', { className: `f-${key}` }, make('dt', {}, label), make('dd', {}, says(key)))),
        make('div', {}, make('dt', {}, 'State'), make('dd', {}, S.states[t.state]))),
      t.todo ? ticks(t) : '',
      make('div', { className: 'acts' }, acts.map(a => button(a.name, () => act(a, t))))]);
  }
  function ticks(t) {
    const done = new Set(t.done);
    const all = make('ul', { className: 'todo' });
    const draw = () => all.replaceChildren(...t.todo.flatMap((name, n) => (S.hides && done.has(n) ? [] : [make('li', {}, make('button', { type: 'button', role: 'checkbox', 'aria-checked': String(done.has(n)), onclick: () => sure(() => {
      if (done.has(n) && !S.stuck) done.delete(n); else done.add(n);
      // The mistake “forget”: a tick lives only as long as the page is open.
      if (!S.bad.forget) t.done = [...done];
      draw();
      keep('tick');
    }) }, make('i', {}, done.has(n) ? '✓' : ''), name))])));
    draw();
    return make('div', {}, make('p', { style: 'color: var(--dim)' }, 'To do'), all);
  }
  function act(a, t) {
    if (a.says) { toast(a.says); keep(`did ${a.name}`); return; }
    const go = given => {
      // The mistake “early”: whatever day somebody chooses, the one before it gets written down.
      const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
      if (given[S.bad.early]) given[S.bad.early] = days[(days.indexOf(given[S.bad.early]) + 6) % 7];
      Object.assign(t, a.set, given);
      for (const key of a.clear || []) t[key] = '';
      if (a.to !== undefined) t.state = a.to;
      if (a.drops) things = things.filter(x => x !== t);
      keep(`did ${a.name}`);
      if (a.drops) list(); else page(t);
      toast('Saved');
    };
    if (a.fields) form(a, go, () => page(t)); else sure(() => go({}));
  }

  /* ---------- a form ---------- */
  function form(a, save, back) {
    const given = {};
    const field = ([key, label, answers]) => {
      if (!answers) {
        const input = make('input', { type: 'text', 'aria-label': label, autocomplete: 'off', maxLength: 40, oninput: () => { given[key] = input.value.trim(); } });
        return make('label', {}, label, input);
      }
      const all = answers.map(x => make('button', { type: 'button', role: 'radio', 'aria-checked': 'false', onclick: () => { given[key] = x; for (const b of all) b.setAttribute('aria-checked', String(b.textContent === x)); } }, x));
      return make('div', { role: 'radiogroup', 'aria-label': label }, make('p', {}, label), make('div', { className: 'answers' }, all));
    };
    show('form', [button('‹ Back', back), make('h1', {}, '')], make('form', { onsubmit: e => {
      e.preventDefault();
      const open = a.fields.find(([key]) => !given[key]);
      if (open) { toast(`Still open: ${open[1]}`); return; }
      sure(() => save(given));
    } }, make('h2', {}, a.title || a.name), a.fields.map(field), make('div', { className: 'acts' }, make('button', { type: 'submit' }, 'Save'))));
  }

  phone.load().then(kept => {
    if (kept) things = kept.things;
    for (const t of things) opened[t.id] = t.state;
    list();
  });
}

/** The app as one page of HTML, ready for the sealed frame. */
export const smallApp = spec => `<!DOCTYPE html>
<html lang="en">
<head>
<title>${esc(spec.name)}</title>
<style>${STYLE}</style>
</head>
<body class="${spec.look.join(' ')}" style="${Object.entries(spec.vars).map(([k, v]) => `${k}: ${v}`).join('; ')}">
<script>(${run})(${JSON.stringify(spec).replace(/</g, '\\u003c')}, phone);</script>
</body>
</html>`;
