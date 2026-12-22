// Lab 1, "One swap". A robot is a flip book of three parts: model, harness, tools.
// Each job fails because of exactly one of them. Change one part, run it again.
import { h, svg, wait, plural } from '../util.js';
import { icon } from '../icons.js';

const S = 'stroke="#140C33" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"';
const band = inner => `<svg viewBox="0 0 300 120" preserveAspectRatio="xMidYMid meet" aria-hidden="true">${inner}</svg>`;

const PARTS = {
  model: {
    label: 'Model', name: 'model',
    list: {
      words: { text: 'reads words', art: band(`<g ${S}><path d="M136 118V98h28v20" fill="#8F7BFF"/><rect x="84" y="20" width="132" height="80" rx="24" fill="#FFD43B"/><rect x="102" y="40" width="96" height="40" rx="12" fill="#FFFDF6"/><path d="M116 53h26M116 66h18M158 53h26M158 66h18" stroke-width="6"/><path d="M150 20V8" /><circle cx="150" cy="7" r="6" fill="#FF7A59"/></g>`) },
      eyes: { text: 'sees pictures', art: band(`<g ${S}><path d="M136 118V98h28v20" fill="#8F7BFF"/><rect x="78" y="18" width="144" height="82" rx="41" fill="#FFD43B"/><circle cx="122" cy="59" r="27" fill="#FFFDF6"/><circle cx="178" cy="59" r="27" fill="#FFFDF6"/><circle cx="127" cy="59" r="12" fill="#140C33"/><circle cx="183" cy="59" r="12" fill="#140C33"/><path d="M64 40l12 8M236 40l-12 8M60 62h12M240 62h-12"/></g><circle cx="131" cy="54" r="4" fill="#fff"/><circle cx="187" cy="54" r="4" fill="#fff"/>`) },
      fast: { text: 'is small and quick', art: band(`<g ${S}><path d="M136 118V98h28v20" fill="#8F7BFF"/><rect x="112" y="44" width="76" height="56" rx="20" fill="#FFD43B"/><circle cx="136" cy="70" r="7" fill="#140C33"/><circle cx="164" cy="70" r="7" fill="#140C33"/><path d="M150 44V24"/><path d="M108 22c14-9 28-3 42 2 14-9 28-9 42-2-14 9-28 9-42 2-14 5-28 7-42-2Z" fill="#FF7A59"/><path d="M58 60h30M66 76h20M46 90h36"/></g>`) },
    },
  },
  harness: {
    label: 'Harness', name: 'harness',
    list: {
      chat: { text: 'answers, then waits', art: band(`<g ${S}><path d="M136 0v14h28V0" fill="#8F7BFF"/><path d="M92 14h116a18 18 0 0 1 18 18v52a18 18 0 0 1-18 18h-66l-22 18V102H92a18 18 0 0 1-18-18V32a18 18 0 0 1 18-18Z" fill="#FF7A59"/><path d="M112 102h76v18h-76z" fill="#8F7BFF"/><path d="M92 14h116a18 18 0 0 1 18 18v52a18 18 0 0 1-18 18H92a18 18 0 0 1-18-18V32a18 18 0 0 1 18-18Z" fill="#FF7A59"/></g><g fill="#140C33"><circle cx="120" cy="58" r="8"/><circle cx="150" cy="58" r="8"/><circle cx="180" cy="58" r="8"/></g>`) },
      loop: { text: 'keeps going alone', art: band(`<g ${S}><path d="M136 0v14h28V0" fill="#8F7BFF"/><path d="M112 100h76v20h-76z" fill="#8F7BFF"/><rect x="74" y="12" width="152" height="90" rx="22" fill="#FF7A59"/><circle cx="150" cy="57" r="33" fill="#FFFDF6"/><path d="M132 50a20 20 0 0 1 35-6m1-13v14h-14M168 64a20 20 0 0 1-35 6m-1 13V69h14" fill="none" stroke-width="6"/><path d="M92 34v0M92 57v0M92 80v0M208 34v0M208 57v0M208 80v0" stroke-width="10"/></g>`) },
      editor: { text: 'works next to you', art: band(`<g ${S}><path d="M136 0v14h28V0" fill="#8F7BFF"/><path d="M112 100h76v20h-76z" fill="#8F7BFF"/><rect x="74" y="12" width="152" height="90" rx="22" fill="#FF7A59"/><rect x="92" y="28" width="116" height="58" rx="9" fill="#140C33"/></g><path d="M104 42h32M112 54h54M112 66h38M104 76h22" stroke="#9BE3B4" stroke-width="5" stroke-linecap="round"/><path d="M176 40v14" stroke="#FFD43B" stroke-width="5" stroke-linecap="round"/>`) },
    },
  },
  tools: {
    label: 'Tools', name: 'tools',
    list: {
      none: { text: 'none', art: band(`<g ${S}><path d="M112 0h76v12h-76z" fill="#8F7BFF"/><path d="M112 22H76v34M188 22h36v34" fill="none" stroke-width="16"/><path d="M112 22H76v34M188 22h36v34" fill="none" stroke="#3DDC84" stroke-width="7"/><path d="M100 10h100v52a24 24 0 0 1-24 24h-52a24 24 0 0 1-24-24z" fill="#3DDC84"/><path d="M116 88l-8 26h26l4-26M184 88l8 26h-26l-4-26" fill="#8F7BFF"/><path d="M66 60h20M214 60h20" stroke-width="7"/></g>`) },
      files: { text: 'files and terminal', art: band(`<g ${S}><path d="M112 0h76v12h-76z" fill="#8F7BFF"/><path d="M112 22H70v24M188 22h42v24" fill="none" stroke-width="16"/><path d="M112 22H70v24M188 22h42v24" fill="none" stroke="#3DDC84" stroke-width="7"/><path d="M100 10h100v52a24 24 0 0 1-24 24h-52a24 24 0 0 1-24-24z" fill="#3DDC84"/><path d="M116 88l-8 26h26l4-26M184 88l8 26h-26l-4-26" fill="#8F7BFF"/><path d="M34 52h24l8 9h32v38H34z" fill="#FFD43B"/><rect x="204" y="52" width="60" height="46" rx="7" fill="#140C33"/></g><path d="M214 64l9 8-9 8M230 82h16" stroke="#9BE3B4" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`) },
      web: { text: 'a browser', art: band(`<g ${S}><path d="M112 0h76v12h-76z" fill="#8F7BFF"/><path d="M112 22H70v24M188 22h42v24" fill="none" stroke-width="16"/><path d="M112 22H70v24M188 22h42v24" fill="none" stroke="#3DDC84" stroke-width="7"/><path d="M100 10h100v52a24 24 0 0 1-24 24h-52a24 24 0 0 1-24-24z" fill="#3DDC84"/><path d="M116 88l-8 26h26l4-26M184 88l8 26h-26l-4-26" fill="#8F7BFF"/><circle cx="66" cy="76" r="27" fill="#9CC2FF"/><path d="M39 76h54M66 49c-16 16-16 38 0 54M66 49c16 16 16 38 0 54" fill="none" stroke-width="4"/><path d="M216 50l46 20-19 6-8 19z" fill="#FFFDF6"/></g>`) },
    },
  },
};

