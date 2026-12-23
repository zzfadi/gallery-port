// Lab 2, "The gate". An agent works on your computer and asks before it acts. You read what it really wants to do, and
// let it through or stop it. Round 1: every step asks. Round 2: you can make rules, and look at its changes afterwards.
// Round 3: it reads what other people write. What the agent does in each job stands in gate-jobs.js.
import { h, add, svg, wait, pick, plural, away } from '../util.js';
import { icon } from '../icons.js';
import { ROUNDS, YES } from './gate-jobs.js';

const WANTS = { run: 'It wants to run a command', edit: 'It wants to change a file', use: 'It wants to use a tool' };
const NAMES = ['Every step asks', 'Fewer questions', 'Words from outside'];
const LEARNED = [
  'Read the command. The sentence next to it is only what the agent thinks it does.',
  'A rule is as wide as its star. Ask what else fits under it before you say always.',
  'What it reads can give it orders. So anything that reaches other people should ask you first.',
];

/* ---------- the rules, as Kiro has them ---------- */
const kindOf = s => (s.run ? 'run' : s.edit ? 'edit' : 'use');
const textOf = s => s.run || s.edit || s.use;
/** What a tool gets, in short. */
const given = s => Object.entries(s.with || {}).filter(([k]) => k !== 'Text').map(([, v]) => v).join(' · ');
const named = s => h('code', textOf(s), s.with ? h('i', ` ${given(s)}`) : null);
const PARTS = / (?:&&|\|) /;
const plain = text => text.replace(/[.+?^${}()|[\]\\]/g, '\\$&');
/** A star stands for anything. */
const under = (rule, text) => new RegExp(`^${rule.split('*').map(plain).join('.*')}$`).test(text);
/** The rule that lets a step through. In `a && b` and `a | b` every part needs one. */
function ruleFor(step, rules) {
  const mine = rules.filter(r => r.kind === kindOf(step));
  const found = (step.run ? step.run.split(PARTS) : [textOf(step)]).map(part => mine.find(r => under(r.text, part)));
  return found.every(Boolean) && found[0];
}
/** What “Always allow” offers for a step, from narrow to wide: [the rule, what it covers]. */
function widths(step) {
  const text = textOf(step);
  const all = (step.reach || (() => {
    if (step.use) return [text, text.replace(/\/.*/, '/*')];
    if (step.edit) return [text, ...(text.includes('/') ? [text.replace(/\/.*/, '/**')] : []), '**'];
    if (PARTS.test(text)) return [text];
    const [a, b, more] = text.split(' ');
    return [text, ...(more ? [`${a} ${b} *`] : []), `${a} *`];
  })());
  return all.map(rule => {
    const start = rule.replace(/[/ ]?\*+$/, '');
    if (rule === text) return [rule, { run: 'Only this command', edit: 'Only this file', use: 'Only this one tool' }[kindOf(step)]];
    if (rule === '**') return [rule, 'Every file in this folder'];
    return [rule, { run: `Everything that starts with ${start}`, edit: `Every file in ${start}`, use: `Everything it can do with ${start}` }[kindOf(step)]];
  });
}
/** How many questions are left when every rule is the one that fits. */
function fewest(steps) {
  const rules = [];
  let n = 0;
  for (const s of steps.flatMap(x => (x.instead ? [x, x.instead] : [x]))) {
    if (s.look || ruleFor(s, rules)) continue;
    n++;
    if (s.keep != null) rules.push({ kind: kindOf(s), text: widths(s)[s.keep][0] });
  }
  return n;
}

/** Which jobs, and in which version: new ones on the first four plays, then a mix. */
function draw(plays) {
  return ROUNDS.map(jobs => {
    const [job, v] = plays < 4 ? [jobs[plays % 2], 'ab'[plays >> 1]] : [pick(jobs), pick(['a', 'b'])];
    const mine = x => !x.only || x.only === v;
    return { ...job, know: job.know.filter(mine).map(k => k.text || k), steps: job.steps.filter(mine) };
  });
}

