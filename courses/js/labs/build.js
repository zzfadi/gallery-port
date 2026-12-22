// Lab 5, "Build version 1". Say what you want, read the plan back, watch it get built, tested and fixed,
// change one thing with a comment, and keep the app on this phone.
import { h, svg, wait, uid, inkOn, tween, ease } from '../util.js';
import { icon } from '../icons.js';
import { appFrame } from './sandbox.js';
import { testApp, OPENS, FITS } from './harness.js';
import { connect, trouble } from './claude.js';
import { practice } from './practice.js';
import { ear } from './voice.js';

const STEPS = ['Say', 'Plan', 'Build', 'Change', 'Keep'];
const IDEAS = [
  ['🍜', 'Pick what we eat', 'An app that picks what we eat tonight. I put in the dishes we like, it gives me one.'],
  ['💧', 'Count my water', 'It counts my glasses of water. My goal is 8 a day.'],
  ['🧾', 'Split a bill', 'It splits a restaurant bill. I put in the total, the people and the tip, and it says what each one pays.'],
  ['⏳', 'Focus timer', 'A focus timer for 25 minutes of work.'],
  ['🌶️', 'Learn Spanish', 'Flashcards to learn my first Spanish words.'],
  ['🧳', 'Packing list', 'A packing list for a weekend trip, so I stop forgetting my charger.'],
];
const ICONS = ['✨', '🍜', '💧', '⏳', '🎲', '🧾', '🌶️', '🧳', '💪', '📖', '🎧', '🚀'];
const COLORS = ['#FFB703', '#FF5D3A', '#FF7AB6', '#8A5CF6', '#2F6BFF', '#17B890', '#B8F25C', '#14161F'];

