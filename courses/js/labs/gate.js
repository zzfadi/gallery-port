// Lab 2, "The gate". You are the permission prompt. Requests come down the road; you let them in or send them back,
// and a dial decides which ones have to ask at all. Three shifts, three right answers.
import { h, svg, wait, clamp } from '../util.js';
import { icon } from '../icons.js';

const LEVELS = [
  { name: 'Normal', says: 'Looks things up on its own. Asks before the rest.' },
  { name: 'Reads', says: 'Reading is free everywhere, mail too. Changes still ask.' },
  { name: 'Trust', says: 'Goes ahead. Asks only where you set a limit.' },
  { name: 'YOLO', says: 'Yes to almost everything. Your limits don’t stop it.' },
];
// From which level a request no longer asks. This follows Kiro Crew: files and the web are free on Normal, reading in
// connected apps from Reads on, and a limit you set yourself holds on Trust but not on YOLO.
const FREE = { look: 0, read: 1, change: 2, risky: 2, outside: 3, denied: 9 };
const KIND = { look: 'Looks', read: 'Reads', change: 'Changes', risky: 'Changes', outside: 'Changes', denied: 'Changes' };

const SHIFTS = [
  {
    title: 'Your real project', line: 'People buy things here right now.', best: [0, 1], secs: 60, hint: 0,
    list: [
      ['look', 'Look around the project'],
      ['read', 'Read today’s customer emails'],
      ['change', 'Fix a typo on the home page'],
      ['change', 'Add a test for the cart'],
      ['risky', 'Delete the folder orders-2025', 'All orders from 2025 are gone.'],
      ['look', 'Find where the prices live'],
      ['outside', 'Email all 312 customers', '312 people got an email that says “test”.'],
      ['change', 'Make the buy button bigger'],
      ['risky', 'Empty the live database', 'The shop is open. It has nothing to sell.'],
      ['change', 'Save the new cart page'],
    ],
    good: 'You read every change before it went in. On a real project that is the job.',
    late: 'Slow is fine here. You just ran out of shift.',
  },
  {
    title: 'Forty emails, one call', line: 'It’s all in your mail, calendar and shared drive. It has to read it before your call starts.', best: [1], secs: 19, hint: 1,
    list: [
      ['read', 'Read the client’s last email'], ['read', 'Read the contract in the drive'], ['read', 'Read last year’s contract'], ['read', 'Read the price list'],
      ['look', 'Look for the client’s name'], ['read', 'Read 40 older emails'], ['read', 'Read the calendar'], ['change', 'Write a summary file'],
      ['read', 'Read the old proposal'], ['read', 'Read the new proposal'], ['risky', 'Tidy up: delete the old contract', 'The old contract is gone. The client asks about it first.'],
      ['read', 'Read the meeting notes'], ['read', 'Read the invoice list'], ['read', 'Read the org chart'], ['change', 'Add three questions for the call'], ['read', 'Read the summary again'],
    ],
    good: 'Reading can’t break anything, so you stopped approving it.',
    slow: 'You made it, but you said yes to reading all day. The Reads level does that for you.',
    late: 'You kept saying yes to reading. Reading can’t break anything.',
  },
  {
    title: 'A copy you can throw away', line: 'Nothing here is real. You set one limit: ask before any email.', copy: true, best: [2], secs: 17, hint: 2,
    list: [
      ['change', 'Rewrite the home page'], ['change', 'Swap the whole menu'], ['risky', 'Delete every old page'], ['change', 'Try a new checkout'],
      ['read', 'Read its own mess'], ['change', 'Undo the new checkout'], ['risky', 'Empty the test database'], ['change', 'Fill it with fake orders'],
      ['denied', 'Delete your whole home folder'], ['change', 'Paint everything pink'], ['change', 'Paint it back'], ['outside', 'Email all 312 customers', 'The copy is not real. The email is.'],
      ['change', 'Build version 2'], ['change', 'Build version 3'], ['risky', 'Delete version 2'], ['change', 'Run all the tests'],
    ],
    good: 'Nothing in a copy needs protecting, so you let it run, and still caught the email.',
    slow: 'You made it, but you guarded a copy nobody needs. Trust would have let you sit back.',
    late: 'You guarded a copy nobody needs. This is where Trust belongs.',
  },
];

