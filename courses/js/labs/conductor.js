// Lab 6, "Conductor". One goal, twelve tasks, up to four workers at once.
// You learn the four habits from the lesson by needing them: separate copies, the bell, steering by comment, and cost.
import { h, svg, wait, clamp, pick } from '../util.js';
import { icon } from '../icons.js';

// area = the folder a task works in. needs = tasks that must be done first. hard = slow for the cheap model.
const TASKS = [
  { id: 'plan', col: 0, row: 1, name: 'Write the plan', area: 'docs', size: 3 },
  { id: 'menu', col: 1, row: 0, name: 'Menu page', area: 'pages', size: 7, needs: ['plan'] },
  { id: 'cart', col: 1, row: 1, name: 'Order button', area: 'pages', size: 6, needs: ['plan'] },
  { id: 'data', col: 1, row: 2, name: 'Order database', area: 'server', size: 8, hard: true, needs: ['plan'] },
  { id: 'photos', col: 2, row: 0, name: 'Food photos', area: 'pages', size: 6, needs: ['menu'] },
  { id: 'pay', col: 2, row: 1, name: 'Payment', area: 'server', size: 9, hard: true, needs: ['cart', 'data'] },
  { id: 'mail', col: 2, row: 2, name: 'Receipt by email', area: 'server', size: 6, needs: ['data'] },
  { id: 'look', col: 3, row: 0, name: 'Phone layout', area: 'pages', size: 6, needs: ['photos'] },
  { id: 'test', col: 3, row: 1, name: 'Test an order', area: 'tests', size: 7, needs: ['pay'] },
  { id: 'help', col: 3, row: 2, name: 'Help page', area: 'docs', size: 5, needs: ['mail'] },
  { id: 'fix', col: 4, row: 0, name: 'Fix what broke', area: 'tests', size: 6, needs: ['test', 'look'] },
  { id: 'ship', col: 4, row: 1, name: 'Turn it on', area: 'server', size: 4, needs: ['fix', 'help'] },
];
const COST = .8; // credits a second for one worker on Auto
const FACES = ['#FFD43B', '#FF7A59', '#B7A8FF', '#9BE3B4'];
const DRIFT = {
  menu: ['Adding a page about the history of soup', 'No history page. Just today’s menu.'],
  mail: ['Writing the receipt as a poem', 'Plain receipt, please. No poem.'],
  look: ['Making every button spin', 'Buttons stay still.'],
};
const ASKS = {
  cart: { q: 'Can people order for tomorrow?', a: ['Yes, up to a week', 'Just decide for me'], good: 0 },
  pay: { q: 'Which cards should I accept?', a: ['All of them, plus crypto', 'The two in the plan'], good: 1 },
  test: { q: 'The test order is still open. Delete it?', a: ['Yes, it is only a test', 'Delete all orders'], good: 0 },
};

