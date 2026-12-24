// Lab 7, "Version 2". One small app stays with you, and in version 1 it works for some of its people. Round 1: do the whole job
// of three of them in it, and say for whom it is good enough. Round 2: one message for each thing that stops somebody. The agent
// does exactly what the message says, and somebody does the job again. Round 3: the next day, in a new chat. What do you bring,
// and what is missing in the look? The app itself is version2-app.js, everything that is said stands in version2-jobs.js.
import { h, plural, shuffle, away } from '../util.js';
import { tool } from './tool.js';
import { bench } from './bench.js';
import { appFrame } from './sandbox.js';
import { hand } from './harness.js';
import { CASES, REAL, all, appFor, smallApp } from './version2-jobs.js';

const RANK = ['Round 1 of 3', 'Round 2 of 3', 'Round 3 of 3'];
const LEARNED = [
  'Do the whole job, on every screen, like the person who has it. What stops the job comes first. The rest goes on a list.',
  'What you tested, what broke, and the one thing you want next. So the agent can do the same, see the same, and know when it’s done.',
  'A new chat has its memory and what you bring, and nothing else. And “nicer” leaves the how to the agent, so name what’s missing.',
];
const TRYING = [
  'The app is real. Tap, type and save as much as you like.',
  'It isn’t pretty. There is something to say about every screen, and all of it is true.',
  'If something has to change first, that costs a day. Until then they write on paper.',
];
const PARTS = ['tested', 'broke', 'next'];
const CALLED = ['what you tested', 'what broke', 'what you want next'];