export default function (ctx) {
  const { root, app, store, sound, env } = ctx;
  root.dataset.color = 'coral';
  const off = new AbortController();
  const me = { words: '', plan: null, answer: '', html: '', version: 1, changes: 0, found: 0, passed: true, data: null };
  let over = false;
  let live = null; // the frame the person is trying
  let real = null; // Claude, once we know it is there
  let builder = practice();
  let looking = true;

  const rail = h('ol.b-rail', { 'aria-label': 'Steps' }, STEPS.map(s => h('li', s)));
  const stage = h('div.b-stage');
  root.append(h('div.b', rail, stage));

  function show(step, ...kids) {
    live?.dispose();
    live = null;
    [...rail.children].forEach((li, i) => { li.className = i < step ? 'done' : i === step ? 'now' : ''; });
    stage.replaceChildren(h('div', { class: `b-step b-${STEPS[step].toLowerCase()}` }, kids));
  }

  /* ---------- who builds ---------- */
  const mode = h('p.b-mode');
  function paintMode() {
    if (!mode.isConnected) return;
    const swap = (label, to) => h('button', { type: 'button', onclick: () => { builder = to(); paintMode(); sound.tap(); } }, label);
    mode.replaceChildren(...(builder.kind === 'practice'
      ? [looking ? 'Looking for Claude…' : 'Practice mode: six ready-made builds, no AI. The robot that tests them is real.', ...(real ? [' ', swap('Use Claude', () => real)] : [])]
      : [builder.kind === 'claude' ? 'Claude writes it, on your own Claude account.' : 'Claude writes it.', ' ', swap('Practice mode', practice)]));
  }
  connect(app.content.config).catch(() => null).then(found => {
    looking = false;
    if (over) return;
    if (found) { real = found; if (!me.plan) builder = found; }
    paintMode();
  });

  /** Run one job. On trouble, say so and offer the ways on. Resolves to null if there is nothing to go on with. */
  async function job(run, again) {
    try { return await run({ signal: off.signal }); } catch (err) {
      const t = trouble(err);
      if (over || !t) return null;
      console.warn('The builder stopped:', err);
      if (t.gone) { real = null; builder = practice(); app.toast(t.text); plan(); return null; }
      sound.wrong();
      stage.replaceChildren(h('div.b-step.b-stuck', h('h3', 'It stopped'), h('p', t.text), h('div.row',
        h('button.big', { type: 'button', onclick: again }, 'Try again'),
        h('button.ghost', { type: 'button', onclick: () => { builder = practice(); plan(); } }, 'Practice mode'))));
      return null;
    }
  }
  const who = () => (builder.kind === 'practice' ? 'the builder' : 'Claude');

  /* ---------- 1. say it ---------- */
  function say() {
    const ready = () => { go.disabled = box.value.trim().length < 6; };
    const box = h('textarea', { rows: 5, maxlength: 700, 'aria-label': 'Describe your app', placeholder: 'I want an app that…', oninput: ready, onblur: () => scrollTo(0, 0) });
    box.value = me.words;
    let stopTyping = null;
    const fill = text => {
      stopTyping?.();
      sound.tap();
      if (env.reduced) { box.value = text; ready(); return; }
      stopTyping = tween(420, t => { box.value = text.slice(0, Math.round(text.length * t)); }, ready, t => t);
    };
    const mic = h('button.b-mic', { type: 'button', hidden: true, 'aria-label': 'Say it out loud', 'aria-pressed': 'false' }, svg(icon.mic));
    const go = h('button.big', { type: 'button', onclick: () => { me.words = box.value.trim(); sound.tap(); plan(); } }, 'Read it back to me');
    show(0,
      h('h3', 'What should it do?'),
      h('div.b-note', box, mic),
      h('p.b-tip', 'Say what goes in and what comes out.'),
      h('div.b-ideas', IDEAS.map(([e, label, text]) => h('button.idea', { type: 'button', onclick: () => fill(text) }, h('span', { 'aria-hidden': 'true' }, e), label))),
      h('div.b-foot', go, mode));
    ready();
    paintMode();
    ear().then(voice => {
      if (!voice || over) return;
      mic.hidden = false;
      let on = false;
      const set = v => { on = v; mic.classList.toggle('on', v); mic.setAttribute('aria-pressed', v); };
      mic.onclick = () => {
        if (on) { voice.stop(); set(false); return; }
        const before = box.value.trim();
        set(true);
        voice.start(
          text => { box.value = `${before} ${text}`.trim().slice(0, 700); ready(); },
          why => { set(false); if (/not.?allowed|not_granted|audio-capture/.test(why || '')) { mic.hidden = true; app.toast('The microphone is not available here. Type it instead.'); } });
      };
    }).catch(() => {});
  }

  /* ---------- 2. read the plan back ---------- */
  async function plan() {
    show(1, h('div.b-wait', h('i'), h('p', { role: 'status' }, builder.kind === 'practice' ? 'Reading what you said' : 'Claude is reading what you said')));
    const p = await job(o => builder.plan(me.words, o), plan);
    if (!p || over) return;
    me.plan = p;
    me.answer = '';
    me.version = 1;
    me.changes = me.found = 0;
    const go = h('button.big', { type: 'button', onclick: () => { sound.tap(); make(); } }, 'Build it');
    const asks = p.forgot.options.length > 1 && p.forgot.question;
    const options = asks ? p.forgot.options.map(text => h('button.option', { type: 'button', role: 'radio', 'aria-checked': 'false', onclick: e => {
      me.answer = text;
      options.forEach(o => o.setAttribute('aria-checked', String(o === e.currentTarget)));
      go.disabled = false;
      sound.tick();
    } }, text)) : [];
    go.disabled = !!asks;
    const part = (name, title, items) => h(`div.plan-${name}`, h('small', title), h('p', items.map(t => h('span', t))));
    show(1,
      h('h3', 'This is what I heard'),
      h('div.plan', { 'data-scroll': '' },
        h('div.plan-top', h('span.icon-i', { style: { background: p.color, color: inkOn(p.color) } }, p.icon), h('b', p.name)),
        p.in.length ? part('in', 'Goes in', p.in) : null, part('mid', 'Inside', p.parts), part('out', 'Comes out', p.out),
        asks ? h('div.forgot', h('small', 'You did not say'), h('b', p.forgot.question), h('div', { role: 'radiogroup', 'aria-label': p.forgot.question }, options)) : null,
        p.note ? h('p.b-mode', p.note) : null),
      h('div.b-foot.row', go, h('button.ghost', { type: 'button', onclick: () => { me.plan = null; say(); } }, 'Change my words')));
    sound.tick();
  }

  /* ---------- 3. build, test, fix ---------- */
  async function make() {
    const b = bench();
    const l = loop();
    const says = h('p.b-says', { role: 'status' });
    const list = h('ul.b-checks');
    const foot = h('div.b-foot.row');
    show(2, l.el, b.el, h('div.b-log', says, list), foot);
    b.fit();
    const total = me.plan.checks.length + 2;

    l.at('write');
    says.textContent = `${builder.kind === 'practice' ? 'Writing' : 'Claude is writing'} version 1`;
    const first = await job(o => builder.write(me.plan, me.answer, { ...o, onText: b.code }, me.words), make);
    if (!first || over) return;
    let html = first;
    let results = await round(html);
    if (over) return;

    for (let tries = 0; tries < 2 && results.some(r => !r.ok); tries++) {
      const failed = results.filter(r => !r.ok);
      me.found += failed.length;
      sound.wrong();
      says.textContent = `${failed.length} of ${total} did not pass. The error goes back to ${who()}.`;
      await l.back();
      if (over) return;
      l.at('write');
      const fixed = await job(o => builder.repair(html, failed, { ...o, onText: b.code }), make);
      if (!fixed || over) return;
      html = fixed.html;
      me.version++;
      says.replaceChildren(h('b', `Version ${me.version}. `), fixed.say || 'Something changed. The robot checks everything again.');
      if (!env.reduced) await wait(1500);
      results = await round(html, true);
      if (over) return;
    }
    me.html = html;
    me.passed = results.every(r => r.ok);
    l.at(me.passed ? 'done' : 'test');
    if (me.passed) {
      sound.right();
      if (me.version === 1) says.textContent = `All ${total} checks passed.`;
      else says.replaceChildren(h('b', `Version ${me.version} passed everything. `), 'You never had to look for that mistake.');
    } else says.textContent = 'Two repairs, and one check still fails. You can use it as it is, or say it another way.';
    foot.replaceChildren(
      h('button.big', { type: 'button', onclick: () => { sound.tap(); tryIt(); } }, 'Try it yourself'),
      h('button.ghost', { type: 'button', onclick: () => code(html) }, 'See the code'));
    foot.firstElementChild.focus({ preventScroll: true });

    async function round(doc, quiet) {
      l.at('open');
      const names = [OPENS, FITS, ...me.plan.checks.map(c => c.name)];
      const rows = new Map(names.map(name => [name, h('li', h('i'), h('span', name))]));
      list.replaceChildren(...rows.values());
      b.open();
      if (!quiet) says.textContent = 'A robot opens it and tries to break it';
      return testApp(doc, me.plan.checks, {
        place: b.place,
        pace: env.reduced ? .2 : 1,
        stopped: () => over,
        on: {
          finger: env.reduced ? null : b.finger,
          start(name) { if (name !== OPENS) l.at('test'); rows.get(name).className = 'run'; },
          result(r) {
            const row = rows.get(r.name);
            row.className = r.ok ? 'ok' : 'bad';
            row.firstChild.replaceChildren(svg(r.ok ? icon.check : icon.close));
            if (!r.ok) row.lastChild.append(h('small', r.why));
            r.ok ? sound.tick() : sound.buzz();
          },
        },
      });
    }
  }

  function code(html) {
    const lines = html.split('\n').length;
    const x = h('button.round', { type: 'button', 'aria-label': 'Close', onclick: () => panel.remove() }, svg(icon.close));
    const panel = h('div.b-code', { role: 'dialog', 'aria-label': 'The code' },
      h('div.b-code-top', h('b', `${lines} lines`), x), h('pre', { 'data-scroll': '', tabindex: 0 }, html));
    root.append(panel);
    x.focus({ preventScroll: true });
  }

  /* ---------- 4. try it, change one thing ---------- */
  function tryIt() {
    const box = h('div.try');
    const says = h('p.b-says', { role: 'status' }, me.changes ? '' : 'It is yours. Tap around in it, then change one thing.');
    const input = h('input', { type: 'text', maxlength: 300, 'aria-label': 'Comment on the app', placeholder: 'Comment: change one thing', autocomplete: 'off', onblur: () => scrollTo(0, 0) });
    const send = h('button.b-send', { 'aria-label': 'Send the comment' }, svg(icon.up));
    const form = h('form.b-comment', { onsubmit: e => { e.preventDefault(); if (input.value.trim()) change(input.value.trim()); } }, input, send);
    const chips = h('div.b-next', (me.plan.next || []).map(t => h('button.idea', { type: 'button', onclick: () => { input.value = t; change(t); } }, t)));
    const keepB = h('button.big', { type: 'button', onclick: () => { sound.tap(); keep(); } }, 'Keep it');
    show(3, box, says, form, chips, h('div.b-foot', keepB));
    const open = () => {
      live?.dispose();
      me.data = null; // a new version starts clean, so a change to the starting list can be seen
      live = appFrame(me.html, { title: me.plan.name, onSave: d => { me.data = d; } });
      box.replaceChildren(live.el);
    };
    open();

    async function change(comment) {
      input.blur();
      form.inert = chips.inert = keepB.disabled = true;
      box.classList.add('busy');
      says.textContent = builder.kind === 'practice' ? 'Changing it' : 'Claude is changing it';
      let out = null;
      try { out = await builder.change(me.html, comment, { signal: off.signal }); } catch (err) {
        const t = trouble(err);
        if (over || !t) return;
        out = { no: t.text.replace(/, or go on in practice mode/, '') };
      }
      if (over) return;
      const done = () => { box.classList.remove('busy'); form.inert = chips.inert = keepB.disabled = false; };
      if (out.no) { says.textContent = out.no; sound.wrong(); done(); return; }

      // The same checks again. A change that breaks something else goes back once.
      const checks = out.checks || me.plan.checks;
      const testing = async html => {
        live?.dispose();
        live = null;
        const place = h('div.try-test');
        box.replaceChildren(place);
        return testApp(html, checks, { place, pace: .3, stopped: () => over });
      };
      says.textContent = 'The robot runs the same checks again';
      let results = await testing(out.html);
      if (over) return;
      if (results.some(r => !r.ok)) {
        says.textContent = `That broke something. The error goes back to ${who()}.`;
        const fixed = await builder.repair(out.html, results.filter(r => !r.ok), { signal: off.signal }).catch(() => null);
        if (over) return;
        const again = fixed && await testing(fixed.html);
        if (over) return;
        if (again && again.filter(r => r.ok).length >= results.filter(r => r.ok).length) { out.html = fixed.html; results = again; }
      }
      const good = results.filter(r => r.ok).length;
      me.html = out.html;
      me.version++;
      me.changes++;
      me.passed = good === results.length;
      me.plan = { ...me.plan, checks, name: out.name || me.plan.name, color: out.color || me.plan.color };
      input.value = '';
      says.replaceChildren(h('b', `Version ${me.version}. `), `${out.say || 'Done.'} ${good} of ${results.length} checks ${me.passed ? 'still pass' : 'pass'}.`);
      me.passed ? sound.right() : sound.wrong();
      open();
      done();
    }
  }

  /* ---------- 5. keep it ---------- */
  function keep() {
    let { icon: mark, color } = me.plan;
    const name = h('input', { type: 'text', maxlength: 16, 'aria-label': 'Name', autocomplete: 'off', onblur: () => scrollTo(0, 0) });
    name.value = me.plan.name.slice(0, 16);
    const face = h('span.icon-i');
    const paint = () => { face.textContent = mark; Object.assign(face.style, { background: color, color: inkOn(color) }); };
    const choice = (list, now, draw, set) => {
      const all = list.map(v => h('button', { type: 'button', role: 'radio', 'aria-checked': String(v === now), onclick: e => { set(v); all.forEach(b => b.setAttribute('aria-checked', String(b === e.currentTarget))); paint(); sound.tick(); } }, draw(v)));
      return all;
    };
    paint();
    show(4,
      h('h3', 'Give it a face'),
      h('div.keep-face', face),
      name,
      h('div.keep-icons', { role: 'radiogroup', 'aria-label': 'Icon' }, choice([...new Set([mark, ...ICONS])].slice(0, 12), mark, v => v, v => { mark = v; })),
      h('div.keep-colors', { role: 'radiogroup', 'aria-label': 'Color' }, choice([...new Set([color.toUpperCase(), ...COLORS])].slice(0, 8), color.toUpperCase(), v => h('i', { style: { background: v }, title: v }), v => { color = v; })),
      h('div.b-foot', h('button.big', { type: 'button', onclick: () => done() }, 'Put it on the home screen')));

    function done() {
      const made = { id: uid(), name: name.value.trim() || me.plan.name, icon: mark, color, html: me.html, data: me.data, at: Date.now(), by: builder.kind };
      store.addApp(made);
      ctx.finish({
        stars: 1 + (me.changes > 0) + me.passed,
        title: `${made.name} is on your phone`,
        lines: [
          me.found ? `The robot found ${me.found === 1 ? 'a mistake' : `${me.found} mistakes`} in version 1 before you ever saw it.` : 'Version 1 passed every check the first time.',
          'That loop is the harness. The model writes, something else checks, and the error goes back.',
          me.changes ? '' : 'Next time, leave one comment before you keep it.',
        ].filter(Boolean),
        note: made.name,
        open: { label: 'See it', run: () => app.show('home', { fresh: made.id }) },
      });
    }
  }

  say();
  return () => { over = true; off.abort(); live?.dispose(); };
}