export default function (ctx) {
  const { root, sound, env } = ctx;
  root.dataset.color = 'blue';
  const T = new Map(TASKS.map(t => [t.id, { ...t, needs: t.needs || [], state: 'wait', part: 0 }]));
  let copies = false;
  let strong = false;
  let credits = 100;
  let clock = 0;
  let over = false;
  let paused = true;
  let clashes = 0;
  let bells = [];
  let told = {};

  /* ---------- picture ---------- */
  const goal = h('b.con-goal', 'Goal: the lunch app takes orders');
  const money = h('i');
  const moneyN = h('span');
  const time = h('span.con-time', '0:00');
  const lines = svg('<svg class="con-lines" preserveAspectRatio="none" viewBox="0 0 100 100" aria-hidden="true"></svg>');
  const grid = h('div.con-grid', lines);
  const chat = h('div.con-chat', { 'aria-live': 'polite' });
  const copyB = h('button.con-switch', { type: 'button', role: 'switch', 'aria-checked': 'false', onclick: () => { copies = !copies; paint(); sound.tap(); if (copies) tell('Each new worker gets its own copy.'); } }, h('i'), h('span', 'Separate copies'));
  const autoB = h('button', { type: 'button', role: 'radio', onclick: () => { strong = false; paint(); sound.tap(); } }, 'Auto', h('small', '1×'));
  const bigB = h('button', { type: 'button', role: 'radio', onclick: () => { strong = true; paint(); sound.tap(); } }, 'Strong', h('small', '2×'));
  const bell = h('button.con-bell', { type: 'button', onclick: () => openBell() }, svg(icon.bell), h('b'));
  const pop = h('div.con-pop', { hidden: true });
  root.append(h('div.con',
    h('div.con-top', goal, time, h('span.con-money', { 'aria-label': 'Credits left' }, h('span.con-bar', money), moneyN)),
    grid,
    h('div.con-side', h('div.con-models', { role: 'radiogroup', 'aria-label': 'Model for the next worker' }, autoB, bigB), copyB, chat, bell),
    pop));

  const cells = new Map();
  for (const t of T.values()) {
    const b = h('button.task', { type: 'button', style: { gridColumn: t.col + 1, gridRow: t.row + 1 }, 'data-area': t.area, onclick: () => press(t) },
      h('span.task-n', t.name), h('span.task-a', t.area, t.hard ? h('em', 'hard') : null), h('span.task-w'), h('i.task-p'));
    cells.set(t.id, b);
    grid.append(b);
  }
  const wire = () => {
    const r = grid.getBoundingClientRect();
    if (!r.width) return;
    const at = (id, side) => { const c = cells.get(id); return [(c.offsetLeft + (side ? c.offsetWidth : 0)) / grid.clientWidth * 100, (c.offsetTop + c.offsetHeight / 2) / grid.clientHeight * 100]; };
    lines.innerHTML = [...T.values()].flatMap(t => t.needs.map(n => {
      const on = T.get(n).state === 'done' ? 'on' : '';
      if (T.get(n).col === t.col) {
        const a = cells.get(n);
        const b = cells.get(t.id);
        const x = (a.offsetLeft + a.offsetWidth / 2) / grid.clientWidth * 100;
        return `<path class="${on}" d="M${x} ${(a.offsetTop + a.offsetHeight) / grid.clientHeight * 100}V${b.offsetTop / grid.clientHeight * 100}" vector-effect="non-scaling-stroke"/>`;
      }
      const [x1, y1] = at(n, 1);
      const [x2, y2] = at(t.id, 0);
      return `<path class="${on}" d="M${x1} ${y1}C${(x1 + x2) / 2} ${y1} ${(x1 + x2) / 2} ${y2} ${x2} ${y2}" vector-effect="non-scaling-stroke"/>`;
    })).join('');
  };

  const ready = t => t.state === 'wait' && t.needs.every(n => T.get(n).state === 'done');
  const running = () => [...T.values()].filter(t => t.state === 'run');

  function paint() {
    for (const t of T.values()) {
      const b = cells.get(t.id);
      const mode = t.state === 'wait' ? (ready(t) ? 'ready' : 'wait') : t.state;
      b.dataset.s = t.drift ? 'drift' : t.ask ? 'ask' : mode;
      b.querySelector('.task-p').style.transform = `scaleX(${t.state === 'done' ? 1 : t.part})`;
      const w = b.querySelector('.task-w');
      const says = t.drift ? DRIFT[t.id][0] : t.ask ? 'Waiting for you' : t.clash ? 'Files overwritten!' : '';
      if (w.dataset.k !== `${t.face}|${says}|${t.state}`) {
        w.dataset.k = `${t.face}|${says}|${t.state}`;
        w.replaceChildren(...(t.state === 'run' ? [face(FACES[t.face], t.drift ? 'odd' : t.ask ? 'ask' : ''), says ? h('em', says) : ''] : t.state === 'done' ? [svg(icon.check)] : mode === 'ready' ? [svg(icon.play)] : []));
      }
      b.setAttribute('aria-label', `${t.name}, ${mode}${says ? ', ' + says : ''}`);
      b.toggleAttribute('aria-disabled', mode === 'wait');
    }
    copyB.setAttribute('aria-checked', String(copies));
    autoB.setAttribute('aria-checked', String(!strong));
    bigB.setAttribute('aria-checked', String(strong));
    bell.classList.toggle('on', !!bells.length);
    bell.querySelector('b').textContent = bells.length || '';
    bell.setAttribute('aria-label', bells.length ? `${bells.length} waiting for you` : 'Nothing is waiting for you');
    money.style.transform = `scaleX(${credits / 100})`;
    moneyN.textContent = `${Math.ceil(credits)} credits`;
  }

  function tell(text, kind = '') {
    chat.replaceChildren(h('p', { class: kind }, text));
  }

  /* ---------- what a tap on a task does ---------- */
  function press(t) {
    if (paused) return;
    if (t.drift) return steer(t);
    if (t.ask) return openBell(t);
    if (t.state === 'done') { tell(`${t.name} is done. Its chat is still there if you want to read it.`); return; }
    if (t.state === 'run') { tell('It is working. You can leave it alone.'); return; }
    if (!ready(t)) { tell(`First: ${t.needs.filter(n => T.get(n).state !== 'done').map(n => T.get(n).name).join(' and ')}.`); return; }
    const busy = running();
    if (busy.length >= 4) { tell('Four workers is all you have. Wait for one.'); return; }
    t.state = 'run';
    t.face = [0, 1, 2, 3].find(i => !busy.some(b => b.face === i));
    t.model = strong ? 2 : 1;
    t.copy = copies;
    t.part = t.part || 0;
    sound.tap();
    if (t.hard && !strong && !told.hard) { told.hard = 1; tell('That one is hard, and Auto will be slow at it. Strong costs 2×, but it finishes.'); }
    else if (!t.hard && strong && !told.easy) { told.easy = 1; tell('That is an easy one. Auto does it for half the credits.'); }
    // two workers in one folder
    const other = busy.find(b => b.area === t.area && !(b.copy && t.copy));
    if (other) clash(t, other);
    paint();
  }

  function clash(a, b) {
    clashes++;
    setTimeout(() => {
      if (over || a.state !== 'run' || b.state !== 'run') return;
      for (const x of [a, b]) { x.part *= .15; x.clash = true; setTimeout(() => { x.clash = false; paint(); }, 2600); }
      sound.buzz();
      grid.classList.remove('quake');
      void grid.offsetWidth;
      grid.classList.add('quake');
      tell(`Two workers, one folder (${a.area}). They wrote over each other. Turn on separate copies.`, 'bad');
      copyB.classList.add('look');
      setTimeout(() => copyB.classList.remove('look'), 4000);
      paint();
    }, 900);
  }

  function steer(t) {
    const [doing, right] = DRIFT[t.id];
    ask(`${t.name}: “${doing}”`, [
      ['Comment: ' + right, () => { t.drift = false; t.fixed = true; tell('It read your comment and changed course. Nothing was lost.'); sound.right(); }],
      ['Stop it and start over', () => { t.drift = false; t.fixed = true; t.part = 0; tell('It starts again from zero. A comment would have kept the work.', 'bad'); sound.wrong(); }],
    ]);
  }
  function openBell(t = bells[0]) {
    if (!t || paused) { if (!paused) tell('Nothing needs you right now.'); return; }
    const a = ASKS[t.id];
    ask(`${t.name} asks: ${a.q}`, a.a.map((text, i) => [text, () => {
      t.ask = false;
      t.asked = true;
      bells = bells.filter(b => b !== t);
      if (i === a.good) { tell('Clear answer. It goes on.'); sound.right(); } else { t.part = Math.max(0, t.part - .35); tell('It did what you said, and had to undo it.', 'bad'); sound.wrong(); }
    }]));
  }
  function ask(q, options) {
    pop.hidden = false;
    pop.replaceChildren(h('div.con-ask', h('b', q), options.map(([text, fn]) => h('button.option', { type: 'button', onclick: () => { pop.hidden = true; fn(); paint(); } }, text)),
      h('button.round', { type: 'button', 'aria-label': 'Later', onclick: () => { pop.hidden = true; } }, svg(icon.close))));
    pop.querySelector('.option').focus({ preventScroll: true });
  }

  /* ---------- time ---------- */
  let last = performance.now();
  let raf = 0;
  let painted = 0;
  function tick(now) {
    if (over) return;
    raf = requestAnimationFrame(tick);
    const dt = Math.min(.1, (now - last) / 1000);
    last = now;
    if (paused || document.hidden) return;
    clock += dt;
    for (const t of running()) {
      if (t.ask) continue; // it waits, and costs nothing, but nothing gets done either
      credits -= dt * t.model * COST;
      if (t.drift) continue; // busy with the wrong thing
      const speed = (t.hard ? (t.model === 2 ? 1 : .36) : 1) * (t.clash ? .2 : 1);
      t.part += dt * speed / t.size;
      if (DRIFT[t.id] && !t.fixed && !t.drift && t.part > .45) { t.drift = true; sound.tick(); if (!told.drift) { told.drift = 1; tell('One of them is off track. Tap it and leave a comment.'); } }
      if (ASKS[t.id] && !t.asked && !t.ask && t.part > .5) { t.ask = true; bells.push(t); sound.bell(); if (!told.bell) { told.bell = 1; tell('The bell: somebody needs an answer.'); } }
      if (t.part >= 1) finishTask(t);
    }
    if (credits <= 0) { credits = 0; paint(); end(false); return; }
    if (now - painted > 110) { painted = now; time.textContent = `${Math.floor(clock / 60)}:${String(Math.floor(clock % 60)).padStart(2, '0')}`; paint(); }
  }
  function finishTask(t) {
    t.state = 'done';
    t.part = 1;
    sound.tick();
    wire();
    const idle = [...T.values()].filter(ready).length;
    if (t.id === 'plan') tell('The plan is done. Three tasks are free now. Start more than one.');
    else if (idle > 1 && running().length < 2 && !told.idle) { told.idle = 1; tell('You have free workers. Give them something.'); }
    if ([...T.values()].every(x => x.state === 'done')) { paint(); setTimeout(() => over || end(true), 500); }
  }

  function end(won) {
    paused = true;
    const used = Math.round(100 - credits);
    const quick = clock < 80;
    ctx.finish({
      stars: !won ? 1 : used <= 86 && clashes < 2 && quick ? 3 : 2,
      title: won ? 'The lunch app takes orders' : 'Out of credits',
      lines: [won
        ? `Twelve tasks in ${Math.round(clock)} seconds, ${used} credits${clashes ? `, ${clashes === 1 ? 'one crash' : `${clashes} crashes`} between workers` : ', and nobody stepped on anybody'}.`
        : `${[...T.values()].filter(t => t.state === 'done').length} of 12 tasks were done. Strong on easy tasks and workers going the wrong way cost the most.`,
      'Same job, four habits: one copy each, answer the bell, steer with a comment, and only pay 2× for what is hard.'],
      note: won ? `${used} credits, ${Math.round(clock)} s` : 'Ran out of credits',
    });
  }

  function brief() {
    pop.hidden = false;
    pop.replaceChildren(h('div.con-ask.con-brief', h('b', 'Get the lunch app live.'),
      h('p', 'Tap a bright task to give it a worker. Up to four can run at once. You have 100 credits.'),
      h('button.big', { type: 'button', onclick: () => { pop.hidden = true; paused = false; last = performance.now(); tell('Start with the plan.'); } }, 'Start')));
  }

  ctx.resize = wire;
  ctx.key = e => {
    if (!pop.hidden) {
      const n = '12'.indexOf(e.key);
      const b = pop.querySelectorAll('.option')[n];
      if (b && n >= 0) { b.click(); return true; }
      return false;
    }
    if (e.key === 'c') { copyB.click(); return true; }
    if (e.key === 'b') { openBell(); return true; }
    if (e.key === 's') { (strong ? autoB : bigB).click(); return true; }
    return false;
  };
  paint();
  requestAnimationFrame(wire);
  brief();
  raf = requestAnimationFrame(tick);
  return () => { over = true; cancelAnimationFrame(raf); };
}

const face = (color, mood) => svg(`<svg class="face ${mood}" viewBox="0 0 40 40" width="26" height="26" aria-hidden="true"><circle cx="20" cy="20" r="18" fill="${color}" stroke="#050A1C" stroke-width="3"/><g fill="#050A1C">${mood === 'odd' ? '<circle cx="14" cy="17" r="4.5"/><circle cx="27" cy="19" r="2.5"/>' : '<circle cx="14" cy="18" r="3"/><circle cx="26" cy="18" r="3"/>'}</g>${mood === 'ask' ? '<circle cx="20" cy="28" r="3.5" fill="#050A1C"/>' : '<path d="M14 26c4 4 8 4 12 0" stroke="#050A1C" stroke-width="3" fill="none" stroke-linecap="round"/>'}</svg>`);
