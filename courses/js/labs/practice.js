// Practice mode: the builder without an AI. It knows six kinds of app, picks the closest one to your words,
// and fills in what it understood. Version 1 of each has a real mistake in it. The test robot really finds it.
import { inkOn, wait } from '../util.js';

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const js = v => JSON.stringify(v).replace(/</g, '\\u003c');
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);

/* ---------- what every app here shares ---------- */
const page = (s, css, body, script) => `<!DOCTYPE html>
<html lang="en">
<head>
<title>${esc(s.name)}</title>
<style>
:root { --c: ${s.color}; --k: ${inkOn(s.color)}; --ink: #1B1D24; --soft: rgba(27, 29, 36, .08); }
* { box-sizing: border-box; margin: 0; }
html { font-size: ${Math.round(16 * s.scale)}px; }
body {
  min-height: 100vh; padding: 16px; display: flex; flex-direction: column; gap: 12px; overflow-wrap: anywhere;
  background: color-mix(in srgb, var(--c) 9%, #FAF9F6); color: var(--ink); font: 450 1rem/1.4 system-ui, sans-serif;
}
button, input { font: inherit; color: inherit; border: 0; }
button { min-height: 46px; padding: 0 16px; border-radius: 12px; background: var(--c); color: var(--k); font-weight: 600; cursor: pointer; }
button:active { opacity: .75; }
button.soft { background: var(--soft); color: var(--ink); }
input { width: 100%; min-height: 46px; padding: 0 14px; border-radius: 12px; background: #fff; box-shadow: inset 0 0 0 1px rgba(27, 29, 36, .16); font-size: max(16px, 1rem); }
form, .row { display: flex; gap: 8px; align-items: center; }
form button, .row button { flex: none; }
ul { list-style: none; padding: 0; }
${css.trim()}
@media (prefers-reduced-motion: reduce) { * { animation: none !important; transition: none !important; } }
</style>
</head>
<body>
${body.trim()}
<script>
const $ = id => document.getElementById(id);
${script.trim()}
</script>
</body>
</html>`;