const JOBS = [
  {
    job: 'Rename the 40 photos in my Trip folder.',
    start: { model: 'eyes', harness: 'loop', tools: 'none' }, fix: ['tools', 'files'],
    fail: 'I know exactly how to do this. I just have nothing to do it with.',
    won: 'Done. 40 photos, 40 good names.',
    says: {
      'tools:web': 'I found 12 articles about naming photos. Your folder has not changed.',
      model: 'A different brain, the same problem. I still can’t touch your files.',
      'harness:chat': 'Here is a lovely list of 40 names. You can type them in yourself.',
      'harness:editor': 'I am right next to you, and I still can’t open the folder.',
    },
    lesson: 'It was the tools.',
  },
  {
    job: 'Check all 82 pages of my site tonight, while I sleep.',
    start: { model: 'words', harness: 'chat', tools: 'web' }, fix: ['harness', 'loop'],
    fail: 'Page 1 looks good! Shall I look at page 2? … Hello?',
    won: 'Good morning. 82 pages checked, 3 links are broken.',
    says: {
      'harness:editor': 'Ready when you are! Open page 2 and I will help. You were asleep, so I waited.',
      model: 'Page 1 looks good, and I noticed it much better. Shall I look at page 2?',
      tools: 'Now I can’t open a website at all. Shall I try again tomorrow?',
    },
    lesson: 'It was the harness.',
  },
  {
    job: 'Which tooth in this picture needs a look?',
    picture: true,
    start: { model: 'words', harness: 'loop', tools: 'files' }, fix: ['model', 'eyes'],
    fail: 'I opened tooth.png. It starts with “‰PNG”. Is that the tooth?',
    won: 'The second one from the left. There is a dark spot near the top.',
    says: {
      'model:fast': 'I opened it twice as fast. I still only read words.',
      'tools:web': 'I found three million teeth online. None of them is yours.',
      'tools:none': 'Now I can’t even open the picture.',
      harness: 'Could you describe the picture to me? In words, please.',
    },
    lesson: 'It was the model.',
  },
];
const ORDER = ['model', 'harness', 'tools'];
const TOOTH = '<svg viewBox="0 0 120 44" width="112" height="41" aria-hidden="true"><rect width="120" height="44" rx="8" fill="#0B1220"/><g fill="#CFE3F7"><path id="t" d="M12 9c4-3 7 0 10 0s6-3 10 0c4 3 3 9 1 13-1 4-1 13-5 14-3 0-3-8-6-8s-3 8-6 8c-4-1-4-10-5-14-2-4-3-10 1-13z"/><path d="M39 9c4-3 7 0 10 0s6-3 10 0c4 3 3 9 1 13-1 4-1 13-5 14-3 0-3-8-6-8s-3 8-6 8c-4-1-4-10-5-14-2-4-3-10 1-13z"/><path d="M66 9c4-3 7 0 10 0s6-3 10 0c4 3 3 9 1 13-1 4-1 13-5 14-3 0-3-8-6-8s-3 8-6 8c-4-1-4-10-5-14-2-4-3-10 1-13z"/><path d="M93 9c4-3 7 0 10 0s6-3 10 0c4 3 3 9 1 13-1 4-1 13-5 14-3 0-3-8-6-8s-3 8-6 8c-4-1-4-10-5-14-2-4-3-10 1-13z"/></g><circle cx="52" cy="15" r="3.5" fill="#0B1220"/></svg>';

