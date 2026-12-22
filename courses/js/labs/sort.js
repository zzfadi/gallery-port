// Lab 3, "Skill, plugin or app?". Things arrive, you throw them into the right bin before the time runs out.
import { h, svg, wait, shuffle, clamp } from '../util.js';
import { icon } from '../icons.js';

const BINS = [
  { id: 'skill', name: 'Skill', is: 'one thing it knows how to do', color: '#FFD43B', key: 'text', why: 'One piece of know-how. That is a skill.' },
  { id: 'plugin', name: 'Plugin', is: 'a box of skills and tools', color: '#9BE3B4', key: 'grid', why: 'Several parts in one package. That is a plugin. Kiro calls it a power.' },
  { id: 'app', name: 'App', is: 'has its own screen', color: '#FF7A59', key: 'phone', why: 'It has pages of its own, or runs by itself. That is an app.' },
];
const THINGS = [
  ['One page on how we name our invoices', 'skill'],
  ['A calendar screen where the agent books patients', 'app'],
  ['Six skills and a server that reads Jira, in one package', 'plugin'],
  ['The steps to cut a long video into a vertical one', 'skill'],
  ['A Kiro power you import from GitHub', 'plugin'],
  ['A dashboard that refreshes itself every morning', 'app'],
  ['How to read our error codes', 'skill'],
  ['Agent instructions, four skills and an MCP server', 'plugin'],
  ['Three pages, a back end and a job that runs at night', 'app'],
  ['When to use a table, and when not to', 'skill'],
];

export default function (ctx) {
  const { root, sound, env } = ctx;
  root.dataset.color = 'forest';
  const list = [THINGS[0], ...shuffle(THINGS.slice(1))];
  let i = -1;
  let score = 0;
  let card = null;
  let open = false;
  let over = false;
  let timer = 0;

  const count = h('span.sort-n');
  const say = h('p.sort-says', { 'aria-live': 'polite' }, 'Throw the card, tap a bin, or press 1, 2, 3.');
  const place = h('div.sort-place');
  const bins = BINS.map((b, n) => h('button.bin', { type: 'button', style: { '--c': b.color }, onclick: () => send(n) },
    h('span.bin-ic', svg(icon[b.key])), h('b', b.name), h('small', b.is)));
  const bar = h('i');
  root.append(h('div.sort', h('div.sort-top', count, h('div.sort-bar', bar)), place, say, h('div.bins', bins)));

  function deal() {
    i++;
    if (i >= list.length) return done();
    count.textContent = `${i + 1} of ${list.length}`;
    const secs = Math.max(4.2, 9.5 - i * .55);
    card = h('div.thing', h('p', list[i][0]));
    place.replaceChildren(card);
    open = true;
    bar.style.transition = 'none';
    bar.style.transform = 'scaleX(1)';
    void bar.offsetWidth;
    if (!env.reduced) { bar.style.transition = `transform ${secs}s linear`; bar.style.transform = 'scaleX(0)'; }
    clearTimeout(timer);
    // with reduced motion there is no clock: thinking is allowed
    if (!env.reduced) timer = setTimeout(() => open && miss('Too slow. '), secs * 1000);
    grab(card);
  }

  const right = () => BINS.findIndex(b => b.id === list[i][1]);

  function fly(node, n, spin = 0) {
    const a = place.getBoundingClientRect();
    const b = bins[n].getBoundingClientRect();
    const [ax, ay] = ctx.view.toLocal(a.left + a.width / 2, a.top + a.height / 2);
    const [bx, by] = ctx.view.toLocal(b.left + b.width / 2, b.top + b.height * .3);
    node.style.transition = 'transform .38s cubic-bezier(.4, 0, .8, .6), opacity .12s .3s';
    node.style.transform = `translate(${bx - ax}px, ${by - ay}px) rotate(${spin}deg) scale(.18)`;
    node.style.opacity = 0;
  }

  async function send(n) {
    if (!open) return;
    if (n !== right()) return miss('', n);
    open = false;
    clearTimeout(timer);
    score++;
    fly(card, n, (n - 1) * 90);
    await wait(env.reduced ? 0 : 330);
    if (over) return;
    sound.right();
    bins[n].classList.remove('yum');
    void bins[n].offsetWidth;
    bins[n].classList.add('yum');
    say.textContent = BINS[n].why;
    await wait(env.reduced ? 900 : 620);
    if (!over) deal();
  }

  async function miss(lead, n) {
    open = false;
    clearTimeout(timer);
    sound.wrong();
    const r = right();
    if (n != null) { bins[n].classList.add('nope'); setTimeout(() => bins[n].classList.remove('nope'), 500); }
    card.style.transition = '';
    card.style.transform = '';
    card.classList.add('wrong');
    say.textContent = lead + BINS[r].why;
    bins[r].classList.add('here');
    await wait(1900);
    if (over) return;
    fly(card, r);
    await wait(380);
    bins[r].classList.remove('here');
    if (!over) deal();
  }

  /** Pick the card up and throw it. The direction it leaves in decides the bin. */
  function grab(node) {
    node.addEventListener('pointerdown', e => {
      if (!open) return;
      const [x0, y0] = ctx.local(e);
      let p = [[x0, y0, e.timeStamp]];
      node.style.transition = 'none';
      node.classList.add('held');
      const move = ev => {
        const [x, y] = ctx.local(ev);
        p.push([x, y, ev.timeStamp]);
        if (p.length > 5) p.shift();
        node.style.transform = `translate(${x - x0}px, ${y - y0}px) rotate(${clamp((x - x0) * .09, -24, 24)}deg)`;
        aim(x - x0, y - y0);
      };
      const up = ev => {
        removeEventListener('pointermove', move);
        removeEventListener('pointerup', up);
        removeEventListener('pointercancel', up);
        node.classList.remove('held');
        bins.forEach(b => b.classList.remove('aim'));
        if (!open) return;
        const [x, y] = ctx.local(ev);
        const [px, py, pt] = p[0];
        const dt = Math.max(12, ev.timeStamp - pt);
        const n = target((x - x0) + (x - px) / dt * 130, (y - y0) + (y - py) / dt * 130);
        if (n == null) { node.style.transition = ''; node.style.transform = ''; } else send(n);
      };
      addEventListener('pointermove', move);
      addEventListener('pointerup', up);
      addEventListener('pointercancel', up);
    });
  }
  function target(dx, dy) {
    if (Math.hypot(dx, dy) < 74) return null;
    if (dy < -Math.abs(dx) * .4) return null;
    return dx < -Math.max(42, dy * .42) ? 0 : dx > Math.max(42, dy * .42) ? 2 : 1;
  }
  const aim = (dx, dy) => { const n = target(dx, dy); bins.forEach((b, k) => b.classList.toggle('aim', k === n)); };

  function done() {
    place.replaceChildren();
    ctx.finish({
      stars: score >= 9 ? 3 : score >= 7 ? 2 : 1,
      title: score === list.length ? 'All in the right place' : `${score} of ${list.length}`,
      lines: ['A skill is one thing the agent knows. A plugin is a box of those. An app gives the agent a place to work.'],
      note: `${score} of ${list.length} right`,
    });
  }

  ctx.key = e => {
    const n = { 1: 0, 2: 1, 3: 2, ArrowLeft: 0, ArrowDown: 1, ArrowRight: 2 }[e.key];
    if (n == null) return false;
    send(n);
    return true;
  };
  deal();
  return () => { over = true; clearTimeout(timer); };
}
