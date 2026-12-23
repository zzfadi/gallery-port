// Round 3 of "Build version 1": say what you want, read the plan back, watch it get written, tested and repaired,
// try it, change something with a comment, and put it on this phone's home screen. Claude does the work, or practice mode.
import { h, svg, wait, uid, inkOn, tween } from '../util.js';
import { icon } from '../icons.js';
import { testApp, OPENS, FITS } from './harness.js';
import { connect, trouble } from './claude.js';
import { practice } from './practice.js';
import { ear } from './voice.js';

const IDEAS = [
  ['Pick what we eat', 'An app that picks what we eat tonight. I put in the dishes we like, it gives me one.'],
  ['Count my water', 'It counts my glasses of water. My goal is 8 a day.'],
  ['Split a bill', 'It splits a restaurant bill. I put in the total, the people and the tip, and it says what each one pays.'],
  ['Focus timer', 'A focus timer for 25 minutes of work.'],
  ['Learn Spanish', 'Flashcards to learn my first Spanish words.'],
  ['Packing list', 'A packing list for a weekend trip, so I stop forgetting my charger.'],
];
const ICONS = ['✨', '🍜', '💧', '⏳', '🎲', '🧾', '🌶️', '🧳', '💪', '📖', '🎧', '🚀'];
const COLORS = ['#FFB703', '#FF5D3A', '#FF7AB6', '#8A5CF6', '#2F6BFF', '#17B890', '#B8F25C', '#14161F'];
const REST = Symbol('go on in practice mode');

/**
 * Resolves to { app, found }: what is on the home screen now, and how many mistakes the robot found in version 1.
 * `round` stands above every title. `signal` says that the person has left: then nothing resolves any more.
 */
