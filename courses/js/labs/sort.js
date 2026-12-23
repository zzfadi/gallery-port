// Lab 6, "Skill, plugin or app?". Round 1: six people ask for something, and what they call it is often not what they need.
// Round 2: describe a skill so that the agent fetches it at the right moment. You can test it once, then it goes to work.
// Round 3: pack the box for others. All of it stands in sort-jobs.js.
import { h, pick, plural, shuffle, away } from '../util.js';
import { tool, log } from './tool.js';
import { ASKS, WAKES, BOXES } from './sort-jobs.js';

const THINGS = { ask: ['Nothing new', 'just ask the agent'], skill: ['A skill', 'a page of know-how'], plugin: ['A plugin', 'a box with skills and tools'], app: ['An app', 'a place with a screen'] };
const FITS = { ask: 'just ask', skill: 'a skill', plugin: 'a plugin', app: 'an app' };
const KNOW = [
  'A skill is a page of text with know-how. The agent fetches it when it needs it.',
  'A plugin is a box with skills and tools in it. Whoever installs it has all of them.',
  'An app is a place where people look, tap and decide. The agent works behind it.',
];
const LEARNED = [
  'It happens once: just ask. You explain it each time: a skill. The agent lacks a tool, and others want the same: a plugin. People look and decide on a screen: an app.',
  'The agent decides by the name and the description alone. Say which tasks it’s for, and which not. Too wide, and it comes all the time. A word out of one message, and it fits only that one.',
  'Into the box goes what others need and can’t guess. What stays out: keys, folders that only you have, and other people’s data.',
];
const RANK = ['Round 1 of 3', 'Round 2 of 3', 'Round 3 of 3'];
const GO_ON = [['Go on', 'enter', 'main']];