/* ---------- the six kinds ---------- */
const KINDS = {
  pick: {
    words: /\b(pick|picks|choose|chooses|decide|decides|random|spin|wheel|dice|whose turn|what (we|to|should)|dinner|lunch|eat)\b/g,
    spec(w, found) {
      const [name, icon, items] =
        /movie|film|watch/.test(w) ? ['Movie Night', '🍿', ['A comedy', 'Something scary', 'A classic', 'A documentary']]
        : /turn|chore|who\b/.test(w) ? ['Whose Turn', '🎯', ['Me', 'You', 'The other one']]
        : /eat|dinner|lunch|food|cook|meal|dish|restaurant/.test(w) ? ['Dinner Dice', '🍜', ['Tacos', 'Pasta', 'Curry', 'Soup']]
        : ['Pick For Me', '🎲', ['The first one', 'The second one', 'The third one']];
      return { name, icon, color: '#FFB703', items: found.length > 1 ? found : items };
    },
    plan: s => ({
      in: ['The things to choose from'], parts: ['A list you can add to', 'One big button', 'A roll that slows down'], out: ['One answer, no discussion'],
      forgot: { question: 'Can it pick the same thing twice in a row?', options: ['No, always something new', 'Yes, pure luck'] },
      checks: [
        { name: 'A new option shows up', steps: [{ type: 'Ramen', into: 'Add an option' }, { tap: 'Add' }, { see: 'Ramen' }] },
        { name: 'An empty box adds nothing', steps: [{ tap: 'Add' }, { see: `${s.items.length} options` }] },
        { name: 'The button gives one answer', steps: [{ tap: 'Pick one' }, { wait: 1500 }, { see: s.items.map(t => `It is ${t}`) }] },
      ],
      next: ['Make it purple', 'Add sushi', 'Bigger text'],
    }),
    broke: 'Tapping Add with an empty box put a blank option in the list. Now an empty box is ignored.',
    html: (s, bug) => page(s, `
main { flex: 1; min-height: 104px; display: grid; place-content: center; text-align: center; border-radius: 16px; background: #fff; padding: 14px; }
main b { font-size: 1.65rem; line-height: 1.15; font-weight: 650; letter-spacing: -.015em; }
ul { display: flex; flex-wrap: wrap; gap: 6px; }
li { display: flex; align-items: center; padding-left: 13px; border-radius: 99px; background: var(--soft); min-height: 38px; }
li button { min-height: 38px; min-width: 38px; padding: 0; background: none; color: inherit; font-size: 1.1rem; }`,
    `
<main aria-live="polite"><b id="win">?</b></main>
<button id="go">Pick one</button>
<form id="add"><input id="new" aria-label="Add an option" placeholder="Add an option" autocomplete="off"><button class="soft">Add</button></form>
<p id="count"></p>
<ul id="list"></ul>`,
    `
let items = ${js(s.items)};
let last = '';
let rolling = false;
phone.load().then(d => { if (d) { items = d.items; last = d.last; } draw(); });

function draw() {
  $('count').textContent = items.length + (items.length === 1 ? ' option' : ' options');
  $('list').replaceChildren(...items.map((text, i) => {
    const li = document.createElement('li');
    const x = document.createElement('button');
    x.textContent = '×';
    x.setAttribute('aria-label', 'Remove ' + text);
    x.onclick = () => { items.splice(i, 1); keep(); };
    li.append(text, x);
    return li;
  }));
}
function keep() { phone.save({ items, last }); draw(); }

$('add').onsubmit = e => {
  e.preventDefault();
  const text = $('new').value.trim();${bug ? '' : `
  if (!text) return;`}
  items.push(text);
  $('new').value = '';
  keep();
};
$('go').onclick = () => {
  if (rolling) return;
  const pool = ${s.answer === 1 ? 'items' : 'items.filter(t => items.length < 2 || t !== last)'};
  if (!pool.length) { $('win').textContent = 'Add something first'; return; }
  rolling = true;
  const winner = pool[Math.floor(Math.random() * pool.length)];
  let turn = 0;
  (function roll() {
    turn++;
    if (turn < 13) { $('win').textContent = items[turn % items.length]; setTimeout(roll, 25 + turn * 9); return; }
    rolling = false;
    last = winner;
    $('win').textContent = 'It is ' + winner;
    keep();
  })();
};`),
  },

  count: {
    words: /\b(count|counts|counter|track|tracks|log|habit|streak|water|how many|times|push ?ups?|cups?|glass|glasses|coffees?|pages?|walks?)\b/g,
    spec(w, found, n) {
      const [name, icon, one, many, goal] =
        /water|glass/.test(w) ? ['Water', '💧', 'glass', 'glasses', 8]
        : /coffee|espresso/.test(w) ? ['Coffee Count', '☕', 'cup', 'cups', 3]
        : /push ?ups?|workout|gym/.test(w) ? ['Push-ups', '💪', 'push-up', 'push-ups', 20]
        : /page|read|book/.test(w) ? ['Pages', '📖', 'page', 'pages', 10]
        : /walk|dog/.test(w) ? ['Dog Walks', '🐕', 'walk', 'walks', 3]
        : ['Counter', '🔢', 'more', 'today', 10];
      return { name, icon, color: '#2F6BFF', one, many, goal: n && n < 200 ? n : goal };
    },
    plan: s => ({
      in: [`One tap for each ${s.one === 'more' ? 'time' : s.one}`], parts: ['A big number', `A goal of ${s.goal}`, 'An undo button'], out: ['How far you are today'],
      forgot: { question: 'What happens at midnight?', options: ['It starts again at zero', 'It keeps adding up'] },
      checks: [
        { name: 'Two taps count as two', steps: [{ tap: `+ 1 ${s.one}` }, { tap: `+ 1 ${s.one}` }, { see: `2 of ${s.goal}` }] },
        { name: 'Undo takes one back', steps: [{ tap: `+ 1 ${s.one}` }, { tap: `+ 1 ${s.one}` }, { tap: 'Undo' }, { see: `1 of ${s.goal}` }] },
        { name: 'It never goes below zero', steps: [{ tap: 'Undo' }, { hide: '-1' }] },
      ],
      next: [`Make the goal ${s.goal + 2}`, 'Make it green', 'Bigger text'],
    }),
    broke: 'Undo could go below zero, and nobody drinks minus one. Now it stops at zero.',
    html: (s, bug) => page(s, `
#fill { position: fixed; inset: auto 0 0; z-index: -1; height: 0; background: color-mix(in srgb, var(--c) 20%, transparent); transition: height .4s; }
main { flex: 1; min-height: 120px; display: grid; place-content: center; text-align: center; }
#n { display: block; font-size: 4.4rem; line-height: 1; letter-spacing: -.04em; font-weight: 650; }
#say { min-height: 1.4em; text-align: center; }
#plus { min-height: 54px; }`,
    `
<div id="fill"></div>
<main aria-live="polite"><p><b id="n">0</b> <span id="of"></span></p></main>
<p id="say"></p>
<button id="plus">+ 1 ${esc(s.one)}</button>
<button id="undo" class="soft">Undo</button>`,
    `
const goal = ${s.goal};
const today = new Date().toDateString();
let n = 0;
phone.load().then(d => { if (d${s.answer === 1 ? '' : ' && d.day === today'}) n = d.n; draw(); });

function draw() {
  $('n').textContent = n;
  $('of').textContent = 'of ' + goal + ${js(s.many === 'today' ? ' today' : ` ${s.many}`)};
  $('fill').style.height = Math.min(100, n / goal * 100) + '%';
  $('say').textContent = n >= goal ? 'Goal reached. Well done.' : n ? (goal - n) + ' to go' : '';
}
function change(by) {
  n = ${bug ? 'n + by' : 'Math.max(0, n + by)'};
  phone.save({ n, day: today });
  draw();
}
$('plus').onclick = () => change(1);
$('undo').onclick = () => change(-1);`),
  },

  split: {
    words: /\b(split|splits|bill|bills|tip|tips|share the|owe|owes|each (one|person)|pays?|check at)\b/g,
    spec: (w, found, n) => ({ name: 'Split It', icon: '🧾', color: '#17B890', people: n > 1 && n < 9 ? n : 2 }),
    plan: s => ({
      in: ['The total', 'How many people', 'The tip'], parts: ['Plus and minus for people', 'Four tip buttons'], out: ['What each one pays'],
      forgot: { question: 'Who pays the extra cent when it does not divide evenly?', options: ['Everyone rounds up', 'The first person pays it'] },
      checks: [
        { name: '100 split fairly', steps: [{ type: '100', into: 'Total' }, { see: (100 / s.people).toFixed(2).slice(0, -1) }] },
        { name: 'Zero people does not break it', steps: [{ type: '100', into: 'Total' }, ...Array(s.people).fill({ tap: 'Fewer people' }), { hide: ['Infinity', 'NaN'] }] },
        { name: 'The tip is added', steps: [{ type: '100', into: 'Total' }, { tap: '10%' }, { see: (110 / s.people).toFixed(2).slice(0, -1) }] },
      ],
      next: ['Make it for 5 people', 'Make it orange', 'Bigger text'],
    }),
    broke: 'With zero people it divided by zero and showed “Infinity”. Now one person is the least.',
    html: (s, bug) => page(s, `
label { display: grid; gap: 5px; }
#total { font-size: 1.3rem; }
.row { justify-content: space-between; }
.row div { display: flex; align-items: center; gap: 10px; }
.row button { width: 46px; padding: 0; font-size: 1.3rem; }
#people { min-width: 1.6em; text-align: center; font-size: 1.2rem; }
.tips { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; }
.tips button { padding: 0; }
.tips button:not(.on) { background: var(--soft); color: var(--ink); }
main { margin-top: auto; padding: 14px; text-align: center; border-radius: 16px; background: #fff; }
#each { display: block; font-size: 2.4rem; line-height: 1.15; letter-spacing: -.03em; font-weight: 650; }`,
    `
<label>Total <input id="total" aria-label="Total" inputmode="decimal" placeholder="0.00" autocomplete="off"></label>
<div class="row">People <div><button id="less" aria-label="Fewer people">−</button><b id="people"></b><button id="more" aria-label="More people">+</button></div></div>
<div class="tips" id="tips" aria-label="Tip"></div>
<main aria-live="polite">Each pays <b id="each"></b><span id="note"></span></main>`,
    `
let people = ${s.people};
let tip = 0;
$('tips').append(...[0, 10, 15, 20].map(t => {
  const b = document.createElement('button');
  b.textContent = t ? t + '%' : 'No tip';
  b.onclick = () => { tip = t; draw(); };
  b.dataset.tip = t;
  return b;
}));
function draw() {
  const total = parseFloat($('total').value.replace(',', '.')) || 0;
  const cents = Math.round(total * (100 + tip));
  $('people').textContent = people;
  document.querySelectorAll('[data-tip]').forEach(b => b.classList.toggle('on', +b.dataset.tip === tip));
${s.answer === 1 ? `  const each = Math.floor(cents / people);
  const extra = cents - each * people;
  $('each').textContent = (each / 100).toFixed(2);
  $('note').textContent = extra > 0 ? 'The first person pays ' + ((each + extra) / 100).toFixed(2) : 'It divides evenly';` : `  const each = Math.ceil(cents / people);
  $('each').textContent = (each / 100).toFixed(2);
  $('note').textContent = each * people > cents ? 'Rounded up to the next cent' : 'It divides evenly';`}
}
$('total').oninput = draw;
$('less').onclick = () => { people = ${bug ? 'people - 1' : 'Math.max(1, people - 1)'}; draw(); };
$('more').onclick = () => { people = people + 1; draw(); };
draw();`),
  },

  timer: {
    words: /\b(timer|timers|focus|pomodoro|minutes?|mins?|countdown|stopwatch|break|breaks|session)\b/g,
    spec: (w, found, n) => ({ name: /focus|work|study/.test(w) ? 'Focus' : 'Timer', icon: '⏳', color: '#FF5D3A', minutes: n && n < 181 ? n : 25 }),
    plan: s => ({
      in: ['How many minutes'], parts: ['A ring that runs down', 'Start, pause and reset', 'Three quick times'], out: ['A signal when time is up'],
      forgot: { question: 'What happens when it reaches zero?', options: ['It rings and lights up', 'It starts a 5 minute break'] },
      checks: [
        { name: 'It counts down', steps: [{ tap: 'Start' }, { wait: 1300 }, { hide: `${s.minutes}:00` }] },
        { name: 'A new time starts from the top', steps: [{ tap: 'Start' }, { wait: 1200 }, { tap: '15 min' }, { wait: 500 }, { see: '15:00' }] },
        { name: 'Reset goes back to the full time', steps: [{ tap: 'Start' }, { wait: 1200 }, { tap: 'Reset' }, { see: `${s.minutes}:00` }] },
      ],
      next: ['Start at 45 minutes', 'Make it blue', 'Bigger text'],
    }),
    broke: 'Choosing a new time left the old clock running underneath. Now the old one stops first.',
    html: (s, bug) => page(s, `
main { flex: 1; display: grid; place-items: center; min-height: 150px; }
main svg { grid-area: 1 / 1; width: min(70vw, 42vh, 260px); min-width: 150px; transform: rotate(-90deg); }
circle { fill: none; stroke: var(--soft); stroke-width: 10; }
#ring { stroke: var(--c); stroke-linecap: round; stroke-dasharray: 578; transition: stroke-dashoffset .3s linear; }
#t { grid-area: 1 / 1; font-size: 2.3rem; font-weight: 650; letter-spacing: -.02em; font-variant-numeric: tabular-nums; }
.tips { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; }
.tips button { padding: 0; }
.row > button { flex: 1; }
#say { text-align: center; min-height: 1.4em; }
.done { background: var(--c); color: var(--k); }`,
    `
<main><svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="92"/><circle id="ring" cx="100" cy="100" r="92"/></svg><b id="t" role="timer"></b></main>
<p id="say" aria-live="polite"></p>
<div class="tips" id="tips"></div>
<div class="row"><button id="go">Start</button><button id="reset" class="soft">Reset</button></div>`,
    `
let minutes = ${s.minutes};
let left = minutes * 60;
let until = 0;
let clock = 0;
$('tips').append(...[5, 15, 45].map(m => {
  const b = document.createElement('button');
  b.className = 'soft';
  b.textContent = m + ' min';
  b.onclick = () => set(m);
  return b;
}));
function draw() {
  $('t').textContent = Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0');
  $('ring').style.strokeDashoffset = 578 * (1 - left / (minutes * 60));
  $('go').textContent = clock ? 'Pause' : 'Start';
}
function stop() { clearInterval(clock); clock = 0; }
function set(m) {${bug ? '' : `
  stop();`}
  minutes = m;
  left = m * 60;
  $('say').textContent = '';
  draw();
}
function tick() {
  left = Math.max(0, Math.round((until - Date.now()) / 1000));
  draw();
  if (!left) { stop(); done(); }
}
function start() {
  if (!left) left = minutes * 60;
  until = Date.now() + left * 1000;
  clock = setInterval(tick, 200);
  document.body.classList.remove('done');
}
function done() {
  ring();
${s.answer === 1 ? `  const wasBreak = $('say').textContent === 'Break';
  set(wasBreak ? ${s.minutes} : 5);
  $('say').textContent = wasBreak ? 'Break is over. Ready when you are.' : 'Break';
  if (!wasBreak) start();
  draw();` : `  $('say').textContent = 'Time is up';
  document.body.classList.add('done');
  draw();`}
}
function ring() {
  try {
    const a = new AudioContext();
    [0, .25, .5].forEach(t => {
      const o = a.createOscillator(); const g = a.createGain();
      o.frequency.value = 880; g.gain.setValueAtTime(.2, a.currentTime + t); g.gain.exponentialRampToValueAtTime(.001, a.currentTime + t + .22);
      o.connect(g).connect(a.destination); o.start(a.currentTime + t); o.stop(a.currentTime + t + .24);
    });
  } catch (e) { /* no sound here */ }
}
$('go').onclick = () => { clock ? stop() : start(); draw(); };
$('reset').onclick = () => { stop(); document.body.classList.remove('done'); set(minutes); };
draw();`),
  },

  cards: {
    words: /\b(flash ?cards?|learn|words?|vocab(ulary)?|memori[sz]e|spanish|french|german|arabic|japanese|capitals?|quiz|study)\b/g,
    spec(w) {
      const [name, icon, deck] =
        /french/.test(w) ? ['French', '🥐', [['hello', 'bonjour'], ['thank you', 'merci'], ['please', 's’il vous plaît'], ['water', 'eau'], ['bread', 'pain']]]
        : /german/.test(w) ? ['German', '🥨', [['hello', 'hallo'], ['thank you', 'danke'], ['please', 'bitte'], ['water', 'Wasser'], ['bread', 'Brot']]]
        : /arabic/.test(w) ? ['Arabic', '🌙', [['hello', 'مرحبا'], ['thank you', 'شكرا'], ['please', 'من فضلك'], ['water', 'ماء'], ['bread', 'خبز']]]
        : /japanese/.test(w) ? ['Japanese', '🍙', [['hello', 'こんにちは'], ['thank you', 'ありがとう'], ['please', 'お願いします'], ['water', '水'], ['bread', 'パン']]]
        : /capital/.test(w) ? ['Capitals', '🌍', [['Japan', 'Tokyo'], ['Egypt', 'Cairo'], ['Canada', 'Ottawa'], ['Brazil', 'Brasília'], ['Australia', 'Canberra']]]
        : ['Spanish', '🌶️', [['hello', 'hola'], ['thank you', 'gracias'], ['please', 'por favor'], ['water', 'agua'], ['bread', 'pan']]];
      return { name, icon, color: '#8A5CF6', deck };
    },
    plan: s => ({
      in: ['A tap to turn the card', 'Got it, or again'], parts: [`${s.deck.length} cards`, 'A flip', 'A count of what is left'], out: [`${s.deck.length} words you know`],
      forgot: { question: 'What happens to a card you miss?', options: ['It comes back in this round', 'It waits for the next round'] },
      checks: [
        { name: 'Turning a card shows the answer', steps: [{ tap: 'Turn the card' }, { see: s.deck[0][1] }] },
        { name: 'The next card comes up', steps: [{ tap: 'Turn the card' }, { tap: 'Got it' }, { see: s.deck[1][0] }] },
        { name: 'It ends well after the last card', steps: [...s.deck.flatMap(() => [{ tap: 'Turn the card' }, { tap: 'Got it' }]), { see: 'All done' }] },
      ],
      next: ['Make it green', 'Bigger text', 'Call it Five a Day'],
    }),
    broke: 'After the last card there was nothing left to show, so it crashed. Now it has an ending.',
    html: (s, bug) => page(s, `
#count { text-align: center; }
#card { flex: 1; display: grid; min-height: 150px; padding: 0; background: none; perspective: 900px; color: var(--ink); }
#card > span { display: grid; transform-style: preserve-3d; transition: transform .35s; }
#card.turned > span { transform: rotateY(180deg); }
#card b { grid-area: 1 / 1; display: grid; place-content: center; padding: 16px; border-radius: 16px; background: #fff; font-size: 1.75rem; line-height: 1.15; font-weight: 650; backface-visibility: hidden; -webkit-backface-visibility: hidden; }
#back { transform: rotateY(180deg); background: var(--ink) !important; color: #fff; }
#card:not(.turned) #back { visibility: hidden; transition: visibility 0s .3s; }
.row > button { flex: 1; }
.row button:disabled { opacity: .35; }`,
    `
<p id="count" aria-live="polite"></p>
<button id="card" aria-label="Turn the card"><span><b id="front"></b><b id="back"></b></span></button>
<div class="row"><button id="again" class="soft">Again</button><button id="got">Got it</button></div>`,
    `
const deck = ${js(s.deck)};
let round = deck.map((_, i) => i);
let missed = [];
let turned = false;
function draw() {
  $('card').classList.toggle('turned', turned);
  $('again').disabled = $('got').disabled = !turned;
${bug ? '' : `  if (!round.length) {
    $('count').textContent = 'All done';
    $('front').textContent = '🎉';
    $('card').setAttribute('aria-label', 'Start again');
    return;
  }
  $('card').setAttribute('aria-label', 'Turn the card');
`}  $('count').textContent = round.length + ' to go';
  const [front, back] = deck[round[0]];
  $('front').textContent = front;
  $('back').textContent = turned ? back : '';
}
$('card').onclick = () => {
  if (!round.length) round = ${s.answer === 1 ? 'missed.length ? missed.splice(0) : ' : ''}deck.map((_, i) => i);
  else turned = !turned;
  draw();
};
$('got').onclick = () => { round.shift(); turned = false; draw(); };
$('again').onclick = () => { ${s.answer === 1 ? 'missed.push(round.shift())' : 'round.splice(3, 0, round.shift())'}; turned = false; draw(); };
draw();`),
  },

  list: {
    words: /\b(list|lists|pack|packing|to ?do|todos?|checklist|grocer(y|ies)|shopping|remember|remind|forget|forgetting|chores?|routine|tasks?)\b/g,
    spec(w, found) {
      const [name, icon, items] =
        /trip|pack|travel|weekend|suitcase|holiday|vacation/.test(w) ? ['Packing List', '🧳', ['Charger', 'Passport', 'Toothbrush', 'Socks', 'Something to read']]
        : /grocer|shop|supermarket|buy/.test(w) ? ['Groceries', '🛒', ['Milk', 'Eggs', 'Bread', 'Apples']]
        : /morning|routine/.test(w) ? ['My Morning', '☀️', ['Make the bed', 'Drink water', 'Stretch', 'Breakfast']]
        : ['My List', '✅', ['The first thing', 'The second thing', 'The third thing']];
      return { name, icon, color: '#B8F25C', items: found.length > 1 ? found : items };
    },
    plan: s => ({
      in: ['Things to remember'], parts: ['A list with big ticks', 'A box to add more', 'A bar that fills up'], out: ['What is still missing'],
      forgot: { question: 'What happens when everything is ticked?', options: ['Celebrate, then start fresh', 'Keep the finished list'] },
      checks: [
        { name: 'A new thing shows up', steps: [{ type: 'Umbrella', into: 'Add a thing' }, { tap: 'Add' }, { see: 'Umbrella' }] },
        { name: 'Ticks stay when you add something', steps: [{ tap: s.items[0] }, { type: 'Umbrella', into: 'Add a thing' }, { tap: 'Add' }, { see: `1 of ${s.items.length + 1}` }] },
        { name: 'An empty box adds nothing', steps: [{ tap: 'Add' }, { see: `0 of ${s.items.length}` }] },
      ],
      next: ['Add sunscreen', 'Make it pink', 'Bigger text'],
    }),
    broke: 'Adding a thing rebuilt the list and forgot your ticks. Now it keeps them.',
    html: (s, bug) => page(s, `
#bar { height: 8px; border-radius: 99px; background: var(--soft); overflow: hidden; flex: none; }
#bar i { display: block; height: 100%; width: 0; border-radius: 99px; background: var(--c); transition: width .3s; }
#count { font-weight: 650; }
ul { display: grid; gap: 6px; }
li button { width: 100%; padding: 6px 13px; display: flex; align-items: center; gap: 11px; text-align: left; background: #fff; color: var(--ink); font-weight: 450; }
li i { flex: none; width: 22px; height: 22px; border-radius: 50%; border: 2px solid var(--ink); display: grid; place-items: center; font: 700 13px/1 system-ui; }
[aria-checked=true] { opacity: .6; text-decoration: line-through; }
[aria-checked=true] i { background: var(--ink); color: #fff; }
form { position: sticky; bottom: 0; margin-top: auto; padding: 8px 0 0; }`,
    `
<p id="count" aria-live="polite"></p>
<div id="bar"><i></i></div>
<ul id="list"></ul>
<button id="fresh" hidden>Start fresh</button>
<form id="add"><input id="new" aria-label="Add a thing" placeholder="Add a thing" autocomplete="off"><button>Add</button></form>`,
    `
let items = ${js(s.items)}.map(text => ({ text, done: false }));
phone.load().then(d => { if (d) items = d; draw(); });

function draw() {
  const done = items.filter(i => i.done).length;
  const all = items.length > 0 && done === items.length;
  $('count').textContent = all ? ${s.answer === 1 ? "'Everything is done'" : "'That is everything 🎉'"} : done + ' of ' + items.length;
  $('bar').firstChild.style.width = (items.length ? done / items.length * 100 : 0) + '%';
  $('fresh').hidden = !all${s.answer === 1 ? ' || true' : ''};
  $('list').replaceChildren(...items.map(item => {
    const li = document.createElement('li');
    const b = document.createElement('button');
    const tick = document.createElement('i');
    tick.textContent = item.done ? '✓' : '';
    b.setAttribute('role', 'checkbox');
    b.setAttribute('aria-checked', item.done);
    b.setAttribute('aria-label', item.text);
    b.append(tick, item.text);
    b.onclick = () => { item.done = !item.done; keep(); };
    li.append(b);
    return li;
  }));
}
function keep() { phone.save(items); draw(); }

$('add').onsubmit = e => {
  e.preventDefault();
  const text = $('new').value.trim();
  if (!text) return;
  items = [...items${bug ? '.map(i => ({ text: i.text, done: false }))' : ''}, { text, done: false }];
  $('new').value = '';
  keep();
};
$('fresh').onclick = () => { items.forEach(i => { i.done = false; }); keep(); };`),
  },
};