export async function ownApp(ctx, t, b, round, signal) {
  const { app, store, sound, env } = ctx;
  const { ask, page } = t;
  const over = () => signal.aborted;
  const me = { words: '', plan: null, answer: '', html: '', version: 1, found: 0, data: null };
  let real = null; // Claude, once we know it is there
  let builder = practice();
  let looking = true;
  const cap = text => h('p.t-cap', text);
  const brief = round.replace(/ of \d$/, ''); // over the bench there is less room
  const isReal = () => builder.kind !== 'practice';
  const writer = () => (isReal() ? 'Claude' : 'The builder');
  /** Waits for the answer, and forever if the person has left in the meantime. */
  const stay = async promise => {
    const value = await promise;
    if (over()) await new Promise(() => {});
    return value;
  };

  /* ---------- who builds ---------- */
  const mode = h('p.t-real');
  function paintMode() {
    if (!mode.isConnected) return;
    const change = (label, to) => h('button.b-link', { type: 'button', onclick: () => { builder = to(); paintMode(); sound.tap(); } }, label);
    mode.replaceChildren(...(isReal()
      ? [builder.kind === 'claude' ? 'Claude writes it, on your own Claude account. ' : 'Claude writes it. ', change('Practice mode', practice)]
      : [looking ? 'Looking for Claude…' : 'Practice mode: six ready-made apps, no AI. The robot that tests them is real. ', real ? change('Use Claude', () => real) : '']));
  }
  connect(app.content.config).catch(() => null).then(found => {
    looking = false;
    if (over()) return;
    if (found) { real = found; if (!me.plan) builder = found; }
    paintMode();
  });

  /** One job for the builder. If it fails, say so, and try again or go on in practice mode. `show` puts the card back. */
  async function job(run, show) {
    for (;;) {
      try { return await stay(run({ signal })); } catch (err) {
        if (over()) await stay();
        const wrong = trouble(err) || { text: 'It was stopped.' };
        console.warn('The builder stopped:', err);
        if (wrong.gone) { real = null; builder = practice(); app.toast(wrong.text); throw REST; }
        sound.wrong();
        if (!await stay(ask('stuck', [h('h3', 'It stopped'), h('p', wrong.text)], [['Try again', 'enter', 'main', true], ['Practice mode', 'p', '', false]]))) { builder = practice(); throw REST; }
        show?.();
      }
    }
  }

  /* ---------- what should it do? ---------- */
  function say() {
    const box = h('textarea', { rows: 4, maxlength: 700, 'aria-label': 'Describe your app', placeholder: 'I want an app that…', onblur: () => scrollTo(0, 0) });
    box.value = me.words;
    let voice = null;
    const asked = page('Read it back', (leave, next) => {
      const ready = () => { next.disabled = box.value.trim().length < 6; };
      box.oninput = ready;
      let stopTyping = null;
      const fill = text => {
        stopTyping?.();
        sound.tap();
        if (env.reduced) { box.value = text; ready(); return; }
        stopTyping = tween(420, x => { box.value = text.slice(0, Math.round(text.length * x)); }, ready, x => x);
      };
      const mic = h('button.b-mic', { type: 'button', hidden: true, 'aria-label': 'Say it out loud', 'aria-pressed': 'false' }, svg(icon.mic));
      ear().then(found => {
        if (!found || over()) return;
        voice = found;
        mic.hidden = false;
        const set = on => mic.setAttribute('aria-pressed', String(on));
        mic.onclick = () => {
          if (mic.getAttribute('aria-pressed') === 'true') { voice.stop(); set(false); return; }
          const before = box.value.trim();
          set(true);
          voice.start(
            text => { box.value = `${before} ${text}`.trim().slice(0, 700); ready(); },
            why => { set(false); if (/not.?allowed|not_granted|audio-capture/.test(why || '')) { mic.hidden = true; app.toast('The microphone is not available here. Type it instead.'); } });
        };
      }).catch(() => {});
      ready();
      return h('div.b-ask',
        h('div.t-desk-a', cap(round), h('h2', 'Now your own app'),
          h('p', 'What goes in, and what comes out? One job, from start to end. Say it the way you would tell a friend.'),
          h('div.b-note', box, mic)),
        h('div.t-desk-b', h('div.b-chips', IDEAS.map(([label, text]) => h('button', { type: 'button', onclick: () => fill(text) }, label))), mode));
    });
    paintMode();
    if (!env.touch) box.focus({ preventScroll: true });
    return stay(asked).then(() => { voice?.stop(); me.words = box.value.trim(); });
  }

  /* ---------- the plan. Answers false when somebody wants to say it differently ---------- */
  async function plan() {
    const busy = () => ask('wait', h('p', `${isReal() ? 'Claude is reading' : 'Reading'} what you said.`), []);
    b.clear();
    t.title(round, 'Your own app');
    t.facts([me.words], 'What you said');
    busy();
    const p = await job(o => builder.plan(me.words, o), busy);
    Object.assign(me, { plan: p, answer: '', version: 1, found: 0, data: null });
    const question = p.forgot.options.length > 1 && p.forgot.question;
    const row = (name, items) => (items.length ? [h('dt', name), h('dd', items.join(' · '))] : null);
    sound.tick();
    return stay(page('Build it', (leave, next, foot) => {
      next.disabled = !!question;
      foot.append(t.button('Change my words', 'w', '', () => leave(false)));
      const options = question ? p.forgot.options.map((text, n) => h('button.t-set', { type: 'button', role: 'radio', 'data-key': String(n + 1), 'aria-checked': 'false', onclick: e => {
        me.answer = text;
        options.forEach(o => o.setAttribute('aria-checked', String(o === e.currentTarget)));
        next.disabled = false;
        sound.tick();
      } }, h('i'), h('span', text), t.kbd(String(n + 1)))) : [];
      return h('div.t-desk',
        h('div.t-desk-a', cap(`${round}, the plan`), h('h2', p.name),
          h('div.t-thing', h('dl', row('Goes in', p.in), row('Inside', p.parts), row('Comes out', p.out))),
          p.later?.length ? h('p', h('b', 'On the list for version 2: '), p.later.join(' · ')) : null,
          p.note ? h('p.t-real', p.note) : null),
        question ? h('div.t-sets', { role: 'radiogroup', 'aria-label': question }, h('p.t-cap', 'You didn’t say'), h('h3', question), options) : null);
    })).then(value => value !== false);
  }

  /* ---------- write, open, test, and back with the error ---------- */
  async function make() {
    const did = h('ol.t-thing.t-did');
    const says = h('p');
    const down = () => { t.body.scrollTop = t.body.scrollHeight; };
    const show = (buttons = []) => { const answer = ask('build', [did, says], buttons); down(); return answer; };
    /** One more line in the log. It can still change. */
    const line = (what, came, state) => {
      const out = h('small', came);
      const el = h('li', { 'data-state': state }, h('code', what), out);
      did.append(el);
      down();
      return (text, now) => { out.textContent = text; el.dataset.state = now || ''; down(); };
    };
    const count = html => `${html.split('\n').length} lines`;
    /** The robot opens it and does what the plan says. */
    const test = html => {
      b.clear();
      const rows = new Map();
      const called = name => ({ [OPENS]: 'open it', [FITS]: 'look at its size' }[name] || name);
      return stay(testApp(html, me.plan.checks, {
        place: b.place,
        pace: env.reduced ? .2 : 1,
        stopped: over,
        on: {
          finger: env.reduced ? null : b.finger,
          start: name => rows.set(name, line(called(name), 'testing…')),
          result: r => {
            (rows.get(r.name) || line(called(r.name), ''))(r.ok ? 'fine' : r.why, r.ok ? 'yes' : 'no');
            r.ok ? sound.tick() : sound.buzz();
          },
        },
      }));
    };
    const total = me.plan.checks.length + 2;

    const { plan: p } = me;
    t.title(`${brief}, version 1`, p.name);
    t.facts([['Goes in', p.in], ['Inside', p.parts], ['Comes out', p.out], [p.forgot.question, me.answer ? [me.answer] : []]]
      .filter(x => x[1].length).map(([name, items]) => `${name}${/\?$/.test(name) ? '' : ':'} ${items.join(' · ')}`), 'The plan');
    b.clear();
    show();
    let wrote = line('write version 1', isReal() ? 'Claude is writing' : 'writing');
    let html = await job(o => builder.write(me.plan, me.answer, { ...o, onText: b.code }, me.words), show);
    wrote(count(html), 'yes');
    let results = await test(html);
    for (let tries = 0; tries < 2 && results.some(r => !r.ok); tries++) {
      const failed = results.filter(r => !r.ok);
      me.found += failed.length;
      sound.wrong();
      line('send the error back', `${failed.length} of ${total} failed`);
      wrote = line(`write version ${me.version + 1}`, isReal() ? 'Claude is writing' : 'writing');
      if (!env.reduced) await stay(wait(700));
      const fixed = await job(o => builder.repair(html, failed, { ...o, onText: b.code }), show);
      html = fixed.html;
      me.version++;
      t.title(`${brief}, version ${me.version}`, me.plan.name);
      wrote(fixed.say || 'Something has changed', 'yes');
      results = await test(html);
    }
    me.html = html;
    const passed = results.every(r => r.ok);
    says.textContent = !passed ? 'Two repairs, and something still fails. Use it as it is, or say it another way.'
      : me.version > 1 ? `Version ${me.version} passed everything. You never had to look for that mistake.` : `All ${total} checks passed.`;
    if (passed) sound.right();
    b.finger(null);
    while (await stay(show([['Try it', 'enter', 'main', false], ['See the code', 'c', '', true]]))) {
      await stay(page('Back', [cap(`${me.plan.name}, version ${me.version}`), h('h2', count(html)), h('pre.t-thing.b-code', { 'data-scroll': '', tabindex: 0 }, html)]));
    }
  }

  /* ---------- a real case, and one change ---------- */
  async function tryIt() {
    let says = 'Try it with a real case from your week. Then ask for one change.';
    let chips = me.plan.next || [];
    for (;;) {
      t.title(`${brief}, version ${me.version}`, me.plan.name);
      me.data = null; // a new version starts clean, so a change to the starting list can be seen
      b.open(me.html, { title: me.plan.name, onSave: d => { me.data = d; } });
      const input = h('input', { type: 'text', maxlength: 300, 'aria-label': 'Comment on the app', placeholder: 'What should change?', autocomplete: 'off', onblur: () => scrollTo(0, 0) });
      const comment = await stay(new Promise(done => {
        ask('try', [h('p', says),
          h('form.b-comment', { onsubmit: e => { e.preventDefault(); if (input.value.trim()) done(input.value.trim()); } }, input, h('button.b-send', { 'aria-label': 'Send the comment' }, svg(icon.up))),
          h('div.b-chips', chips.map(text => h('button', { type: 'button', onclick: () => done(text) }, text)))],
        [['Keep it', 'k', 'main', '']]).then(done);
      }));
      if (!comment) return;
      chips = chips.filter(x => x !== comment);
      says = await change(comment);
    }
  }

  /** Makes one change, and runs the same checks again. Whatever breaks goes back once. Resolves to what to say about it. */
  async function change(comment) {
    const busy = text => ask('wait', [h('p.t-cap', `“${comment}”`), h('p', text)], []);
    busy(`${writer()} is changing it.`);
    let out;
    try { out = await stay(builder.change(me.html, comment, { signal })); } catch (err) { out = { no: (trouble(err)?.text || 'It was stopped.').replace(/, or go on in practice mode/, '') }; }
    if (over()) await stay();
    if (out.no) { sound.wrong(); return out.no; }
    const checks = out.checks || me.plan.checks;
    const test = html => { b.clear(); return stay(testApp(html, checks, { place: b.place, pace: .3, stopped: over })); };
    const good = list => list.filter(r => r.ok).length;
    busy('The robot runs the same checks again.');
    let results = await test(out.html);
    if (results.some(r => !r.ok)) {
      busy(`That broke something. The error goes back to ${isReal() ? 'Claude' : 'the builder'}.`);
      const fixed = await stay(builder.repair(out.html, results.filter(r => !r.ok), { signal }).catch(() => null));
      const again = fixed && await test(fixed.html);
      if (again && good(again) >= good(results)) { out.html = fixed.html; results = again; }
    }
    me.html = out.html;
    me.version++;
    me.plan = { ...me.plan, checks, name: out.name || me.plan.name, color: out.color || me.plan.color };
    const all = good(results) === results.length;
    sound[all ? 'right' : 'wrong']();
    return `${out.say || 'Done.'} ${good(results)} of ${results.length} checks ${all ? 'still pass' : 'pass'}.`;
  }

  /* ---------- on the home screen ---------- */
  async function keep() {
    let { icon: mark, color } = me.plan;
    color = color.toUpperCase();
    const name = h('input', { type: 'text', maxlength: 16, 'aria-label': 'Name', autocomplete: 'off', onblur: () => scrollTo(0, 0) });
    name.value = me.plan.name.slice(0, 16);
    const face = h('span.icon-i');
    const paint = () => { face.textContent = mark; Object.assign(face.style, { background: color, color: inkOn(color) }); };
    const choice = (label, list, now, draw, set) => {
      const all = list.map(v => h('button', { type: 'button', role: 'radio', 'aria-label': v, 'aria-checked': String(v === now), onclick: e => { set(v); all.forEach(x => x.setAttribute('aria-checked', String(x === e.currentTarget))); paint(); sound.tick(); } }, draw(v)));
      return h('div.b-pick', { role: 'radiogroup', 'aria-label': label }, all);
    };
    paint();
    await stay(page('Put it on the home screen', [cap(round), h('h2', 'A name and an icon'),
      h('div.b-face', face, name),
      choice('Icon', [...new Set([mark, ...ICONS])].slice(0, 12), mark, v => v, v => { mark = v; }),
      choice('Color', [...new Set([color, ...COLORS])].slice(0, 8), color, v => h('i', { style: { background: v } }), v => { color = v; })]));
    const made = { id: uid(), name: name.value.trim() || me.plan.name, icon: mark, color, html: me.html, data: me.data, at: Date.now(), by: builder.kind };
    store.addApp(made);
    b.clear();
    return made;
  }

  for (let ready = false; ;) {
    if (!ready) await say();
    ready = true;
    try {
      ready = await plan();
      if (!ready) continue;
      await make();
      break;
    } catch (err) { if (err !== REST) throw err; } // the same words again, in practice mode
  }
  await tryIt();
  return { app: await keep(), found: me.found };
}