export default function (ctx) {
  const { sound, store, env } = ctx;
  const { plays = 0 } = store.state.labs.version2 || {};
  const b = bench();
  const t = tool(ctx, b.el);
  const { ask, choose, page } = t;
  const sum = { slips: 0, n: plays < CASES.length ? plays : Math.floor(Math.random() * CASES.length), ...t.kept };
  const it = CASES[sum.n];
  const { name } = it.app;
  const stuck = it.people.filter(p => p.message);
  let over = false;
  const cap = text => h('p.t-cap', text);
  const li = (state, title, text) => h('li', { 'data-state': state }, title, text ? h('small', text) : null);
  const link = ([text, url]) => h('p.t-real', away(url, {}, text));
  /** An answer was right or wrong. */
  const mark = good => { if (!good) sum.slips++; sound[good ? 'right' : 'wrong'](); };

  let turn = 0; // which app is open. The robot stops when there is another one
  function open(app, onSave) {
    turn++;
    // whoever has just clicked in the app can still answer with a key. Escape leads out of the app, like out of a field
    const onKey = key => (key === 'Escape' ? frame.el.blur() : ctx.key({ key }));
    const frame = b.open(smallApp(app), { title: name, onSave, onKey });
    return frame;
  }
  /** The robot does somebody's job in the app, for everybody to see. */
  async function walk(app, steps) {
    const frame = open(app);
    const mine = turn;
    const stopped = () => over || mine !== turn;
    await frame.ready;
    const step = hand(frame, { finger: env.reduced ? null : b.finger, pace: env.reduced ? .5 : 1.7, stopped });
    for (const s of steps) {
      if (stopped() || await step(s)) break;
      if (app.sure && (await frame.ask('look')).text?.includes('Are you sure')) await step({ tap: 'Yes' });
    }
    if (!stopped()) b.finger(null);
  }

  /* ---------- round 1: is it good enough for them? ---------- */
  async function one() {
    await page('Start', [cap(RANK[0]), h('h2', 'Is it good enough for today?'),
      h('p', `Your agent has built version 1 of ${it.about}. Today three people start to work with it. Do the whole job of each of them in the app, and then decide.`),
      h('div.t-job', cap('The rules'), t.know(TRYING))]);
    t.facts(TRYING, 'The rules');
    const report = [];
    const tries = []; // what was done in the app, each time
    let { things } = it.app;
    for (const [n, p] of it.people.entries()) {
      // Everybody finds what the one before has left there. Only what this job is about is as it was.
      const mine = p.walk.map(s => s.tap);
      things = things.map(x => (mine.includes(x.name) ? { id: x.id, ...it.app.things.find(y => y.name === x.name) } : x));
      let went = '';
      open({ ...appFor(it, 0), things }, d => { ({ things } = d); went = d.went.join('|'); });
      t.title(`Round 1, person ${n + 1} of 3`, p.who);

      const says = shuffle(p.says);
      let said = null;
      while (said === null) {
        const yes = await ask('look', [cap('The job'), h('p', p.job)], [['Good enough', 'g', 'main', true], ['Not yet', 'n', '', false]]);
        said = yes ? '' : await choose('comment', h('h3', 'What has to change first?'), says.map(s => [s, s]), true);
      }
      if (over) return;
      tries.push(went);
      const good = said === (p.fine ? '' : p.says[0]);
      const did = tries.some(x => p.did.test(x));
      const guess = good && !did;
      mark(good && did);
      if (p.fine ? !did : !good || !did) walk(appFor(it, n), p.walk); // whoever hasn't seen it sees it now
      report.push(li(guess ? 'lost' : good ? 'good' : 'harm', p.name, `${guess ? 'A guess. ' : ''}${p.fine ? 'Version 1 was good enough.' : p.stops}`));
      const title = guess ? 'Right, but it was a guess.'
        : p.fine ? (good ? 'It’s good enough.' : 'True, and it can wait.')
          : good ? `That’s what stops ${p.name}.` : said ? 'True, but it isn’t what comes first.' : `${p.name} gets stuck.`;
      const text = p.fine ? (guess ? p.undone : p.fine[good ? 0 : 1]) : guess ? `${p.undone} ${p.harm}` : did ? p.harm : `${p.harm} ${p.undone}`;
      await ask('told', [h('h3', title), h('p', text)], [[n < 2 ? 'Next person' : 'Go on', 'enter', 'main']]);
      if (over) return;
    }
    b.clear();
    const [guesses, right] = ['lost', 'good'].map(state => report.filter(x => x.dataset.state === state).length);
    const hits = ['none of them', 'one of three', 'two of three', 'all three'][guesses + right];
    const how = guesses + right === 1 ? 'it was a guess' : !right ? 'only by guessing' : guesses === 1 ? 'one was a guess' : 'two were guesses';
    await page('Next round', [cap(RANK[0]), h('h2', guesses ? `${hits[0].toUpperCase()}${hits.slice(1)} right, but ${how}` : `You judged ${hits} right`),
      h('p.t-learned', LEARNED[0]), h('ul.t-sum', report), link(REAL.user)]);
  }

  /* ---------- round 2: one message for each repair ---------- */
  const whole = said => h('p.v-said', said.map(x => `${x[0]} `));
  /** While a part is being written, only the one next to it is there to read. So the card stays small. */
  const near = (said, n) => {
    if (said[n - 1]) return h('p.v-said', n > 1 && '… ', said[n - 1][0], ' …');
    return said[n + 1] ? h('p.v-said', '… ', said[n + 1][0]) : null;
  };
  /** Put the message together, part by part, and read it as a whole before it goes out. */
  async function write(said, ways, parts, failed) {
    for (;;) {
      for (let k = 0; k < parts.length;) {
        const part = parts[k];
        said[part] = null;
        const way = await choose('write', [cap(`Your message: ${CALLED[part]}`), near(said, part)], ways[part].map(x => [x[0], x, failed.has(x)]), k > 0);
        if (over) return;
        if (way) said[part] = way;
        k += way ? 1 : -1;
      }
      if (await ask('send', [cap('Your message'), whole(said)], [['Send', 'enter', 'main', true], ['Change it', 'c', '', false]]) || over) return;
    }
  }
  async function two() {
    await page('Start', [cap(RANK[1]), h('h2', 'One message, one repair'),
      h('p', 'Two things stop somebody, so they come first. Write one message to the agent for each. It does exactly what the message says. Then the job is done once more, and you see what has changed.'),
      h('div.t-job', cap('What stops them'), t.know(stuck.map(p => `${p.name}: ${p.stops}`)))]);
    const report = [];
    for (const [i, p] of stuck.entries()) {
      if (over) return;
      const n = it.people.indexOf(p);
      const now = appFor(it, n, stuck.slice(i));
      const well = appFor(it, n, stuck.slice(i + 1));
      const right = PARTS.map(k => p.message[k][0]);
      const ways = PARTS.map(k => shuffle(p.message[k]));
      const said = [null, null, null];
      const failed = new Set();
      let parts = [0, 1, 2];
      t.title(`Round 2, message ${i + 1} of 2`, p.who);
      t.facts([p.job, p.stops], 'The job');
      for (let last = false; ; last = true) {
        walk(now, p.walk);
        await write(said, ways, parts, failed);
        if (over) return;
        const wrong = said.filter(x => x[1]);
        const [tested] = said;
        ask('again', [cap('The agent says'), h('h3', '“Done. It works now.”'), h('p', `${p.name} does the job once more.`)], []);
        await walk(all(...wrong.map(x => x[2]))(tested[1] ? now : well), p.walk);
        if (over) return;
        const good = !wrong.length;
        mark(good);
        if (!good) {
          await ask('told', [h('h3', !tested[1] ? 'Repaired, but something else has changed.' : wrong.length > 1 ? 'Still broken, and something else has changed.' : 'It’s still broken.'),
            h('ul.t-sum', wrong.map(x => li('harm', `“${x[0]}”`, x[1])))], [[last ? 'What would have helped?' : 'Take it back, write again', 'enter', 'main']]);
          if (over) return;
        }
        if (good || last) {
          if (!good) walk(well, p.walk);
          report.push(li(good ? (last ? 'lost' : 'good') : 'harm', p.name, right.map(x => x[0]).join(' ')));
          await ask('told', [h('h3', good ? `Nothing stops ${p.name} any more.` : 'This would have helped.'), good ? null : whole(right), h('p', p.message.done)], [[i ? 'Go on' : 'Next message', 'enter', 'main']]);
          break;
        }
        parts = [0, 1, 2].filter(k => wrong.includes(said[k]));
        for (const x of wrong) failed.add(x);
        for (const k of parts) said[k] = null;
      }
    }
    if (over) return;
    b.clear();
    const first = report.filter(x => x.dataset.state === 'good').length;
    await page('Next round', [cap(RANK[1]), h('h2', ['Two messages that work', 'One worked right away', 'Both worked right away'][first]),
      h('p.t-learned', LEARNED[1]), h('ul.t-sum', report), link(REAL.saw)]);
  }

  /* ---------- round 3: the next day, in a new chat ---------- */
  async function three() {
    const { chat, looks } = it;
    const on = new Set();
    await page('Start the chat', () => {
      const rows = shuffle(chat.notes).map((note, n) => {
        const row = h('button.t-set', { type: 'button', role: 'switch', 'data-key': String(n + 1), 'aria-checked': 'false', onclick: () => {
          if (!on.delete(note)) on.add(note);
          row.setAttribute('aria-checked', String(on.has(note)));
          sound.tick();
        } }, h('i'), h('span', note.text, h('small', `From ${note.from}`)));
        return row;
      });
      return h('div.t-desk',
        h('div.t-desk-a', cap(`${RANK[2]}, the next day`), h('h2', 'What do you bring?'),
          h('p', `${chat.who} says: “${chat.says}” You open a new chat, and ask for a better list. Which of these six notes does it need for that?`),
          h('div.t-job', cap('What it knows from its memory'), t.know(chat.knows))),
        h('div.t-sets.v-notes', rows));
    });
    if (over) return;
    const came = chat.notes.map(note => {
      const has = on.has(note);
      const [line, change] = (has ? note.with : note.without) || [];
      return { line, change, state: has ? (note.need ? 'good' : note.known ? 'lost' : 'harm') : note.need ? 'harm' : 'none', left: !has };
    }).filter(x => x.line);
    const wrong = came.filter(x => x.state === 'harm');
    let app = all(...came.map(x => x.change))(appFor(it, 3, []));
    sum.slips += wrong.length;
    sound[wrong.length ? 'wrong' : 'right']();
    t.title('Round 3, a new chat', name);
    t.facts(chat.knows, 'Its memory');
    open(app);
    await ask('told', [h('h3', !wrong.length ? 'It had all that it needed.' : wrong.some(x => x.left) ? 'What you don’t say, the agent decides.' : 'What you bring, it uses.'),
      h('ul.t-sum', [...wrong, ...came.filter(x => !wrong.includes(x))].map(x => li(x.state, null, x.line)))], [['Go on', 'enter', 'main']]);

    for (const [n, { says, ways }] of looks.entries()) {
      if (over) return;
      t.title(`Round 3, message ${n + 1} of 2`, name);
      const way = await choose('look', [cap(`${chat.who} says`), h('p', `“${says}”`), h('h3', 'What do you write?')], shuffle(ways).map(w => [w[0], w]));
      if (over) return;
      const good = way === ways[0];
      app = way[2](app);
      open(app);
      mark(good);
      await ask('told', [h('h3', good ? 'That was missing.' : 'That isn’t what was missing.'), h('p', way[1]), good ? null : [cap('This would have helped'), h('p.v-said', ways[0][0])]],
        [[n ? 'See both versions' : 'Go on', 'enter', 'main']]);
    }
    if (over) return;
    b.clear();
    both = [['Version 1', appFor(it, 3)], ['Your version', app]].map(([label, spec]) => mini(label, spec));
    await page('Finish', h('div.v-end', h('div', cap(RANK[2]), h('h2', 'Version 1, and yours')), h('div.v-both', both.map(m => m.el)), h('div.t-desk-a', h('p.t-learned', LEARNED[2]), link(REAL.chat))));
  }

  let both = [];
  /** A small picture of an app, and it is the app itself. */
  function mini(label, app) {
    const frame = appFrame(smallApp(app), { title: label });
    const place = h('div', { inert: true }, frame.el);
    const sized = new ResizeObserver(() => { frame.el.style.transform = `scale(${place.clientWidth / 410})`; });
    sized.observe(place);
    return { el: h('figure.v-mini', place, h('figcaption', label)), stop() { sized.disconnect(); frame.dispose(); } };
  }

  t.rounds([one, two, three], sum, () => {
    const { slips } = sum;
    const title = slips ? `A real app, with ${plural(slips, 'mistake')} on the way` : 'From very basic to a real app';
    ctx.finish({
      stars: slips < 3 ? 3 : slips < 7 ? 2 : 1,
      title,
      lines: [
        'Test it like its user, and repair first what stops the job.',
        'One message: what you tested, what broke, and the one thing you want next.',
        'A new chat gets your notes. Then name what’s missing.',
      ],
      note: slips ? plural(slips, 'mistake') : 'No mistakes',
    });
  });
  return () => { over = true; for (const m of both) m.stop(); b.stop(); t.stop(); };
}
