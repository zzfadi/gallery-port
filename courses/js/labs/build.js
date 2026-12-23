// Lab 2, "Build version 1". Round 1: a long voice message, and room for four wishes. Round 2: three small apps that an agent
// has built. They really run, and most of them have a mistake that shows only when you try. Round 3, in own-app.js: your own.
// The messages and the mistakes stand in build-jobs.js.
import { h, pick, plural, shuffle, away } from '../util.js';
import { tool } from './tool.js';
import { bench } from './bench.js';
import { sample } from './practice.js';
import { ownApp } from './own-app.js';
import { GAMES, NOTES, REAL, TRIES } from './build-jobs.js';

const RANK = ['Round 1 of 3', 'Round 2 of 3', 'Round 3 of 3'];
const LEARNED = [
  'Version 1 does one job, from start to end. The rest goes on a list.',
  'Try what careless people do. Then write what you did, what happened, and what should have happened.',
];
const TRYING = [
  'The agent says that everything works.',
  'Do what careless people do: tap twice, leave a box empty, go below zero, go on after the end.',
  'It can’t see your screen. All it gets is your comment.',
];
const ROOM = 4; // wishes that fit into version 1

export default function (ctx) {
  const { sound, store } = ctx;
  const { plays = 0, best = 0 } = store.state.labs.build || {};
  const half = store.state.begun.build;
  const played = !ctx.straight || half?.done === 2; // “Build one” on the home screen leads straight to round 3
  const b = bench();
  const t = tool(ctx, b.el);
  const { ask, choose, page } = t;
  const sum = { slips: 0, ...t.kept };
  const off = new AbortController();
  const li = (state, name, ...text) => h('li', { 'data-state': state }, name, h('small', text));
  const link = ([text, url]) => h('p.t-real', away(url, {}, text));

  /* ---------- round 1: what goes into version 1? ---------- */
  async function one() {
    const { who, note, when, wishes } = NOTES[plays] || pick(NOTES);
    const on = new Set();
    await page('Build it', (leave, next) => {
      const paint = () => {
        const more = ROOM - on.size;
        next.disabled = !!more;
        next.textContent = more > 0 ? `Choose ${more}${more < ROOM ? ' more' : ''}` : more ? `${plural(-more, 'wish', 'wishes')} too many` : 'Build it';
      };
      const rows = wishes.map((w, n) => {
        const row = h('button.t-set', { type: 'button', role: 'switch', 'data-key': String(n + 1), 'aria-checked': 'false', onclick: () => {
          if (!on.delete(w)) on.add(w);
          row.setAttribute('aria-checked', String(on.has(w)));
          sound.tick();
          paint();
        } }, h('i'), h('span', w[0]));
        return row;
      });
      paint();
      return h('div.t-desk',
        h('div.t-desk-a', h('p.t-cap', RANK[0]), h('h2', 'What goes into version 1?'),
          h('p', `Your agent found eight wishes in this message, and there’s time for four before ${when}. Which four make one job, from start to end?`),
          h('blockquote.b-voice', h('small', who), `“${note}”`)),
        h('div.t-sets.b-wishes', rows));
    });
    const missing = wishes.filter(w => w[1] && !on.has(w));
    sum.slips += missing.length;
    sound[missing.length ? 'wrong' : 'right']();
    await page('Next round', [h('p.t-cap', `${RANK[0]}, ${when}`),
      h('h2', missing.length ? `It breaks off in ${missing.length === 1 ? 'one place' : `${missing.length} places`}` : 'It works from start to end'),
      h('p.t-learned', LEARNED[0]),
      missing.length ? h('ul.t-sum.two',
        missing.map(w => li('harm', `Not in it: ${w[0]}`, w[2])),
        wishes.filter(w => !w[1] && on.has(w)).map(w => li('lost', w[0], w[2]))) : null,
      missing.length ? null : h('ul.t-sum.two', wishes.filter(w => !w[1]).map(w => li('lost', `Later: ${w[0]}`, w[2]))),
      link(REAL.time)]);
  }

  /* ---------- round 2: does it do what it should? ---------- */
  async function two() {
    let game = GAMES[plays];
    if (!game) {
      const apps = shuffle(Object.keys(TRIES)).slice(0, 3);
      game = { apps, fine: pick(apps) };
    }
    await page('Start', [h('p.t-cap', RANK[1]), h('h2', 'Does it do what it should?'),
      h('p', 'An agent has built three small apps. They are real, so try each one as long as you like. Then accept it, or write a comment.'),
      h('div.t-job', h('p.t-cap', 'What you know'), t.know(TRYING))]);
    t.facts(TRYING);
    const report = [];
    for (const [n, id] of game.apps.entries()) {
      const x = TRIES[id];
      const fine = id === game.fine;
      const app = sample(x.words, !fine);
      const comments = shuffle(x.says);
      const [real] = x.says;
      t.title(`Round 2, app ${n + 1} of 3`, app.name);
      b.open(app.html, { title: app.name });

      let said = null;
      while (!said) {
        const what = await ask('look', [h('p.t-cap', 'What it should do'), t.know(x.should)], [['Accept', 'a', 'main', 'yes'], ['Comment', 'c', '', 'talk']]);
        if (what === 'yes') break;
        said = await choose('comment', h('p.t-cap', 'Your comment'), comments.map(s => [s[0], s]), true);
      }
      const good = fine ? !said : said === real;
      const better = [h('p.t-cap', 'This would have helped'), h('p.t-thing', real[0])];
      if (!good) sum.slips++;
      sound[good ? 'right' : 'wrong']();
      if (said === real && !fine) b.open(sample(x.words, false).html, { title: app.name });
      report.push(li(good ? 'good' : 'harm', app.name, fine ? 'It was fine as it was.' : real[0]));
      await ask('told', fine
        ? (good
          ? [h('h3', 'That was right.'), h('p', 'It does what it should, also when somebody is careless.')]
          : [h('h3', 'There was nothing to repair.'), h('p', `${said === real ? 'That doesn’t happen here. Try it again.' : said[1]} And it has changed something all the same, so now you can test everything again.`)])
        : (good
          ? [h('h3', 'That helped.'), h('p', app.broke), h('p.t-cap', 'This is version 2. Try it.')]
          : [h('h3', said ? 'That didn’t help.' : 'It wasn’t done.'), h('p', said ? said[1] : x.harm), better]),
      [[n < 2 ? 'Next app' : 'Go on', 'enter', 'main']]);
    }
    b.clear();
    const right = report.filter(x => x.dataset.state === 'good').length;
    await page('Next round', [h('p.t-cap', RANK[1]), h('h2', right === 3 ? 'You judged all three right' : `You judged ${right || 'none'} of three right`),
      h('p.t-learned', LEARNED[1]), h('ul.t-sum', report), link(REAL.tested)]);
  }

  /* ---------- round 3: your own ---------- */
  let made = null;
  async function three() { made = await ownApp(ctx, t, b, ctx.straight ? 'Made by you' : RANK[2], off.signal); }
  function end() {
    const { slips } = sum;
    ctx.finish({
      stars: !played ? Math.max(1, best) : slips < 2 ? 3 : slips < 4 ? 2 : 1,
      title: `${made.app.name} is on your phone`,
      lines: [
        made.found ? `The robot found ${made.found === 1 ? 'a mistake' : `${made.found} mistakes`} in version 1 before you ever saw it.` : 'Version 1 passed every check the first time.',
        'The model writes, something else checks, and the error goes back. That loop is the harness.',
        played && slips && `${plural(slips, 'mistake')} in the two rounds before.`,
        !played && best < 2 && 'In the feed, two rounds come before this one: what goes into version 1, and what the agent didn’t see.',
      ].filter(Boolean),
      note: made.app.name,
      open: { label: 'See it', run: () => ctx.app.show('home', { fresh: made.app.id }) },
    });
    if (!played && half) store.begun('build', half); // the round they were in is still waiting
  }

  if (ctx.straight) three().then(end);
  else t.rounds([one, two, three], sum, end);
  return () => { off.abort(); b.stop(); t.stop(); };
}