/* ---------- the bench: the app at its real size, scaled to fit, with the robot's finger on top ---------- */
const APP_W = 360;
const APP_H = 580;
function bench() {
  const place = h('div.bench-app');
  const text = h('pre.bench-code', { 'aria-hidden': 'true' });
  const lines = h('b.bench-n', { 'aria-hidden': 'true' });
  const tip = h('i.robot', { hidden: true });
  const inner = h('div.bench-in.idle', { style: { width: `${APP_W}px`, height: `${APP_H}px` } }, place, h('i.bench-think'), text, lines, tip);
  const el = h('div.bench', inner);
  const fit = () => { inner.style.transform = `translate(-50%, -50%) scale(${Math.min(1, el.clientWidth / APP_W, el.clientHeight / APP_H) || .5})`; };
  new ResizeObserver(fit).observe(el);
  return {
    el, place, fit,
    code(all) {
      const from = all.search(/<!doctype|<html|<edit>/i);
      if (from < 0) return;
      const rows = all.slice(from).split('\n');
      inner.classList.remove('idle');
      el.classList.add('writing');
      text.textContent = rows.slice(-27).join('\n');
      lines.textContent = `${rows.length} lines`;
    },
    open() { el.classList.remove('writing'); inner.classList.remove('idle'); },
    finger(x, y, tap) {
      tip.hidden = x === null || x === undefined;
      if (tip.hidden) return;
      tip.style.transform = `translate(${x}px, ${y}px)`;
      tip.classList.toggle('tap', tap);
    },
  };
}

