// Lab 1, "One swap". An agent is a model, a harness and tools, and each of these agents fails because of one part.
// Round 1: read what happened, and put another part in. Round 2: it looks like the model, and your own words are a part, too.
// Round 3: put an agent together yourself, and let it work for a week. The agents stand in swap-jobs.js.
import { h, pick, plural, shuffle, wait } from '../util.js';
import { tool, log } from './tool.js';
import { MODELS, SETS } from './swap-jobs.js';

const PARTS = { model: 'Model', harness: 'Harness', tools: 'Tools', words: 'Your words' };
const BLAME = { model: 'the model', harness: 'the harness', tools: 'the tools', words: 'your words' };
const KNOW = [
  'The model reads, thinks and writes. The larger, the more a run costs.',
  'The harness is the program around it. It starts the model, keeps it going, and stops it.',
  'The tools are all that it can touch: files, mail, a browser.',
  'Your words are all it knows about what you want.',
];
const LEARNED = [
  'What an agent says about its work is one thing, what it did is another. Read what it did: there you see which part was missing.',
  '“It isn’t clever enough” comes to mind first, and is rarely right. Could it see what it needed? Did anything make it check? Did you say what you want?',
  'Take the smallest model that can do the job, a harness that fits your day, and only the tools it needs.',
];
const TRIES = 3; // runs until it is told