/* ---------- from words to one of the six ---------- */
const COLORS = {
  red: '#E5383B', orange: '#FF8C1A', yellow: '#FFD43B', green: '#2EB872', mint: '#9BE3B4', blue: '#2F6BFF', navy: '#14275E', purple: '#8A5CF6', violet: '#6D4AE8',
  pink: '#FF7AB6', white: '#FFFFFF', black: '#14161F', dark: '#14161F', gold: '#F0B429', brown: '#7A4E2D', grey: '#6B7280', gray: '#6B7280', teal: '#0FA3A3',
};
const listIn = words => {
  const part = words.match(/(?::|\blike\b|\bwith\b|\bfrom\b|\bsuch as\b)\s*([^.!?]+)/i)?.[1] || '';
  const items = part.split(/,|\band\b|\bor\b/).map(t => cap(t.trim())).filter(t => t && t.length < 26);
  return part.includes(',') && items.length > 1 ? items.slice(0, 8) : [];
};
export function closest(words) {
  const w = words.toLowerCase();
  const scores = Object.entries(KINDS).map(([kind, k]) => [kind, (w.match(k.words) || []).length]);
  const [kind, best] = scores.reduce((a, b) => (b[1] > a[1] ? b : a));
  return best ? kind : 'list';
}

/** What people often ask for and version 1 can do without. */
const LATER = [
  [/\b(log ?in|accounts?|passwords?|sign ?up)\b/i, 'accounts'], [/\b(share|sharing|everybody|online|internet|website)\b/i, 'sharing it with others'],
  [/\b(photos?|pictures?|images?)\b/i, 'photos'], [/\b(statistics?|charts?|history|reports?)\b/i, 'statistics'],
  [/\b(reminders?|notifications?|notify)\b/i, 'reminders'], [/\bdark mode\b/i, 'dark mode'],
];
const NAMES = { pick: 'a picker', count: 'a counter', split: 'a bill splitter', timer: 'a timer', cards: 'flashcards', list: 'a checklist' };