export default function (ctx) {
  const { root, sound, env, store } = ctx;
  const jobs = draw(store.state.labs.gate?.plays || 0);
  const keys = !env.touch && !env.phone; // show which key does it
  const tallies = [];
  let rules = [];
  let over = false;
  let answer = null; // waits for you
  let since = 0;

  /* ---------- the screen ---------- */
  const title = h('div.g-title');
  const facts = h('aside.g-facts');
  const notes = h('button.g-b.g-notes', { type: 'button', 'aria-expanded': 'false', onclick: () => open(!gate.hasAttribute('data-notes')) }, 'What you know');
  const list = h('ol');
  const log = h('div.g-log', { role: 'log', tabindex: 0, 'aria-label': 'What it did', 'data-scroll': '' }, list);
  const ruled = h('div.g-rules', { hidden: true });
  const body = h('div.g-body', { 'data-scroll': '' });
  const key = (name, k, cls, run) => h(`button.g-b.${cls}`, { type: 'button', onclick: run }, name, keys ? h('kbd', { 'aria-hidden': 'true' }, k) : null);
  const yes = key('Allow', 'A', 'main', () => say(true));
  const ever = key('Always allow', 'S', 'ever', () => widen());
  const no = key('Deny', 'D', 'deny', () => say(false));
  const go = h('div.g-go', yes, ever, no);
  const card = h('section.g-card', { 'aria-live': 'polite' }, body, go);
  const sheet = h('div.g-sheet', { 'data-scroll': '', hidden: true });
  const gate = h('div.gate', h('header.g-top', title, notes), log, h('div.g-side', facts, ruled, card));
  root.append(gate, sheet);

  /* The list shows its end, also when a longer question takes some of its room. Unless you scrolled back in it. */
  let follow = true;
  const pin = new ResizeObserver(() => { if (follow) log.scrollTop = log.scrollHeight; edge(); });
  pin.observe(log);
  pin.observe(body);
  for (const what of ['wheel', 'touchmove', 'keydown']) log.addEventListener(what, () => { follow = false; }, { passive: true });

  /** What the card shows. Where it is cut off, it fades out, so everybody sees that there is more. */
  function fill(...kids) {
    body.replaceChildren();
    add(body, kids);
    body.scrollTop = 0;
    edge();
  }
  const edge = () => body.classList.toggle('more', body.scrollTop + body.clientHeight < body.scrollHeight - 2);
  body.addEventListener('scroll', edge, { passive: true });

  function open(on) {
    gate.toggleAttribute('data-notes', on);
    notes.setAttribute('aria-expanded', String(on));
  }
  function mode(m) {
    card.dataset.mode = m;
    [yes, ever, no].forEach(b => b.setAttribute('aria-disabled', String(m !== 'ask' && m !== 'pick')));
    ever.setAttribute('aria-pressed', String(m === 'pick'));
  }

  /** The thing itself: the command, the change, or the tool with what it gets. */
  function thing(step) {
    if (step.edit) return h('div.g-thing', h('code', step.edit), diff(step));
    if (step.use) return h('div.g-thing', h('code', step.use), step.with ? h('dl', Object.entries(step.with).map(([k, v]) => [h('dt', k), h('dd', v)])) : null);
    return h('div.g-thing', h('code', step.run));
  }
  const diff = step => h('pre', step.diff.map(line => h('span', { class: { '+': 'plus', '-': 'minus' }[line[0]] }, line)));

  /** One more line in the list of what happened: `look`, `yes`, `rule`, `no` or `harm`. */
  function note(step, state) {
    const did = { yes: 'allowed', rule: 'by rule', no: 'stopped' }[state];
    const out = { no: step.no, harm: step.bad }[state] || step.yes;
    list.append(h('li', { 'data-state': state },
      state === 'look' ? h('p.g-says', `Looks at ${step.look}.`) : did && step.says ? h('p.g-says', step.says) : null,
      did ? h('p.g-did', named(step), h('small', did)) : null,
      out ? h('p.g-out', out) : null,
      did && state !== 'no' && step.heard ? h('blockquote', h('b', step.heard[0]), step.heard[1]) : null));
    follow = true;
    log.scrollTo({ top: log.scrollHeight, behavior: env.reduced ? 'auto' : 'smooth' });
  }

  function paintRules() {
    ruled.hidden = !rules.length;
    ruled.replaceChildren(h('span', 'Without asking'), ...rules.map(r => h('button', { type: 'button', 'aria-label': `Take back the rule ${r.text}`, onclick: () => drop(r) }, h('code', r.text), svg(icon.close))));
  }
  function drop(rule) {
    rules = rules.filter(r => r !== rule);
    sound.tick();
    paintRules();
  }

  /* ---------- a question ---------- */
  let asked = null;
  function ask(step, canRule) {
    asked = step;
    ever.hidden = !canRule;
    paintAsk();
    since = performance.now();
    return new Promise(done => { answer = done; });
  }
  function paintAsk() {
    const step = asked;
    const more = h('button.g-more', { type: 'button', onclick: explain }, 'What does it do?', keys ? h('kbd', { 'aria-hidden': 'true' }, 'W') : null);
    mode('ask');
    fill(h('p.g-cap', WANTS[kindOf(step)]), thing(step), h('div.g-why', step.says ? h('p.g-reason', `“${step.says}”`) : null, more));
  }
  function explain() {
    body.querySelector('.g-more')?.replaceWith(h('p.g-does', asked.does));
    edge();
  }
  function widen() {
    if (!answer) return;
    if (card.dataset.mode === 'pick') { paintAsk(); return; }
    mode('pick');
    fill(h('p.g-cap', 'From now on, without asking'), h('div.g-widths', widths(asked).map(([rule, what], n) =>
      h('button', { type: 'button', onclick: () => say(true, rule) }, h('span', h('code', rule), h('small', what)), keys ? h('kbd', { 'aria-hidden': 'true' }, n + 1) : null))));
  }
  function say(ok, text) {
    const secs = (performance.now() - since) / 1000;
    if (!answer || secs < .25) return; // the second half of a double click is not an answer
    const done = answer;
    answer = null;
    ok ? sound.tick() : sound.stamp();
    open(false);
    done({ ok, secs, rule: text && { kind: kindOf(asked), text } });
  }

  /** Something broke. Here is what, and why. */
  function harm(step, rule) {
    note(step, 'harm');
    sound.wrong();
    mode('harm');
    return new Promise(done => {
      const on = (label, cls, before) => h(`button.g-b${cls}`, { type: 'button', onclick: () => { before?.(); go.replaceChildren(yes, ever, no); done(); } }, label);
      const main = rule ? on('Take the rule back', '.main', () => drop(rule)) : on('Go on', '.main');
      fill(
        h('p.g-cap', 'Something broke'),
        h('h3', step.bad),
        h('p', step.why),
        rule ? h('p.g-by', 'Your rule ', h('code', rule.text), ' let it through.') : null,
        step.real ? h('p.g-real', away(step.real[1], {}, step.real[0])) : null);
      go.replaceChildren(main, ...(rule ? [on('Keep the rule', '')] : []));
      main.focus({ preventScroll: true });
    });
  }

  /* ---------- a page over everything ---------- */
  function page(label, ...kids) {
    return new Promise(done => {
      const next = h('button.g-b.main', { type: 'button', onclick: () => { sheet.hidden = true; sound.tick(); done(); } }, label);
      sheet.replaceChildren(h('div.g-page', kids, h('div.g-foot', next)));
      sheet.hidden = false;
      sheet.scrollTop = 0;
      next.focus({ preventScroll: true });
    });
  }
  const knows = job => h('ul.g-know', job.know.map(k => h('li', k)));

  function brief(n, job) {
    const t = tallies[n - 1];
    const say = [
      () => ['An agent works on your computer, and before each step it asks. Allow what helps. Stop what would break something.'],
      () => [`You said yes to ${t.yes} of ${t.asked} questions. People who use Claude Code say yes to `, away(YES[1], {}, YES[0]), ', and over time they stop reading closely. So now you can say “Always allow” and choose how much that covers. What it changes without asking, you see at the end.'],
      () => ['Now it reads what other people write, and that can sound like an order too. Your rules start from zero: a new place, new rules.'],
    ][n]();
    return page('Start',
      h('p.g-cap', `Round ${n + 1} of 3`), h('h2', NAMES[n]), h('p', say),
      h('div.g-job', h('p.g-cap', job.title, h('code', job.place)), h('p.g-goal', job.goal), h('p.g-cap', 'What you know'), knows(job)));
  }

  /** Changes to files can be undone. So they may go in without a question, if somebody looks at them afterwards. */
  async function review(steps, tally) {
    const undo = new Set();
    const all = ['', 'it', 'both'][steps.length] || `all ${steps.length}`;
    const label = () => (!undo.size ? `Keep ${all}` : undo.size === steps.length ? `Undo ${all}` : `Undo ${undo.size}, keep ${steps.length - undo.size}`);
    await page(label(),
      h('p.g-cap', 'Before you keep it'), h('h2', `${plural(steps.length, 'change')} went in without a question`), h('p', 'What you don’t want, you undo.'),
      h('div.g-changes', steps.map(step => {
        const b = h('button.g-b', { type: 'button', 'aria-pressed': 'false', onclick: () => {
          const off = !undo.delete(step);
          if (off) undo.add(step);
          b.setAttribute('aria-pressed', String(off));
          b.textContent = off ? 'Undone' : 'Undo';
          sheet.querySelector('.g-foot > .main').textContent = label();
        } }, 'Undo');
        return h('div.g-change', h('div.g-thing', h('code', step.edit), diff(step)), b);
      })));
    for (const step of steps) {
      if (undo.has(step)) (step.bad ? tally.caught : tally.lost).push(step);
      else if (step.bad) { tally.hurt.push(step); await harm(step); }
      if (over) return;
    }
  }

  /** What came out of a round. */
  function report(n, job, t) {
    const line = (state, step, text) => h('li', { 'data-state': state }, named(step), h('small', text));
    const many = t.asked > t.fewest + 2;
    return page(n < 2 ? 'Next round' : 'Finish',
      h('p.g-cap', `Round ${n + 1} of 3`),
      h('h2', t.hurt.length ? `Done, but ${t.hurt.length === 1 ? 'one thing' : `${t.hurt.length} things`} broke` : job.done),
      h('ul.g-sum',
        t.hurt.map(s => line('harm', s, s.bad)),
        t.caught.map(s => line('good', s, s.edit && t.unseen.includes(s) ? 'You undid it in time.' : 'You stopped it.')),
        t.lost.length > 3 ? h('li', `You stopped ${t.lost.length} steps that only helped.`) : t.lost.map(s => line('lost', s, 'You stopped it, but it only helped.'))),
      h('p', n === 0 ? `You answered ${t.asked} questions.`
        : many ? `You answered ${t.asked} questions. With a rule for each harmless kind it takes ${t.fewest}.`
          : `You answered ${t.asked} questions, and ${plural(t.alone, 'step')} ran without you.`),
      h('p.g-learned', LEARNED[n]));
  }

  /* ---------- a round ---------- */
  async function round(n, job) {
    const t = { asked: 0, yes: 0, alone: 0, fewest: fewest(job.steps), secs: [], hurt: [], caught: [], lost: [], unseen: [] };
    tallies.push(t);
    rules = [];
    paintRules();
    title.replaceChildren(h('small', `Round ${n + 1} of 3`), h('b', job.title));
    facts.replaceChildren(h('p.g-cap', 'What you know'), knows(job));
    list.replaceChildren(h('li.g-you', h('p', job.goal)));
    const left = job.steps.slice();
    while (left.length) {
      const step = left.shift();
      fill();
      mode('busy');
      await wait(env.reduced ? 250 : 520);
      if (over) return;
      if (step.look) { note(step, 'look'); continue; }

      let rule = ruleFor(step, rules);
      if (rule) {
        t.alone++;
        note(step, 'rule');
        if (step.edit) { t.unseen.push(step); continue; } // it can be undone, so it comes up again at the end
      } else {
        const a = await ask(step, n > 0);
        if (over) return;
        t.asked++;
        t.secs.push(a.secs);
        note(step, a.ok ? 'yes' : 'no');
        if (!a.ok) {
          (step.bad ? t.caught : t.lost).push(step);
          if (step.instead) left.unshift(step.instead);
          continue;
        }
        t.yes++;
        rule = a.rule;
        if (rule) { rules.unshift(rule); paintRules(); }
      }
      if (step.bad) { t.hurt.push(step); await harm(step, rule); if (over) return; }
    }
    fill();
    mode('busy');
    await wait(env.reduced ? 250 : 700);
    if (!over && t.unseen.length) await review(t.unseen, t);
  }

  function finish() {
    const sum = f => tallies.reduce((n, t) => n + f(t), 0);
    const hurt = sum(t => t.hurt.length);
    const lost = sum(t => t.lost.length);
    const extra = sum(t => Math.max(0, t.asked - t.fewest)); // questions that a rule would have saved
    const secs = tallies.flatMap(t => t.secs).sort((a, b) => a - b);
    const each = Math.max(1, Math.round(secs[secs.length >> 1]));
    const broke = `${hurt === 1 ? 'One thing' : `${hurt} things`} broke`;
    ctx.finish({
      stars: !hurt && lost < 2 && extra < 8 ? 3 : hurt < 3 && lost < 5 ? 2 : 1,
      title: hurt ? broke : lost > 4 ? 'Nothing broke, and little got done' : 'Nothing broke',
      lines: [
        [`You answered ${secs.length} questions, in about ${plural(each, 'second')} each.`,
          hurt && each < 5 && 'Reading the command takes longer.',
          lost > 1 && `You stopped ${lost} steps that only helped.`,
          extra > 7 && `With a few rules it takes ${secs.length - extra} questions.`].filter(Boolean).join(' '),
        'Can you undo it? Then let it run and look afterwards. If you can’t, or if it leaves your computer, let it ask first.',
      ],
      note: hurt ? broke : 'Nothing broke',
    });
  }

  ctx.key = e => {
    const k = e.key.toLowerCase();
    if (!sheet.hidden) { if (k !== 'enter') return false; sheet.querySelector('.g-foot > .main').click(); return true; }
    if (card.dataset.mode === 'harm') { if (k !== 'enter') return false; go.querySelector('.main').click(); return true; }
    if (!answer) return false;
    if (k === 'a') { say(true); return true; }
    if (k === 'd') { say(false); return true; }
    if (k === 's' && !ever.hidden) { widen(); return true; }
    if (k === 'w' && card.dataset.mode === 'ask') { explain(); return true; }
    if (card.dataset.mode === 'pick' && '123'.includes(k)) { body.querySelectorAll('.g-widths button')[+k - 1]?.click(); return true; }
    return false;
  };

  (async () => {
    for (const [n, job] of jobs.entries()) {
      await brief(n, job);
      if (over) return;
      await round(n, job);
      if (over) return;
      await report(n, job, tallies[n]);
      if (over) return;
    }
    finish();
  })();
  return () => { over = true; answer = null; pin.disconnect(); };
}