export default function (ctx) {
  const { sound, store, env } = ctx;
  const plays = store.state.labs.swap?.plays || 0;
  const game = SETS[plays] || mixed();
  const lines = log(ctx, 'What the agent did');
  const t = tool(ctx, lines.el, { opens: 'The parts' });
  const { ask, choose, page } = t;
  let over = false;
  // runs: the ones you paid for. slips: those that didn’t help, parts that cost too much, and what still went wrong in round 3.
  // big: how many of the six the large model would have fixed
  const sum = { runs: 0, slips: 0, big: 0, ...t.kept };

  /** From the third game on: one of each part, then three that differ, then an easy job and a hard one. */
  function mixed() {
    const one = ['model', 'harness', 'tools'].map(part => pick(SETS.map(s => s.one.find(c => c.part === part))));
    const two = shuffle(SETS.flatMap(s => s.two)).filter((c, i, all) => all.findIndex(x => x.part === c.part) === i).slice(0, 3);
    return { one: shuffle(one), two, three: [0, 1].map(i => pick(SETS).three[i]) };
  }

  /* ---------- what the agent did ---------- */
  const row = l => (Array.isArray(l) ? h('li.s-did', h('code', l[0]), h('span', l[1])) : l.you ? h('li.t-you', h('p', l.you)) : h('li.s-says', l));
  /** The lines come one after the other, as they do in a real one. */
  async function happen(list, end, good) {
    for (const l of [...list.map(row), h('li.t-end', { 'data-state': good ? 'good' : 'harm' }, end)]) {
      await wait(env.reduced ? 0 : 240);
      if (over) return;
      lines.add(l);
    }
  }

  /* ---------- one agent ---------- */
  const name = (part, value) => (part === 'model' ? MODELS[value].name : value);
  const price = value => h('small', plural(MODELS[value].cost, 'credit'));

  async function fix(c, words) {
    const tried = new Set();
    const has = { ...c.has, words: c.job };
    const parts = Object.keys(PARTS).filter(p => p !== 'words' || words);
    const swaps = Object.fromEntries(parts.map(p => [p, p === 'model' ? c.swaps[p] : shuffle(c.swaps[p])]));
    lines.clear(h('li.t-you', h('p', c.job)));
    t.fill();
    t.card.dataset.mode = 'busy';
    t.go.replaceChildren();
    await happen(c.log, c.end);
    for (let n = 1; !over;) {
      const part = await choose('part', [
        h('p.t-cap', n === 1 ? 'It didn’t work, because of one part.' : 'That wasn’t it, so the old part is back.'), h('h3', 'What do you change?'),
      ], parts.map(p => [h('span.s-part', h('small', PARTS[p]), h(p === 'words' ? 'b.one' : 'b', name(p, has[p])), p === 'model' && price(has[p])), p]));
      if (over) return 0;
      const to = await choose('swap', [h('p.t-cap', h('s', name(part, has[part]))), h('h3', part === 'words' ? 'Say it like this:' : `${PARTS[part]}: what goes in instead?`)],
        swaps[part].map(o => [h('span.s-part.opt', h('b', name(part, o[0])), tried.has(o) ? h('small', 'Tried') : part === 'model' && price(o[0])), o, tried.has(o)]), true);
      if (over) return 0;
      if (!to) continue;
      const [value, did, end, good] = to;
      tried.add(to);
      sum.runs++;
      n++;
      t.fill();
      t.card.dataset.mode = 'busy';
      t.go.replaceChildren();
      lines.add(h('li.t-run', `Run ${n}, with “${name(part, value)}”`));
      await happen(did, end, good);
      if (over) return 0;
      const late = !good && tried.size >= TRIES;
      if (!good || good === 'dear') sum.slips++;
      if (!good && !late) { sound.wrong(); continue; }
      sound[good ? 'right' : 'wrong']();
      const dear = good === 'dear' && c.swaps[part].find(o => o[3] === 'good');
      await ask('told', [
        h('p.t-cap', good ? 'It works' : 'Three runs, and it still fails'), h('h3', `It was ${BLAME[c.part]}`), h('p', c.why),
        dear && h('p.t-real', `The large model costs 9 credits for each run. ${MODELS[dear[0]].name.split(',')[0]} does it for ${MODELS[dear[0]].cost}.`),
      ], [['Go on', 'enter', 'main']]);
      return good ? tried.size : 0;
    }
    return 0;
  }

  const RANK = ['Round 1 of 3', 'Round 2 of 3', 'Round 3 of 3'];
  async function round(n, cases) {
    await page('Start', [h('p.t-cap', RANK[n]), h('h2', n ? 'It looks like the model' : 'What is wrong with it?'),
      h('p', n
        ? 'Three more, and each time you will think: this model is too dumb. Sometimes that is even true. From now on your own words are a part that you can change.'
        : 'Three agents failed at their job, each one because of a single part. Read what happened, change that part, and let it run again. Each run costs you time and credits.'),
      h('div.t-job', h('p.t-cap', 'The parts'), t.know(KNOW.slice(0, 3 + n)))]);
    const took = [];
    for (const [i, c] of cases.entries()) {
      if (over) return;
      t.title(`Round ${n + 1}, agent ${i + 1} of ${cases.length}`, c.name);
      t.facts(KNOW.slice(0, 3 + n));
      took.push(await fix(c, n > 0));
    }
    if (over) return;
    const once = took.filter(x => x === 1).length;
    sum.big += cases.filter(c => c.swaps.model.some(([id, , , good]) => id === 'large' && good)).length;
    await page('Next round', [h('p.t-cap', RANK[n]), h('h2', once === 3 ? 'All three at the first try' : once ? `${once} of 3 at the first try` : 'That took a few runs'),
      h('p.t-learned', LEARNED[n]),
      h('ul.t-sum', cases.map((c, i) => h('li', { 'data-state': took[i] === 1 ? 'good' : took[i] ? 'lost' : 'harm' }, `${c.name}: it was ${BLAME[c.part]}`,
        h('small', took[i] === 1 ? 'You saw it at once.' : took[i] ? `You found it in ${took[i]} runs.` : 'You were told after three runs.'))))]);
  }

  /* ---------- round 3 ---------- */
  async function build(job, i) {
    let model = null;
    let harness = null;
    const tools = new Set();
    const cost = () => MODELS[model].cost * harness[1];
    const offered = shuffle(job.tools);
    for (const n of [0, 1]) {
      await page('Let it work for a week', (leave, next, foot) => {
        const total = h('p.s-total', { role: 'status' });
        const paint = () => {
          for (const b of set.querySelectorAll('[aria-checked]')) b.setAttribute('aria-checked', String(b.isOn()));
          next.disabled = !model || !harness || !tools.size;
          total.replaceChildren(...(model && harness ? [h('b', plural(cost(), 'credit')), ' a week'] : ['Choose all three.']));
        };
        const option = (role, isOn, tap, ...kids) => Object.assign(h('button.t-set', { type: 'button', role, 'aria-checked': 'false', onclick: () => { tap(); sound.tick(); paint(); } }, h('i'), kids), { isOn });
        const group = (part, role, list) => h('div.s-group', { role }, h('p.t-cap', part), h('div.t-sets', list));
        const set = h('div.s-build',
          group('Model', 'radiogroup', Object.entries(MODELS).map(([id, m]) => option('radio', () => model === id, () => { model = id; }, h('span', m.name), price(id)))),
          group('Harness', 'radiogroup', job.harness.map(x => option('radio', () => harness === x, () => { harness = x; }, h('span', x[0])))),
          group('Tools', 'group', offered.map(x => option('switch', () => tools.has(x), () => { if (!tools.delete(x)) tools.add(x); }, h('span', x[0])))));
        paint();
        foot.append(total);
        return [h('p.t-cap', `${RANK[2]}, job ${i + 1} of 2`), h('h2.s-job', job.job), set];
      });
      if (over) return;
      sum.runs++;
      const enough = Object.keys(MODELS).find(id => !job.models[id]);
      const wrong = [
        job.models[model] && [`${MODELS[model].name.split(',')[0]} model`, job.models[model]],
        harness[2] && [harness[0], harness[2]],
        ...job.tools.filter(x => x[1] !== tools.has(x)).map(x => [x[1] ? `Without “${x[0]}”` : x[0], x[2]]),
        !job.models[model] && model !== enough && [`${MODELS[model].name.split(',')[0]} model`, `The ${enough} one does this job just as well, for ${MODELS[enough].cost} instead of ${plural(MODELS[model].cost, 'credit')} a run.`],
      ].filter(Boolean);
      if (wrong.length) sum.slips++;
      const last = n === 1 || !wrong.length;
      if (last) sum.slips += wrong.length;
      sound[wrong.length ? 'wrong' : 'right']();
      await page(last ? (i ? 'Finish' : 'Next job') : 'Change it', [
        h('p.t-cap', `${RANK[2]}, week ${n + 1}`),
        h('h2', wrong.length ? `${plural(wrong.length, 'thing')} went wrong` : 'It did the job'),
        last && i ? h('p.t-learned', LEARNED[2]) : null,
        h('p', `It cost ${plural(cost(), 'credit')} this week.`),
        wrong.length ? h('ul.t-sum', wrong.map(([what, text]) => h('li', { 'data-state': 'harm' }, what, h('small', text)))) : null,
        last ? h('p', job.why) : null]);
      if (last) return;
    }
  }
  async function three() {
    await page('Start', [h('p.t-cap', RANK[2]), h('h2', 'Put one together yourself'),
      h('p', 'Two jobs, and no agent yet. You choose the model, the harness and the tools. Then it works for a week, and you hear how it went.')]);
    for (const [i, job] of game.three.entries()) {
      if (over) return;
      await build(job, i);
    }
  }

  function finish() {
    const { runs, slips, big } = sum;
    ctx.finish({
      stars: slips < 3 ? 3 : slips < 8 ? 2 : 1,
      title: slips ? `${plural(runs, 'run')} for eight agents` : 'Eight agents, eight runs',
      lines: [
        `The large model alone would have fixed ${['none', 'one', 'two', 'three', 'four', 'five', 'six'][big]} of the six that failed.`,
        'The same model with another harness or another tool is a different agent. So when one fails, read what it did first, and then change one part.',
      ],
      note: slips ? `${plural(runs, 'run')} for eight agents` : 'Eight agents, eight runs',
    });
  }

  t.rounds([() => round(0, game.one), () => round(1, game.two), three], sum, finish);
  return () => { over = true; t.stop(); lines.stop(); };
}