/* ---------- the loop: write, open, test, and back again with the error ---------- */
function loop() {
  const stops = [['write', 4, 'Write'], ['open', 126, 'Open'], ['test', 248, 'Test']];
  const el = svg(`<svg class="loop" viewBox="0 0 340 64" aria-hidden="true">
    <path class="loop-back" d="M292 37v7a15 15 0 0 1-15 15H63a15 15 0 0 1-15-15v-7"/><path class="loop-way" d="M92 19h34M214 19h34"/><path class="loop-tip" d="m41 45 7-8 7 8"/>
    ${stops.map(([id, x, name]) => `<g data-at="${id}"><rect x="${x}" y="2" width="88" height="34" rx="17"/><text x="${x + 44}" y="24.5">${name}</text></g>`).join('')}
    <g class="loop-dot"><circle r="11"/><path d="M0-5v5.5M0 4.5v.2"/></g></svg>`);
  const way = el.querySelector('.loop-back');
  const dot = el.querySelector('.loop-dot');
  return {
    el,
    at(name) { el.dataset.now = name; },
    back() {
      el.dataset.now = 'back';
      const long = way.getTotalLength?.() || 0;
      if (!long || matchMedia('(prefers-reduced-motion: reduce)').matches) return wait(300);
      dot.classList.add('on');
      return new Promise(ok => tween(1300, t => { const p = way.getPointAtLength(long * t); dot.setAttribute('transform', `translate(${p.x} ${p.y})`); }, () => { dot.classList.remove('on'); ok(); }, ease.inOut));
    },
  };
}