export default function (ctx) {
  const { root, sound, env } = ctx;
  root.dataset.color = 'violet';
  let round = 0;
  let extra = 0;       // runs that did not fix it
  let now = {};        // the parts on the robot
  let state = 'new';   // new -> running -> failed (parts can move) -> running -> fixed
  let over = false;

  const slip = h('div.job');
  const bot = h('div.bot');
  const say = h('p.bot-says', { 'aria-live': 'polite' });
  const go = h('button.big', { type: 'button', onclick: () => (state === 'fixed' ? next() : run()) });
  root.append(h('div.swap', slip, bot, h('div.swap-foot', say, go)));

  const bands = {};
  for (const kind of ORDER) {
    const part = PARTS[kind];
    const ids = Object.keys(part.list);
    const strip = h('div.strip', ids.map(id => h('div', { html: part.list[id].art })));
    const tag = h('span.tag');
    const step = d => change(kind, ids[(ids.indexOf(now[kind]) + d + ids.length) % ids.length]);
    const el = h('div.band', { 'data-kind': kind }, h('div.window', strip),
      h('button.flip-b', { type: 'button', 'aria-label': `Previous ${part.name}`, onclick: () => step(-1) }, svg(icon.back)),
      h('button.flip-b', { type: 'button', 'aria-label': `Next ${part.name}`, onclick: () => step(1) }, svg(icon.next)), tag);
    bot.append(el);
    bands[kind] = { el, strip, tag, ids, at: 0 };

    // swipe a band like a page
    el.addEventListener('pointerdown', e => {
      if (state !== 'failed' || e.target.closest('button')) return;
      const [x0] = ctx.local(e);
      const w = strip.offsetWidth;
      let dx = 0;
      strip.style.transition = 'none';
      const move = ev => { dx = ctx.local(ev)[0] - x0; strip.style.transform = `translateX(${-bands[kind].at * w + dx}px)`; };
      const up = () => {
        removeEventListener('pointermove', move);
        removeEventListener('pointerup', up);
        removeEventListener('pointercancel', up);
        strip.style.transition = '';
        if (Math.abs(dx) > 42) step(dx < 0 ? 1 : -1); else place(kind);
      };
      addEventListener('pointermove', move);
      addEventListener('pointerup', up);
      addEventListener('pointercancel', up);
    });
  }

  function place(kind) {
    const b = bands[kind];
    b.at = b.ids.indexOf(now[kind]);
    b.strip.style.transform = `translateX(${-b.at * 100}%)`;
    b.tag.replaceChildren(h('b', PARTS[kind].label), ' ', PARTS[kind].list[now[kind]].text);
    b.el.classList.toggle('changed', now[kind] !== JOBS[round].start[kind]);
  }
  const swapped = () => ORDER.find(k => now[k] !== JOBS[round].start[k]);

  function change(kind, id) {
    if (state !== 'failed') return;
    const { start } = JOBS[round];
    // one swap: touching another part puts the first one back
    for (const k of ORDER) if (k !== kind && now[k] !== start[k]) { now[k] = start[k]; place(k); }
    now[kind] = id;
    place(kind);
    sound.tap();
    label(swapped() ? 'Run it again' : 'Change one part', !!swapped());
    say.textContent = swapped() ? 'One part is new. Try it.' : 'This is the robot that just failed.';
  }
  function label(text, on = true) {
    go.disabled = !on;
    go.replaceChildren(...(/^Run/.test(text) ? [svg(icon.play), text] : [text]));
  }

  function show() {
    const j = JOBS[round];
    now = { ...j.start };
    state = 'new';
    ORDER.forEach(place);
    slip.replaceChildren(h('small', `Job ${round + 1} of ${JOBS.length}`), h('b', j.job), j.picture ? h('span', { html: TOOTH }) : '');
    slip.classList.remove('in');
    void slip.offsetWidth;
    slip.classList.add('in');
    bot.className = 'bot fresh';
    say.textContent = round ? 'New job, new robot. See what goes wrong.' : 'Give it the job and see what goes wrong.';
    label('Run it');
  }

  async function run() {
    if (state !== 'new' && state !== 'failed') return;
    const j = JOBS[round];
    const retry = state === 'failed';
    state = 'running';
    label('Working…', false);
    bot.className = 'bot working';
    say.textContent = '…';
    sound.tick();
    await wait(env.reduced ? 150 : 850);
    if (over) return;
    const kind = swapped();
    if (kind === j.fix[0] && now[kind] === j.fix[1]) {
      state = 'fixed';
      bot.className = 'bot happy';
      say.replaceChildren(j.won, ' ', h('b', j.lesson));
      sound.right();
      label(round === JOBS.length - 1 ? 'Finish' : 'Next job');
      return;
    }
    say.textContent = kind ? j.says[`${kind}:${now[kind]}`] || j.says[kind] || j.fail : j.fail;
    bot.className = 'bot sad open';
    sound.wrong();
    if (retry) extra++;
    state = 'failed';
    label('Change one part', false);
  }

  function next() {
    if (round < JOBS.length - 1) { round++; show(); return; }
    ctx.finish({
      stars: extra === 0 ? 3 : extra <= 2 ? 2 : 1,
      title: extra === 0 ? 'Three jobs, three swaps' : 'All three fixed',
      lines: ['An agent is a model, a harness and tools. When one fails, ask which of the three it was before you blame the model.'],
      note: extra === 0 ? 'No wrong swaps' : plural(extra, 'wrong swap'),
    });
  }

  ctx.key = e => {
    if (e.key !== 'Enter' || e.target.closest?.('button')) return false;
    if (!go.disabled) go.click();
    return true;
  };
  show();
  return () => { over = true; };
}