/** One of the six as it is, with the mistake in it or without. Round 2 of the lab gives them to people to try. */
export function sample(words, bug) {
  const kind = closest(words);
  const s = { kind, scale: 1, answer: 0, ...KINDS[kind].spec(words, [], 0) };
  return { name: s.name, html: KINDS[kind].html(s, bug), broke: KINDS[kind].broke };
}

/** The builder's four jobs, done without an AI. Same shape as the one in claude.js. */
export function practice() {
  let s = null;
  const build = bug => KINDS[s.kind].html(s, bug);
  return {
    kind: 'practice',
    async plan(words) {
      const kind = closest(words);
      const n = +(words.match(/\d+/) || [])[0] || 0;
      s = { kind, scale: 1, answer: 0, ...KINDS[kind].spec(words.toLowerCase(), listIn(words), n) };
      await wait(700);
      const later = LATER.filter(([asked]) => asked.test(words)).map(x => x[1]);
      return { name: s.name, icon: s.icon, color: s.color, later, note: `Practice mode has six ready-made builds. Yours is closest to ${NAMES[kind]}.`, ...KINDS[kind].plan(s) };
    },
    async write(plan, answer, { onText } = {}) {
      s.answer = Math.max(0, plan.forgot.options.indexOf(answer));
      const html = build(true);
      for (let i = 0; onText && i < html.length; i += 190) { onText(html.slice(0, i)); await wait(34); }
      return html;
    },
    async repair(html, failures, { onText } = {}) {
      const fixed = build(false);
      onText?.(fixed);
      await wait(1100);
      return { html: fixed, say: KINDS[s.kind].broke };
    },
    async change(html, comment) {
      const next = understand(comment, s);
      await wait(700);
      if (!next) return { no: 'Practice mode understands a color, bigger or smaller, a new name, a new number, and adding or removing things.' };
      s = next.s;
      return { html: build(false), say: next.say, name: s.name, color: s.color, checks: KINDS[s.kind].plan(s).checks };
    },
  };
}