export default function (ctx) {
  const { sound, store } = ctx;
  const plays = store.state.labs.sort?.plays || 0;
  const list = log(ctx, 'What happened');
  const t = tool(ctx, list.el);
  const { ask, choose, page } = t;
  let over = false;
  const sum = { slips: 0, ...t.kept };
  const li = (state, name, ...text) => h('li', { 'data-state': state }, name, h('small', text));

  /* ---------- round 1: what do they need? ---------- */
  /** Six people: everything is needed at least once. */
  function people() {
    if (plays < 2) return ASKS.slice(plays * 6, plays * 6 + 6);
    const some = shuffle(ASKS);
    const each = Object.keys(THINGS).map(k => some.find(a => a.fits === k));
    return shuffle([...each, ...some.filter(a => !each.includes(a)).slice(0, 2)]);
  }
  async function one() {
    const six = people();
    await page('Start', [h('p.t-cap', RANK[0]), h('h2', 'What do they need?'),
      h('p', 'Six people want something from you, and some of them think they know what it’s called. Decide what you build, or if you build anything at all. The smallest thing that does it is the right one.'),
      h('div.t-job', h('p.t-cap', 'What you know'), t.know(KNOW))]);
    const wrong = [];
    for (const [i, a] of six.entries()) {
      if (over) return;
      t.title(`Round 1, ${i + 1} of 6`, a.who);
      t.facts(KNOW);
      list.clear(h('li.o-ask', h('p', a.says)));
      const it = await choose('part', h('h3', 'What do you build?'), Object.entries(THINGS).map(([id, [name, what]]) => [h('span.o-thing', h('b', name), h('small', what)), id]));
      if (over) return;
      const good = it === a.fits;
      list.add(h('li.t-run', `${THINGS[it][0]}. Some time later:`));
      list.add(h('li.t-end', { 'data-state': good ? 'good' : 'harm' }, good ? 'That’s what they needed.' : a[it]));
      sound[good ? 'right' : 'wrong']();
      if (!good) { wrong.push([a, it]); sum.slips++; }
      await ask('told', [h('p.t-cap', good ? 'That fits' : 'What fits'), h('h3', a.fits === 'ask' ? 'Nothing new, just ask' : THINGS[a.fits][0]), h('p', a.why)], GO_ON);
    }
    if (over) return;
    await page('Next round', [h('p.t-cap', RANK[0]), h('h2', ['All six', 0, 0, 0, 0, 0, 'None of the six'][wrong.length] ? `${wrong.length ? 'None of the six' : 'All six'} got what they need` : `${6 - wrong.length} of 6 got what they need`),
      h('p.t-learned', LEARNED[0]),
      h('ul.t-sum.two', six.map(a => {
        const bad = wrong.find(w => w[0] === a);
        return li(bad ? 'harm' : 'good', `${a.who}: ${FITS[a.fits]}`, bad ? a[bad[1]] : a.why);
      }))]);
  }

  /* ---------- round 2: when does it wake up? ---------- */
  async function two() {
    const w = WAKES[plays] || pick(WAKES);
    const on = new Set();
    const has = (m, tag) => m[2].split(' ').includes(tag);
    const why = m => [...on].find(p => !p[2] && has(m, p[1]))?.[0] || (has(m, 'name') && 'name');
    const came = m => !!why(m) && ![...on].some(p => p[2] && has(m, p[1]));
    const missed = m => m[1] !== came(m);
    const text = () => w.parts.filter(p => on.has(p)).map(p => p[0]).join(' ');
    const says = m => (came(m)
      ? (m[1] ? 'It came.' : why(m) === 'name' ? 'It came, because of its name.' : `It came, because of: ${why(m)}`)
      : m[1] ? 'It stayed away. Nothing in the description fits.' : 'It stayed away.');
    const results = (all, two) => h(two ? 'ul.t-sum.two' : 'ul.t-sum', [...all.filter(missed), ...all.filter(m => !missed(m))].map(m => li(missed(m) ? 'harm' : 'good', `“${m[0]}”`, says(m))));

    /** Put the description together. After the test it also shows what went wrong there. */
    const write = (label, cap, title, tested) => page(label, (leave, next) => {
      const shown = h('div.t-thing.o-text', { role: 'status' });
      const paint = () => {
        shown.replaceChildren(h('code', `name: ${w.name}`), h('code', 'description: ', on.size ? text() : h('i', 'still empty')));
        next.disabled = !on.size;
      };
      const rows = w.parts.map((p, n) => {
        const b = h('button.t-set', { type: 'button', role: 'switch', 'data-key': String(n + 1), 'aria-checked': String(on.has(p)), onclick: () => {
          if (!on.delete(p)) on.add(p);
          b.setAttribute('aria-checked', String(on.has(p)));
          sound.tick();
          paint();
        } }, h('i'), h('span', p[0]));
        return b;
      });
      paint();
      return h('div.t-desk', h('div.t-desk-a', h('p.t-cap', cap), h('h2', title), shown), h('div.t-sets.o-parts', rows),
        tested?.length ? h('div.t-desk-b', h('p.t-cap', 'What went wrong in the test'), results(tested)) : null);
    });

    await page('Start', [h('p.t-cap', RANK[1]), h('h2', 'When does it wake up?'), h('p', w.brief),
      h('p', 'Put the description together, and test it with eight messages. After that you can change it once, and then it goes to work.')]);
    if (over) return;
    await write('Test it', RANK[1], 'What do you write there?');
    if (over) return;
    const bad = w.test.filter(missed);
    await page('Go on', [h('p.t-cap', `${RANK[1]}, the test`), h('h2', `${8 - bad.length} of 8 went right`), results(w.test, true)]);
    if (over) return;
    await write('Put it to work', `${RANK[1]}, after the test`, 'Do you change anything?', bad);
    if (over) return;
    const slip = w.week.filter(missed);
    sum.slips += slip.length;
    sound[slip.length ? 'wrong' : 'right']();
    await page('Next round', [h('p.t-cap', `${RANK[1]}, a week with other messages`), h('h2', `${8 - slip.length} of 8 went right`), h('p.t-learned', LEARNED[1]), results(w.week, true)]);
  }

  /* ---------- round 3: what goes into the box? ---------- */
  const PUT = { in: 'in the box', fix: 'fixed, in the box', out: 'left out' };
  async function three() {
    const box = BOXES[plays] || pick(BOXES);
    const files = plays ? shuffle(box.files) : box.files;
    await page('Start', [h('p.t-cap', RANK[2]), h('h2', 'Pack the box'), h('p', box.brief)]);
    list.clear();
    t.facts(['In: it goes in as it is.', 'Fix it: it goes in, but you change something first.', 'Out: it stays with you.']);
    const did = new Map();
    for (const [i, f] of files.entries()) {
      if (over) return;
      t.title(`Round 3, file ${i + 1} of ${files.length}`, box.name);
      const it = await ask('file', [h('p.t-cap', 'Does this go in?'), h('div.t-thing', h('code', f.file), h('pre', f.shows.map(l => h('span', l))))],
        [['In', 'i', '', 'in'], ['Fix it, then in', 'f', 'ever', 'fix'], ['Out', 'o', '', 'out']]);
      if (over) return;
      did.set(f, it);
      sound.tick();
      list.add(h('li.g-did', h('code', f.file), h('small', PUT[it])));
    }
    const right = f => did.get(f) === f.do || did.get(f) === f.also;
    const harm = files.filter(f => !right(f) && f.bad[did.get(f)]);
    sum.slips += harm.length;
    sound[harm.length ? 'wrong' : 'right']();
    const real = f => (f.real ? away(f.real[1], {}, f.real[0]) : null);
    await page('Finish', [h('p.t-cap', `${RANK[2]}, a week later`), h('h2', harm.length ? `${box.done}, and ${plural(harm.length, 'thing')} went wrong` : `${box.done}, and it works`),
      h('p.t-learned', LEARNED[2]),
      h('ul.t-sum',
        harm.map(f => li('harm', h('code', f.file), `${f.bad[did.get(f)]} `, real(f))),
        files.filter(f => right(f) && f.do !== 'in').map(f => li('good', h('code', f.file), `${f.why} `, real(f))),
        files.filter(f => !right(f) && !harm.includes(f)).map(f => li('lost', h('code', f.file), 'There was nothing to fix.')))]);
  }

  t.rounds([one, two, three], sum, () => {
    const { slips } = sum;
    const title = slips ? `${plural(slips, 'mistake')} in three rounds` : 'Everything in its place';
    ctx.finish({
      stars: slips < 3 ? 3 : slips < 8 ? 2 : 1,
      title,
      lines: [
        'Build the smallest thing that does it. First just ask, then a skill, then a plugin, then an app.',
        'The agent finds a skill only by its description, and others get only what is in the box.',
      ],
      note: title,
    });
  });
  return () => { over = true; t.stop(); list.stop(); };
}
