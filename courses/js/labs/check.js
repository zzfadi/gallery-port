// Lab 4, "Accept or reject". An AI reads what comes in and fills in what follows from it. You decide what goes out.
// Round 1: one page, six lines. Show it what gives a mistake away, and choose what it should remember.
// Round 2: three pages, twelve lines, and time for five. What it remembers is at work now, the good notes and the bad ones.
// Round 3: thirty a week without you. Which ones wait for you? What comes in stands in check-jobs.js.
import { h, pick, plural, shuffle, away } from '../util.js';
import { tool } from './tool.js';
import { SETS, FINE } from './check-jobs.js';

const NAMES = ['Read every line', 'More than you can check', 'While you do something else'];
const LEARNED = [
  'How sure it sounds tells you little. Ask how it knows: did it read this, work it out, or fill it in?',
  'You can’t check everything. So check what it had to guess, and what costs most when it’s wrong.',
  'Let it wait when a mistake would hurt, when something doesn’t match, or when it was never there. “Less than 90% sure” mostly stops what was right.',
];
const TIME = [5, 10]; // how many lines you can check in round 2, and how many of thirty in a week
const WAYS = ['good', 'none', 'wide'];

export default function (ctx) {
  const { sound, store } = ctx;
  const plays = store.state.labs.check?.plays || 0;
  let over = false;

  const paper = h('div.c-paper', { 'data-scroll': '', tabindex: 0, 'aria-label': 'What came in' });
  const t = tool(ctx, paper);
  const { ask, page } = t;
  const sum = {
    set: SETS[plays] ? plays : pick([...SETS.keys()]),
    notes: [], // what you made it remember: the note's id, and which of the three ways
    wrong: [], // how sure it was of every mistake that it made
    slips: 0, // mistakes that went out
    lost: 0, // right lines that you sent back
    ...t.kept,
  };
  const set = SETS[sum.set];
  const kept = new Map(sum.notes);
  const GO_ON = [['Go on', 'enter', 'main']];
  const real = l => (l.real ? h('p.t-real', away(l.real[1], {}, l.real[0])) : null);
  const say = l => `“${set.notes[l.note][kept.get(l.note)]}”`;

  /* ---------- the page it read ---------- */
  function show(from, line) {
    paper.replaceChildren(h('div.c-page', { class: set.call ? 'c-page call' : 'c-page' }, from.rows.map(([id, a, b]) =>
      h('div.c-row', { 'data-row': id, class: a ? 'c-row' : 'c-row aside' }, a && h('span', a), b && h(set.call ? 'span' : 'b', b)))));
    t.facts(from.know);
    light([line.at], 'mark');
  }
  /** Mark rows, and scroll to the first of them. */
  function light(ids, cls) {
    const rows = [...paper.querySelectorAll('.c-row')].filter(r => ids.includes(r.dataset.row));
    rows.forEach(r => r.classList.add(cls));
    if (rows[0]) paper.scrollTop = rows[0].offsetTop - (paper.clientHeight - rows[0].offsetHeight) / 2;
  }
  /** Wait until somebody taps a row. */
  const tapped = () => new Promise(done => {
    paper.classList.add('pick');
    for (const row of paper.querySelectorAll('.c-row')) {
      row.tabIndex = 0;
      row.setAttribute('role', 'button');
      row.onclick = () => done(row.dataset.row);
      row.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); done(row.dataset.row); } };
    }
  });
  function calm() {
    paper.classList.remove('pick');
    for (const row of paper.querySelectorAll('.c-row')) {
      row.removeAttribute('tabindex');
      row.removeAttribute('role');
      row.onclick = row.onkeydown = null;
    }
  }

  /* ---------- one line ---------- */
  const how = l => (l.yours ? `by your note: ${say(l)}` : l.how ? l.how.join(' ').trim() : set.read);

  /** What gives it away? Two wrong answers, and it is shown to you. */
  async function point(l) {
    let hint = 'Tap the line that tells you.';
    for (let tries = 0; ; tries++) {
      const id = await Promise.race([tapped(), ask('point', [
        h('p.t-cap', `Rejected: ${l.value}`), h('h3', 'What gives it away?'), h('p', hint),
      ], [[set.absent, 'n', '', ''], ['Back', 'b', 'less', 'back']])]);
      calm();
      if (id === 'back' || l.ok) return id;
      if (id ? l.proof?.includes(id) : !l.at) return id;
      sound.wrong();
      if (tries) return id;
      hint = id ? 'That line doesn’t tell you. Look once more.' : 'Something there does tell you. Look once more.';
    }
  }

  /** You choose what it should remember. It says nothing about which one is good: that shows in the next round. */
  async function teach(l) {
    kept.set(l.note, await t.choose('teach', [
      h('p.t-cap', `Fixed: ${l.fix}`), h('p.c-why', l.why), h('h3', 'What should it remember?'),
    ], shuffle([0, 1, 2]).map(n => [set.notes[l.note][n], n])));
    sound.tick();
  }

  /** You decide about one line. In round 1 a mistake shows at once what it does. */
  async function judge(l, first) {
    for (;;) {
      const yes = await ask('ask', [h('p.t-cap', l.field), h('h3.c-value', l.value), h('p.c-sure', h('b', `${l.sure}% sure`), `, ${how(l)}`)],
        [['Accept', 'a', 'main', true], ['Reject', 'r', '', false]]);
      if (over) return;
      if (yes) {
        l.state = 'yes';
        sound.tick();
        if (!first || l.ok) return;
        sound.wrong();
        light(l.proof || [], 'tells');
        await ask('harm', [h('p.t-cap', 'It went out like this'), h('h3', l.harm), h('p', l.why), real(l)], GO_ON);
      } else {
        sound.stamp();
        const id = await point(l);
        if (over) return;
        if (id === 'back') continue;
        l.state = l.ok ? 'back' : 'fixed';
        light(l.ok ? [l.at] : l.proof || [], 'tells');
        if (l.ok) await ask('told', [h('p.t-cap', 'It was right'), h('h3', l.value), h('p', l.ok)], GO_ON);
        else if (!first) await ask('told', [h('p.t-cap', 'Fixed'), h('h3', l.fix), h('p', l.why)], GO_ON);
      }
      if (!over && first && l.note) await teach(l);
      return;
    }
  }

  /* ---------- round 1 ---------- */
  const line = (state, name, ...text) => h('li', { 'data-state': state }, h('b', name), h('small', text));
  const named = l => `${l.field}: ${l.value}`;
  const range = list => { const s = list.map(l => l.sure).sort((a, b) => a - b); return s[0] === s.at(-1) ? `${s[0]}%` : `${s[0]} to ${s.at(-1)}%`; };

  /** What a round adds to the sum. */
  function count(wrong, out, back) {
    sum.wrong.push(...wrong.map(l => l.sure));
    sum.slips += out.length;
    sum.lost += back.length;
  }

  async function one() {
    const from = set.one;
    const lines = from.lines.map(l => ({ ...l }));
    await page('Start', [
      h('p.t-cap', 'Round 1 of 3'), h('h2', NAMES[0]), h('p', set.intro),
      h('div.t-job', h('p.t-cap', set.title), h('p.t-goal', from.name), h('p.t-cap', 'What you know'), t.know(from.know))]);
    for (const [n, l] of lines.entries()) {
      if (over) return;
      t.title(`Round 1, line ${n + 1} of ${lines.length}`, from.name);
      show(from, l);
      await judge(l, true);
    }
    if (over) return;
    const bad = lines.filter(l => l.fix);
    const out = bad.filter(l => l.state === 'yes');
    const back = lines.filter(l => l.state === 'back');
    const doubt = lines.filter(l => l.ok).sort((a, b) => a.sure - b.sure)[0];
    sum.notes = [...kept];
    count(bad, out, back);
    await page('Next round', [
      h('p.t-cap', 'Round 1 of 3'),
      h('h2', out.length ? `${plural(out.length, 'wrong line')} went out` : 'Nothing wrong went out'),
      h('p.t-learned', LEARNED[0]),
      h('ul.t-sum', bad.map(l => (l.state === 'yes' ? line('harm', named(l), l.harm) : line('good', named(l), 'You caught it. ', l.real ? away(l.real[1], {}, l.real[0]) : null))),
        back.map(l => line('lost', named(l), `It was right. ${l.ok}`))),
      h('p', `Its ${bad.length} mistakes sounded ${range(bad)} sure. “${doubt.value}” sounded only ${doubt.sure}% sure, and was right.`)]);
  }

  /* ---------- round 2 ---------- */
  /** The line as it comes out with what you made it remember. */
  function told(l) {
    if (!l.good) return { ...l };
    const way = WAYS[kept.get(l.note) ?? 1];
    const now = l[way] || l.good;
    return { field: l.field, note: l.note, yours: way !== 'none' && now.value !== l.none.value, ...now };
  }

  async function three() {
    const pages = set.three.map(p => ({ ...p, lines: p.lines.map(told) }));
    const all = pages.flatMap(p => p.lines);
    const notes = [...kept].map(([id, n]) => set.notes[id][n]);
    let left = TIME[0];
    let top = 0;
    await page('Start', [
      h('p.t-cap', 'Round 2 of 3'), h('h2', NAMES[1]), h('p', set.many),
      h('div.t-job', h('p.t-cap', 'What it remembers from you'), t.know(notes))]);

    const row = (p, l, leave) => h('button.c-line', { type: 'button', 'data-state': l.state, disabled: !!l.state || !left, onclick: () => { top = t.scroll.scrollTop; leave([p, l]); } },
      h('span', h('small', l.field), h('b', l.state === 'fixed' ? l.fix : l.value)),
      h('span', h('b', l.state ? '' : `${l.sure}%`), h('small', l.state ? { yes: 'accepted', fixed: 'fixed', back: 'was right' }[l.state] : l.yours ? 'your note' : l.how ? l.how[0] : set.short)));
    while (!over) {
      const wait = page(set.send, leave => [
        h('p.t-cap.c-left', { role: 'status' }, left ? `Round 2 of 3. You can check ${left === TIME[0] ? left : `${left} more`}.` : 'Round 2 of 3. No time left.'),
        h('h2', set.three.length === 3 && set.call ? 'Three calls, twelve lines' : 'Three invoices, twelve lines'),
        h('div.c-lists', pages.map(p => h('section', h('h3', p.name), p.lines.map(l => row(p, l, leave)))))]);
      t.scroll.scrollTop = top;
      const chosen = await wait;
      if (over) return;
      if (!chosen) break;
      const [p, l] = chosen;
      left--;
      t.title(left ? `${plural(left, 'check')} left` : 'Your last check', p.name);
      show(p, l);
      await judge(l);
    }
    if (over) return;

    const bad = all.filter(l => l.fix && !l.cheap);
    const out = bad.filter(l => l.state !== 'fixed');
    const cheap = all.filter(l => l.cheap && l.state !== 'fixed');
    const back = all.filter(l => l.state === 'back');
    const helped = all.filter(l => l.yours && l.ok).length;
    count(all.filter(l => l.fix), out, back);
    await page('Next round', [
      h('p.t-cap', 'Round 2 of 3'),
      h('h2', out.length ? `${plural(out.length, 'wrong line')} went out` : 'Nothing bad went out'),
      h('p.t-learned', LEARNED[1]),
      h('ul.t-sum',
        out.map(l => line('harm', named(l), `${l.harm} ${l.why}`)),
        bad.filter(l => l.state === 'fixed').map(l => line('good', named(l), 'You caught it.')),
        cheap.map(l => line('lost', named(l), `Wrong too. ${l.harm}`)),
        back.map(l => line('lost', named(l), `It was right. ${l.ok}`))),
      helped ? h('p', `Your notes got ${plural(helped, 'line')} right without a check.`) : null]);
  }

  /* ---------- round 3 ---------- */
  async function weeks() {
    const on = new Set();
    const rules = shuffle(Object.keys(set.rules));
    const waits = i => [...i.why].some(c => on.has(c));
    await page('Start', [h('p.t-cap', 'Round 3 of 3'), h('h2', NAMES[2]), h('p', set.week)]);
    for (const n of [0, 1]) {
      if (over) return;
      const items = shuffle([...FINE.map(why => ({ why })), ...set.weeks[n].map(([why, sure, what, harm]) => ({ why, sure, what, harm }))]);
      const board = done => h('div', { class: done ? 'c-board ran' : 'c-board', 'aria-hidden': 'true' }, items.map((i, k) =>
        h('i', { 'data-is': done && i.harm ? (waits(i) ? 'caught' : 'out') : waits(i) ? 'waits' : '', style: { '--n': done ? k : 0 } })));

      await page('Let the week run', (leave, next) => {
        const count = h('p.c-count', { role: 'status' });
        const field = h('div');
        const paint = () => {
          const some = items.filter(waits).length;
          field.replaceChildren(board(false));
          count.replaceChildren(h('b', `${some} of 30`), some > TIME[1] ? ` would wait. You have time for ${TIME[1]}.` : ' wait for you.');
          count.classList.toggle('over', some > TIME[1]);
          next.disabled = some > TIME[1];
        };
        const flip = rules.map((c, k) => {
          const b = h('button.t-set', { type: 'button', role: 'switch', 'data-key': String(k + 1), 'aria-checked': String(on.has(c)), onclick: () => {
            if (!on.delete(c)) on.add(c);
            b.setAttribute('aria-checked', String(on.has(c)));
            sound.tick();
            paint();
          } }, h('i'), h('span', set.rules[c]), h('small', String(items.filter(i => i.why.includes(c)).length)));
          return b;
        });
        paint();
        return [h('p.t-cap', `Round 3 of 3, week ${n + 1}`), h('h2', 'It waits for you if …'), field, count, h('div.t-sets.c-rules', flip)];
      });
      if (over) return;

      const out = items.filter(i => i.harm && !waits(i));
      const seen = items.filter(waits);
      const good = seen.filter(i => i.harm).length;
      const last = n === 1 || !out.length;
      if (last) {
        count(items.filter(i => i.harm), out, []);
      }
      await page(last ? 'Finish' : 'Change what waits', [
        h('p.t-cap', `Round 3 of 3, week ${n + 1}`),
        h('h2', out.length ? `${plural(out.length, 'mistake')} went out` : 'Every mistake waited for you'),
        last ? h('p.t-learned', LEARNED[2]) : null,
        board(true),
        h('p', seen.length ? `You looked at ${seen.length}, and ${good ? `${good} of them ${good === 1 ? 'was' : 'were'} wrong` : 'none of them was wrong'}.` : 'You looked at nothing.'),
        out.length ? h('ul.t-sum', out.map(i => line('harm', i.what, `${i.sure}% sure. ${i.harm}`))) : null]);
      if (last) return;
    }
  }

  function finish() {
    const { wrong, slips, lost } = sum;
    const loud = wrong.filter(sure => sure > 90).length;
    ctx.finish({
      stars: slips < 2 && lost < 2 ? 3 : slips < 5 && lost < 5 ? 2 : 1,
      title: slips ? `${plural(slips, 'mistake')} went out` : 'No mistake went out',
      lines: [
        `The AI was wrong ${wrong.length} times, and ${loud} of those times it was more than 90% sure.${lost > 1 ? ` You also sent back ${lost} lines that were right.` : ''}`,
        'So ask how it knows, and what a mistake would cost. And when you reject something, say why in words that hold for the next one too.',
      ],
      note: slips ? `${plural(slips, 'mistake')} went out` : 'No mistake went out',
    });
  }

  t.rounds([one, three, weeks], sum, finish);
  return () => { over = true; t.stop(); };
}