function understand(comment, s) {
  const text = comment.trim();
  const w = text.toLowerCase();
  const color = Object.keys(COLORS).find(c => new RegExp(`\\b${c}\\b`).test(w));
  const name = text.match(/\b(?:call it|name it|rename (?:it )?(?:to)?|title(?: it)?)\s+["“']?([^"”'.!]{1,24})/i)?.[1]?.trim();
  const n = +(w.match(/\d+/) || [])[0];
  if (name) return { s: { ...s, name: cap(name) }, say: `It is called ${cap(name)} now.` };
  if (color) return { s: { ...s, color: COLORS[color] }, say: `It is ${color} now.` };
  if (/\b(bigger|larger|big|huge|large)\b/.test(w)) return { s: { ...s, scale: Math.min(1.3, s.scale + .15) }, say: 'Everything is bigger now.' };
  if (/\b(smaller|small|tiny)\b/.test(w)) return { s: { ...s, scale: Math.max(.9, s.scale - .1) }, say: 'Everything is smaller now.' };
  if (n && s.kind === 'count') return { s: { ...s, goal: Math.min(500, n) }, say: `The goal is ${Math.min(500, n)} now.` };
  if (n && s.kind === 'timer') return { s: { ...s, minutes: Math.min(180, n) }, say: `It starts at ${Math.min(180, n)} minutes now.` };
  if (n && s.kind === 'split') return { s: { ...s, people: Math.min(8, Math.max(1, n)) }, say: `It starts with ${Math.min(8, Math.max(1, n))} people now.` };
  const more = text.match(/\badd\s+(.{2,80})/i)?.[1];
  if (more && s.items) {
    const items = more.replace(/[.!]$/, '').split(/,|\band\b/i).map(t => cap(t.trim())).filter(t => t && t.length < 30).slice(0, 5);
    if (items.length) return { s: { ...s, items: [...s.items, ...items] }, say: `Added ${items.join(', ')}.` };
  }
  const less = text.match(/\b(?:remove|delete|take out|no)\s+(.{2,40})/i)?.[1]?.toLowerCase().replace(/[.!]$/, '');
  if (less && s.items && s.items.length > 2) {
    const items = s.items.filter(t => !t.toLowerCase().includes(less));
    if (items.length < s.items.length) return { s: { ...s, items }, say: `Removed ${less}.` };
  }
  return null;
}