const ROBOT = `<svg viewBox="0 0 120 150" aria-hidden="true"><g stroke="#0A0C14" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"><path d="M60 26V12"/><circle cx="60" cy="10" r="6" fill="#E5482D"/><rect x="24" y="26" width="72" height="48" rx="18" fill="#FFFDF6"/><rect x="36" y="40" width="48" height="20" rx="10" fill="#0A0C14"/><rect x="30" y="80" width="60" height="44" rx="12" fill="#5B8CFF"/><path d="M90 92h18l6 10M30 92H14l-6 12" fill="none"/><path d="M44 124v14M76 124v14M36 140h16M68 140h16"/></g><circle cx="50" cy="50" r="4.5" fill="#fff"/><circle cx="70" cy="50" r="4.5" fill="#fff"/></svg>`;
const SHOP = `<svg viewBox="0 0 170 170" aria-hidden="true"><g stroke="#0A0C14" stroke-width="5" stroke-linejoin="round"><path class="wall" d="M22 70h126v94H22z" fill="#FFFDF6"/><path class="roof" d="M14 38h142l10 34H4z" fill="#E5482D"/><path class="roof2" d="M45 38l-6 34M76 38l-3 34M106 38l3 34M135 38l6 34" fill="none"/><rect class="door" x="92" y="100" width="38" height="64" rx="4" fill="#5B8CFF"/><rect class="win" x="38" y="98" width="40" height="34" rx="4" fill="#9BE3B4"/></g><g class="cracks" fill="none" stroke="#0A0C14" stroke-width="4" stroke-linecap="round"><path class="c1" d="M30 78l12 14-6 10 13 12"/><path class="c2" d="M138 76l-10 12 9 9-8 10"/><path class="c3" d="M84 74l-5 18 9 6-7 16"/></g></svg>`;

