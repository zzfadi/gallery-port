// Lab 5, "Conductor". One goal, split into tasks, and each task has a worker of its own.
// Round 1: who can start now, and who has to wait for somebody? Round 2: they report. Is it done, is it on its way, or lost?
// Round 3: three workers, eight tasks, from nine to noon. They go on while you read. All of it stands in conductor-jobs.js.
import { h, pick, plural, shuffle, away } from '../util.js';
import { tool } from './tool.js';
import { CHAT, PROJECTS, REAL } from './conductor-jobs.js';

const RANK = ['Round 1 of 3', 'Round 2 of 3', 'Round 3 of 3'];
const LEARNED = [
  'Start at once what needs nothing from the others, each in its own copy. If several build on the same thing, one worker decides it first.',
  '“Done” is what a worker says. Its log shows if it’s true. So agree before it starts on how you will see that it’s done.',
  'A worker that asks you stands still until you answer. One that goes the wrong way won’t tell you, so look into the logs yourself. One that does its job, you leave alone.',
];
const ALONE = [
  'A worker knows its own task, and not what the others are doing.',
  'If something is missing, it doesn’t wait. It makes something up.',
  'Without a copy of its own, it works in the same files as everybody else.',
];
const REPORTS = [
  'Its last sentence is what a worker believes. Its log is what it did.',
  '“Done when” is what you agreed on before it started.',
  'A comment goes into the running job. What it has done so far stays.',
];
const SAYS = { works: 'works', asks: 'asks you', done: 'says it’s done', free: '' };
const LINE = 9; // seconds until a worker writes its next line
const DAY = 195; // seconds from nine to noon
const GO_ON = [['Go on', 'enter', 'main']];

const time = minutes => `${9 + Math.floor(minutes / 60)}:${String(Math.floor(minutes % 60)).padStart(2, '0')}`;

export default function (ctx) {
  const { sound, store } = ctx;
  const plays = store.state.labs.conductor?.plays || 0;
  const project = () => PROJECTS[plays] || pick(PROJECTS);
  const board = h('div.k-board', { role: 'group', 'aria-label': 'Your workers', 'data-scroll': '' });
  const t = tool(ctx, board);
  const { ask, choose, page } = t;
  const sum = { slips: 0, late: 0, ...t.kept }; // what went wrong, and what only took too long
  let over = false;
  let timer = 0;
  const li = (state, name, ...text) => h('li', { 'data-state': state }, name, h('small', text));
  const link = ([text, url]) => away(url, {}, text);

  /* ---------- round 1: who can start? ---------- */
  async function one() {
    const { goal, best, tasks } = project().plan;
    await page('Start', [h('p.t-cap', RANK[0]), h('h2', 'Who can start?'),
      h('p', 'You give a goal to a crew. It’s split into eight tasks, and each one gets a worker. All of them take an hour. Decide who starts at nine, who at ten, and so on.'),
      h('div.t-job', h('p.t-cap', 'The goal'), h('p.t-goal', goal), h('p.t-cap', 'What you know about workers'), t.know(ALONE))]);

    const done = new Set();
    const able = new Map(); // the first hour in which a task could start
    const began = new Map();
    const twice = []; // what has to be done again, and why
    let shared = null; // two that changed the same file at the same time, each in its own copy
    let copies = false;
    let news = null;
    let hour = 0;
    const by = id => tasks.find(x => x.id === id);
    const free = x => x.needs.every(id => done.has(id));

    for (; done.size < tasks.length; hour++) {
      if (over) return;
      for (const x of tasks) if (!able.has(x) && free(x)) able.set(x, hour);
      const go = new Set();
      await page('Start', (leave, next) => {
        const flip = (b, on) => { b.setAttribute('aria-checked', String(on)); sound.tick(); paint(); };
        const paint = () => {
          next.disabled = !go.size;
          next.textContent = go.size ? `Start ${plural(go.size, 'worker')}` : 'Start';
        };
        const own = h('button.t-set.k-own', { type: 'button', role: 'switch', 'data-key': 'c', 'aria-checked': String(copies), onclick: () => { copies = !copies; flip(own, copies); } },
          h('i'), h('span', 'Each one in its own copy of the project'), t.kbd('c'));
        const list = tasks.filter(x => !done.has(x.id)).map((x, n) => {
          const b = h('button.t-set', { type: 'button', role: 'switch', 'data-key': String(n + 1), 'aria-checked': 'false', onclick: () => { if (!go.delete(x)) go.add(x); flip(b, go.has(x)); } },
            h('i'), h('span.k-task', h('b', x.name), h('code', x.file), h('small', x.does)));
          return b;
        });
        paint();
        return h('div.t-desk',
          h('div.t-desk-a', h('p.t-cap', `${RANK[0]}, ${time(hour * 60)}`), h('h2', 'Who starts now?'), own),
          h('div.t-sets.k-tasks', list),
          news ? h('div.t-desk-b', h('p.t-cap', 'In the last hour'), h('ul.t-sum', news)) : null);
      });
      if (over) return;

      const ready = new Set(done);
      const files = new Map();
      const fine = new Set();
      news = [];
      for (const x of tasks.filter(x => go.has(x))) {
        if (!began.has(x)) began.set(x, hour);
        if (!x.needs.every(id => ready.has(id))) {
          twice.push([x, x.early, !able.has(x) && x.needs.length && !hour]);
          news.push(li('harm', x.name, x.early));
          continue;
        }
        const other = files.get(x.file);
        if (other && copies) shared = [other, x];
        else if (other) {
          const text = `“${x.name}” saved ${x.file} a moment later. What “${other.name}” had written in there is gone.`;
          done.delete(other.id);
          fine.delete(other);
          twice.push([other, text]);
          news.push(li('harm', other.name, text));
        }
        files.set(x.file, x);
        done.add(x.id);
        fine.add(x);
      }
      if (fine.size) news.unshift(li('good', [...fine].map(x => x.name).join(', '), 'Done.'));
      sound[news.some(x => x.dataset.state === 'harm') ? 'wrong' : 'right']();
    }

    const late = tasks.filter(x => began.get(x) > able.get(x));
    sum.slips += twice.length;
    sum.late += Math.max(0, hour - best);
    const early = twice.find(x => x[2]);
    await page('Next round', [h('p.t-cap', RANK[0]), h('h2', `Ready at ${time(hour * 60)}${twice.length ? `, and ${plural(twice.length, 'task')} done twice` : ''}`),
      h('p.t-learned', LEARNED[0]),
      twice.length || late.length || shared ? h('ul.t-sum',
        twice.map(([x, text]) => li('harm', x.name, text)),
        late.slice(0, 3).map(x => li('lost', x.name, `Could have started at ${time(able.get(x) * 60)}. ${x.needs.length ? 'What it needs was there' : 'It needs nothing from the others'}.`)),
        shared && li('good', `${shared[0].name}, ${shared[1].name}`, `Both changed ${shared[0].file}, each in its own copy. They worked in different places, so the two fit together. In the same lines they would have clashed.`)) : null,
      early ? h('p.t-real', link(REAL.decide)) : null,
      h('p', hour < tasks.length ? `One after the other it would have been ${time(tasks.length * 60)}.` : 'That was one after the other. A crew can do more at once.')]);
  }

  /* ---------- the board, for rounds 2 and 3 ---------- */
  let crew = [];
  let at = null; // the worker that the card shows
  let show = () => {};
  const row = w => {
    w.el = h('button.k-row', { type: 'button', onclick: () => show(w) }, h('b'), h('small'), h('span'));
    paint(w);
    return w.el;
  };
  function paint(w) {
    const [name, state, last] = w.el.children;
    w.el.dataset.state = w.state;
    w.el.setAttribute('aria-pressed', String(w === at));
    name.textContent = w.name;
    state.textContent = w.mark || SAYS[w.state];
    const line = w.log.at(-1);
    last.replaceChildren(...(w.says ? [h('i', `“${w.says}”`)] : line ? [h('code', line[0]), h('i', line[1])] : [w.job ? 'reads its task' : '']));
  }
  function look(w) {
    at = w;
    crew.forEach(paint);
    w.el.scrollIntoView?.({ block: 'nearest' });
  }
  const line = ([did, out]) => h('li', h('code', did), h('small', out));
  const list = w => h('ol.t-thing.t-did', { hidden: !w.log.length }, w.log.slice(-4).map(line));
  /** What you know about a worker: what you agreed on, what it did, and what it says. */
  const about = w => [h('p.k-until', h('b', `${w.name}: `), 'done when ', h('i', w.until[0].toLowerCase() + w.until.slice(1))), list(w), w.says ? h('p.k-says', `“${w.says}”`) : null];
  /** Three things to say, or two. The card gets higher, so its worker has to come back into view. */
  function say(w, kids, talks) {
    const answer = choose('comment', kids, talks.map(x => [x[0], x]), true);
    w.el.scrollIntoView?.({ block: 'nearest' });
    return answer;
  }
  /** Up and down go from one worker to the next. */
  const keys = ctx.key;
  ctx.key = e => {
    const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (!step || !t.sheet.hidden) return keys(e);
    const open = crew.filter(w => !w.el.disabled);
    show(open[(open.indexOf(at) + step + open.length) % open.length]);
    return true;
  };

  /* ---------- round 2: is it done? ---------- */
  async function two() {
    const { board: jobs } = project();
    await page('Start', [h('p.t-cap', RANK[1]), h('h2', 'Is it done?'),
      h('p', 'It’s eleven, and your six workers report. For each one, read what it did, and not only what it says. Then accept it, leave it alone, or write a comment.'),
      h('div.t-job', h('p.t-cap', 'What you know'), t.know(REPORTS))]);
    t.facts(REPORTS);
    crew = (plays < 2 ? jobs : shuffle(jobs)).map(w => ({ ...w }));
    board.replaceChildren(...crew.map(row));

    await new Promise(end => {
      const next = () => {
        const w = crew.find(x => !x.mark);
        t.title(`Round 2, ${crew.filter(x => !x.mark).length} to go`, 'Eleven o’clock');
        if (w) show(w); else end();
      };
      /** `good`: that was the right thing to do. `short`: that in three words. `text`: what comes of it. */
      async function told(w, mark, good, short, text, says) {
        Object.assign(w, { mark, good, text, state: good ? 'fine' : 'bad' });
        w.el.disabled = true;
        paint(w);
        if (!good) sum.slips++;
        sound[good ? 'right' : 'wrong']();
        await ask('told', [says ? h('p.t-cap', `“${says}”`) : null, h('h3', short), text ? h('p', text) : null, h('p', w.why)], GO_ON);
        next();
      }
      async function comment(w) {
        const list = shuffle(w.talks.map(x => (w.ok ? [x, w.harm] : x)));
        const talk = await say(w, [h('p.t-cap', w.state === 'asks' ? 'Your answer' : 'Your comment'), h('h3', w.state === 'asks' ? w.says : `To “${w.name}”`)], list);
        if (!talk) show(w);
        else if (w.state === 'asks') told(w, 'answered', talk[2], talk[2] ? 'A good answer.' : 'That went wrong.', talk[1], talk[0]);
        else told(w, 'commented', talk[2], w.ok ? 'It didn’t need that.' : talk[2] ? 'That helped.' : 'That didn’t help.', talk[1], talk[0]);
      }
      show = async w => {
        look(w);
        const what = await ask('look', about(w), {
          done: [['Accept', 'a', 'main', 'yes'], ['Comment', 'c', '', 'talk']],
          works: [['Leave it alone', 'l', 'main', 'yes'], ['Comment', 'c', '', 'talk']],
          asks: [['Answer', 'a', 'main', 'talk']],
        }[w.state]);
        if (what === 'talk') comment(w);
        else if (w.state === 'done') told(w, 'accepted', w.ok, w.ok ? 'That was right.' : 'It wasn’t done.', w.ok ? '' : w.harm);
        else told(w, 'left alone', w.ok, w.ok ? 'That was right.' : 'It had lost its way.', w.ok ? '' : w.harm);
      };
      next();
    });
    if (over) return;

    const bad = crew.filter(w => !w.good);
    await page('Next round', [h('p.t-cap', RANK[1]), h('h2', bad.length ? `${crew.length - bad.length} of ${crew.length} went well` : 'You read all six right'),
      h('p.t-learned', LEARNED[1]),
      h('ul.t-sum.two', [...bad, ...crew.filter(w => w.good)].map(w => li(w.good ? 'good' : 'harm', w.name, w.good ? w.why : w.text))),
      h('p.t-real', link(REAL.claim))]);
  }

  /* ---------- round 3: from nine to noon ---------- */
  async function three() {
    const { name, tasks } = project().day;
    const slow = await page('Start', (leave, next, foot) => {
      foot.append(t.button('Half as fast', 'h', '', () => leave(2)));
      return [h('p.t-cap', RANK[2]), h('h2', 'They go on while you read'),
        h('p', `${name}: eight tasks for three workers, from nine to noon. Who is done gets the next task when you have accepted. Who asks you stands still. And who goes the wrong way doesn’t ask.`),
        h('div.t-job', h('p.t-cap', 'What you know'), t.know(REPORTS))];
    }) || 1;
    if (over) return;
    t.facts(REPORTS);
    const queue = plays < 2 ? tasks.slice() : shuffle(tasks);
    const ended = []; // { name, harm }
    const pause = LINE * slow;
    const whole = DAY * slow;
    let clock = 0;
    let waited = 0; // seconds that workers stood still because of you
    let bothered = 0;

    crew = [0, 1, 2].map(n => ({ next: n * pause / 3 }));
    crew.forEach(take);
    board.replaceChildren(...crew.map(row));

    /** The next task, if there is one. */
    function take(w) {
      const job = queue.shift();
      Object.assign(w, { job, name: job?.name || 'Nothing left to do', until: job?.until || '', step: 0, off: 0, log: [], says: '', state: job ? 'works' : 'free', harm: '' });
      if (w.el) w.el.disabled = !job;
    }
    const step = w => w.job.steps[w.step];
    /** The card follows the worker that it shows, but not while you write. */
    function changed(w, whole) {
      paint(w);
      if (w !== at || t.card.dataset.mode === 'comment') return;
      if (whole) show(w);
      else t.body.querySelector('.t-did')?.replaceWith(list(w));
    }
    function finish(w, harm) {
      ended.push({ name: w.name, harm });
      if (harm) { sum.slips++; sound.wrong(); }
      take(w);
      w.next = clock + pause / 2;
      if (t.card.dataset.mode === 'comment' && w === at) show(w);
      else changed(w, true);
      if (!w.job && w === at) { const other = crew.find(x => x.job); if (other) show(other); }
    }
    /** One line further. */
    function work(w) {
      const s = step(w);
      w.next = clock + pause;
      if (Array.isArray(s) || s.off) {
        w.log.push(s.off ? s.off[w.off++] : s);
        w.says = '';
        if (s.off && w.off === s.off.length) { finish(w, s.harm); return; } // nobody stopped it
        if (!s.off) w.step++;
        changed(w);
        return;
      }
      w.state = s.asks ? 'asks' : 'done';
      w.says = s.asks || w.again || s.done;
      s.asks ? sound.bell() : sound.tick();
      changed(w, true);
    }

    /** What you say, and what comes of it. */
    async function comment(w) {
      const s = step(w);
      const own = Array.isArray(s) || (s.done && !s.harm) ? [] : s.talks;
      const chat = shuffle(CHAT).slice(0, s.asks ? 0 : 3 - own.length).map(x => [x]);
      const job = w.job;
      const talk = await say(w, [h('p.t-cap', s.asks ? 'Your answer' : `To “${w.name}”`), s.asks ? h('h3', s.asks) : null], shuffle([...own, ...chat]));
      if (over || w.job !== job) return;
      t.card.dataset.mode = 'look';
      if (!talk) { show(w); return; }
      const [text, out, good] = talk;
      w.log.push(['you', text]);
      w.says = '';
      w.state = 'works';
      w.again = '';
      w.next = clock + pause * .6;
      if (s.asks || good) {
        w.step++;
        if (!good) w.harm = out;
        else if (out) w.log.push(out);
      } else {
        bothered++;
        w.next = clock + pause;
        w.again = s.done && out ? out.replace(/[“”]/g, '') : '';
        if (!out) w.log.push(['explain', 'How it’s going']);
      }
      sound.tick();
      paint(w);
      show(w);
    }

    show = async w => {
      if (!w.job) return;
      look(w);
      const what = await ask('look', about(w), {
        done: [['Accept', 'a', 'main', 'yes'], ['Comment', 'c', '', 'talk']],
        works: [['Comment', 'c', '', 'talk']],
        asks: [['Answer', 'a', 'main', 'talk']],
      }[w.state]);
      if (what === 'talk') comment(w);
      else if (w.state === 'done') finish(w, step(w).harm || w.harm);
    };

    await new Promise(end => {
      let last = performance.now();
      let shown = '';
      timer = setInterval(() => {
        const now = performance.now();
        const dt = Math.min(.5, (now - last) / 1000);
        last = now;
        if (document.hidden) return;
        clock += dt;
        for (const w of crew) {
          if (w.state === 'works') { if (clock >= w.next) work(w); } else if (w.job) waited += dt;
        }
        const minutes = Math.min(180, clock / whole * 180);
        const text = `${time(minutes)}|${ended.length}`;
        if (text !== shown) { shown = text; t.title(`Round 3, ${ended.length} of ${tasks.length} done`, time(minutes)); }
        if (clock >= whole || crew.every(w => !w.job)) { clearInterval(timer); end(); }
      }, 100);
      show(crew[0]);
    });
    if (over) return;

    const bad = ended.filter(x => x.harm);
    const open = [...crew.filter(w => w.job), ...queue];
    sum.late += open.length;
    const minutes = Math.round(waited / whole * 180);
    const good = ended.length - bad.length;
    sound[bad.length || open.length ? 'wrong' : 'right']();
    await page('Finish', [h('p.t-cap', `${RANK[2]}, ${time(Math.min(180, clock / whole * 180))}`),
      h('h2', good === tasks.length ? 'All eight are done, and really done' : `${good} of ${tasks.length} are really done`),
      h('p.t-learned', LEARNED[2]),
      bad.length || open.length ? h('ul.t-sum',
        bad.map(x => li('harm', x.name, x.harm)),
        open.length > 3 ? li('lost', `${open.length} tasks`, 'Not done by noon.') : open.map(x => li('lost', x.name, 'Not done by noon.'))) : null,
      h('p', `All together, your workers stood still for ${plural(minutes, 'minute')} because they waited for you.${bothered > 1 ? ` And ${bothered} comments only held them up.` : ''}`)]);
  }

  t.rounds([one, two, three], sum, () => {
    const { slips, late } = sum;
    const title = slips ? `${plural(slips, 'thing')} went wrong` : late ? 'Nothing went wrong, but it took long' : 'A crew without a hitch';
    ctx.finish({
      stars: slips + late < 3 ? 3 : slips + late < 8 ? 2 : 1,
      title,
      lines: [
        'In Kiro’s conductor mode, one chat does this for you all day: it splits the goal, starts the workers, and reads what they report.',
        'What it needs from you is the goal, and how you both will see that it’s reached.',
      ],
      note: title,
    });
  });
  return () => { over = true; clearInterval(timer); t.stop(); };
}