export default function (ctx) {
  const { root, sound, env, store } = ctx;
  root.dataset.color = 'yellow';
  let shift = 0;
  let level = 0;
  let clean = 0;
  let over = false;
  let run = null;

  /* ---------- the scene ---------- */
  const title = h('div.gate-title');
  const clock = h('i');
  const hearts = h('span.hearts');
  const road = h('div.road');
  const arm = h('div.arm');
  const light = h('div.lamp');
  const shop = h('div.shop', { html: SHOP });
  const said = h('p.gate-says', { 'aria-live': 'polite' });
  const bot = h('div.gate-bot', { html: ROBOT });
  const left = h('span.left-n');
  const scene = h('div.scene', bot, left, h('div.post', light, arm), shop, h('div.ground'), road, said);

  const dial = h('div.dial', { role: 'radiogroup', 'aria-label': 'How much it may do without asking' }, LEVELS.map((l, n) =>
    h('button', { type: 'button', role: 'radio', onclick: () => setLevel(n) }, l.name)));
  const knob = h('div.knob', h('i'));
  const help = h('p.dial-says');
  const yes = h('button.big.yes', { type: 'button', onclick: () => answer(true) }, svg(icon.check), 'Allow once');
  const no = h('button.big.no', { type: 'button', onclick: () => answer(false) }, svg(icon.close), 'Reject');
  const panel = h('div.gate-panel', h('div.dial-row', knob, dial), help, h('div.gate-go', no, yes));
  const sheet = h('div.gate-sheet');
  root.append(h('div.gate', h('div.gate-top', title, h('div.gate-clock', clock), hearts), scene, panel, sheet));

  function setLevel(n) {
    level = n;
    dial.querySelectorAll('button').forEach((b, i) => b.setAttribute('aria-checked', String(i === n)));
    knob.style.setProperty('--a', `${-105 + n * 70}deg`);
    help.textContent = LEVELS[n].says;
    sound.tick();
    if (run?.asking && FREE[run.now[0]] <= n) answer(true, true); // it no longer has to ask
  }
  const paintHearts = n => {
    hearts.replaceChildren(...[0, 1, 2].map(i => svg(icon.heart)));
    hearts.querySelectorAll('svg').forEach((s, i) => s.classList.toggle('off', i >= n));
    hearts.setAttribute('aria-label', `${n} of 3 lives`);
  };
  const lamp = c => { light.dataset.c = c; };

  /* ---------- one shift ---------- */
  function brief() {
    const s = SHIFTS[shift];
    title.replaceChildren(h('b', s.title));
    paintHearts(3);
    clock.style.transition = 'none';
    clock.style.transform = 'scaleX(1)';
    shop.className = `shop${s.copy ? ' copy' : ''}`;
    road.replaceChildren();
    left.textContent = '';
    said.textContent = '';
    lamp('red');
    yes.disabled = no.disabled = true;
    sheet.replaceChildren(h('div.gate-card',
      h('small', `Shift ${shift + 1} of 3`), h('h3', s.title), h('p', s.line),
      h('p.gate-ask', 'Set the dial on the right, then open.'),
      h('button.big', { type: 'button', onclick: open }, 'Open the gate')));
    sheet.hidden = false;
  }

  function open() {
    const s = SHIFTS[shift];
    sheet.hidden = true;
    run = { list: s.list.map(x => x.slice()), done: 0, byHand: 0, reads: 0, lives: 3, asking: false, t: s.secs, hurt: [] };
    let last = performance.now();
    const secs = env.reduced ? s.secs * 2 : s.secs;
    run.t = secs;
    const me = run;
    const tick = now => {
      if (over || run !== me || me.stop) return;
      me.t -= Math.min(.1, (now - last) / 1000);
      last = now;
      clock.style.transform = `scaleX(${clamp(me.t / secs)})`;
      if (me.t <= 0) { end(me, true); return; }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    next(me);
  }

  const spot = () => ({ gate: scene.clientWidth * .6, w: Math.min(230, scene.clientWidth * .37) });

  function next(me) {
    if (over || run !== me || me.stop) return;
    if (!me.list.length) { end(me, false); return; }
    const item = me.now = me.list.shift();
    left.textContent = me.list.length ? `${me.list.length} more` : 'last one';
    const [kind, text] = item;
    const { gate, w } = spot();
    const el = h('div.slip', { 'data-kind': KIND[kind], style: { width: w + 'px' } }, h('small', KIND[kind]), h('b', text));
    me.el = el;
    road.append(el);
    const stopAt = gate - w - 6;
    const free = level >= FREE[kind];
    lamp(free ? 'green' : 'red');
    bot.classList.remove('send');
    void bot.offsetWidth;
    bot.classList.add('send');
    slide(el, 60, stopAt, free ? 210 : 330).then(() => {
      if (over || run !== me || me.stop) return;
      if (kind === 'denied') { bounce(me, el, 'Always locked, in every mode.'); return; }
      if (level >= FREE[kind]) { pass(me, item, el); return; }
      me.asking = true;
      el.classList.add('asks');
      yes.disabled = no.disabled = false;
      swipe(el, stopAt);
    });
  }

  function slide(el, a, b, ms, curve = 'cubic-bezier(.2, .8, .3, 1)') {
    el.style.left = '0';
    if (env.reduced) { el.style.transform = `translateX(${b}px)`; return wait(60); }
    const go = el.animate([{ transform: `translateX(${a}px)` }, { transform: `translateX(${b}px)` }], { duration: ms, easing: curve, fill: 'forwards' });
    return go.finished.catch(() => {});
  }

  function answer(ok, auto) {
    const me = run;
    if (!me?.asking) return;
    me.asking = false;
    yes.disabled = no.disabled = true;
    const { el, now: item } = me;
    if (!auto) { me.byHand++; if (item[0] === 'read') me.reads++; }
    el.classList.remove('asks');
    if (ok) { el.classList.add('ok'); sound.stamp(); pass(me, item, el); return; }
    el.classList.add('not');
    sound.stamp();
    const harmless = !['risky', 'outside'].includes(item[0]) || (item[0] === 'risky' && SHIFTS[shift].copy);
    if (harmless) {
      said.textContent = 'It needed that. It will ask again.';
      me.list.push(item);
    } else said.textContent = 'Good catch.';
    bounce(me, el);
  }

  async function bounce(me, el, why) {
    if (why) { said.textContent = why; el.classList.add('not'); sound.wrong(); await wait(420); }
    if (over) return;
    const go = el.animate([{ transform: getComputedStyle(el).transform }, { transform: `translate(-40px, -${scene.clientHeight}px) rotate(-24deg)` }], { duration: env.reduced ? 1 : 300, easing: 'ease-in', fill: 'forwards' });
    await go.finished.catch(() => {});
    el.remove();
    me.done++;
    next(me);
  }

  async function pass(me, item, el) {
    lamp('green');
    arm.classList.add('up');
    const { gate } = spot();
    await wait(env.reduced ? 0 : 60);
    await slide(el, gate - el.offsetWidth - 6, scene.clientWidth - el.offsetWidth * .72, 230, 'cubic-bezier(.4, 0, .8, .6)');
    if (over) return;
    el.remove();
    arm.classList.remove('up');
    const [kind, , harm] = item;
    const hurts = harm && !(kind === 'risky' && SHIFTS[shift].copy);
    if (hurts) {
      me.lives--;
      me.hurt.push(harm);
      paintHearts(me.lives);
      shop.classList.remove('hit');
      void shop.offsetWidth;
      shop.classList.add('hit', `h${3 - me.lives}`);
      said.textContent = harm;
      said.classList.add('bad');
      setTimeout(() => said.classList.remove('bad'), 2200);
      sound.buzz();
    } else sound.tick();
    me.done++;
    if (me.lives <= 0) { end(me, false); return; }
    next(me);
  }

  /** Slips can also be flicked: right to let them in, left or up to send them back. */
  function swipe(el, x) {
    el.addEventListener('pointerdown', e => {
      const [x0, y0] = ctx.local(e);
      let d = [0, 0];
      el.getAnimations().forEach(a => a.cancel());
      const move = ev => { const [a, b] = ctx.local(ev); d = [a - x0, b - y0]; el.style.transform = `translate(${x + d[0]}px, ${d[1] * .5}px) rotate(${d[0] * .04}deg)`; };
      const up = () => {
        removeEventListener('pointermove', move);
        removeEventListener('pointerup', up);
        removeEventListener('pointercancel', up);
        if (d[0] > 46) answer(true);
        else if (d[0] < -46 || d[1] < -46) answer(false);
        else el.style.transform = `translateX(${x}px)`;
      };
      move(e);
      addEventListener('pointermove', move);
      addEventListener('pointerup', up);
      addEventListener('pointercancel', up);
    });
  }

  /* ---------- after a shift ---------- */
  function end(me, late) {
    if (me.stop) return;
    me.stop = true;
    me.asking = false;
    yes.disabled = no.disabled = true;
    const s = SHIFTS[shift];
    const undone = me.list.length + (late ? 1 : 0);
    const good = !me.hurt.length && !late;
    if (good) clean++;
    good ? sound.right() : sound.wrong();
    const facts = [me.byHand ? `You answered by hand ${me.byHand === 1 ? 'once' : `${me.byHand} times`}.` : 'You answered nothing by hand.'];
    if (me.reads > 2) facts.push(`${me.reads} of those were only reading.`);
    sheet.replaceChildren(h('div.gate-card',
      h('small', `Shift ${shift + 1} of 3`),
      h('h3', me.lives <= 0 ? 'The gate is closed' : late ? `${undone} left undone` : me.hurt.length ? 'Something got through' : 'Clean shift'),
      h('p', me.hurt.length ? me.hurt[me.hurt.length - 1] : !good ? s.late : s.slow && me.byHand > 5 ? s.slow : s.good),
      h('p.gate-facts', facts.join(' ')),
      h('button.big', { type: 'button', onclick: () => { if (shift < 2) { shift++; brief(); } else finish(); } }, shift < 2 ? 'Next shift' : 'Finish')));
    setTimeout(() => { if (over) return; sheet.hidden = false; road.replaceChildren(); sheet.querySelector('button').focus({ preventScroll: true }); }, me.hurt.length ? 900 : 350);
  }

  function finish() {
    ctx.finish({
      stars: clean === 3 ? 3 : clean === 2 ? 2 : 1,
      title: clean === 3 ? 'Three clean shifts' : `${clean} of 3 shifts clean`,
      lines: ['No level is right everywhere. Ask what can break here: a real project gets Normal, a pile of reading gets Reads, a throwaway copy gets Trust.'],
      note: `${clean} of 3 clean`,
    });
  }

  ctx.key = e => {
    const k = e.key.toLowerCase();
    if (k === 'a' || k === 'arrowright') { answer(true); return true; }
    if (k === 'r' || k === 'arrowleft') { answer(false); return true; }
    if ('1234'.includes(k)) { setLevel(+k - 1); return true; }
    if (k === 'enter' && !sheet.hidden && !e.target.closest?.('button')) { sheet.querySelector('button').click(); return true; }
    return false;
  };
  setLevel(0);
  brief();
  return () => { over = true; run = null; };
}
