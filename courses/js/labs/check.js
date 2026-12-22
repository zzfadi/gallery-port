// Lab 4, "Accept or reject". The AI marked five things on a cartoon X-ray. A loupe shows what is really there.
// How sure the AI sounds says nothing about how right it is.
import { h, svg, wait, clamp } from '../util.js';
import { icon } from '../icons.js';

const TOOTH = 'M-26 -46c9-6 17 0 26 0s17-6 26 0c12 8 10 24 6 38-4 12-3 42-14 45-8 2-8-25-18-25s-10 27-18 25c-11-3-10-33-14-45-4-14-6-30 6-38z';
const MOLAR = 'M-30 -40c10-7 20 0 30 0s20-7 30 0c12 8 10 24 7 36-3 11-4 38-13 40-8 2-7-22-14-22-4 0-5 8-10 8s-6-8-10-8c-7 0-6 24-14 22-9-2-10-29-13-40-3-12-5-28 7-36z';
// where each tooth stands: x, y, turned
const SPOTS = [[62, 92, 0], [142, 88, 0], [222, 88, 0], [302, 92, 0], [62, 240, 180], [142, 244, 180], [222, 244, 180], [302, 240, 180]];

/** The picture itself. `sharp` is what the loupe shows. */
const film = sharp => `<svg viewBox="0 0 364 330" width="364" height="330" aria-hidden="true">
  <rect width="364" height="330" fill="#080d18"/>
  <g ${sharp ? '' : 'filter="url(#soft)"'}>
  <path d="M0 0h364v52c-60 18-120-6-182 4S50 74 0 54z" fill="#26364d"/><path d="M0 330h364v-54c-60-18-120 6-182-4S50 256 0 276z" fill="#26364d"/>
  ${SPOTS.map(([x, y, r], i) => `<g transform="translate(${x} ${y}) rotate(${r})"><path d="${i % 4 === 0 || i % 4 === 3 ? MOLAR : TOOTH}" fill="${sharp ? '#d9e8f6' : '#a9bdd2'}"/><path d="M-14 -34c6-3 22-3 28 0 4 8 2 18-4 24-4 4-3 30-6 30s-2-26-4-26-2 26-4 26-2-26-6-30c-6-6-8-16-4-24z" fill="${sharp ? '#9db4cb' : '#8ba1b8'}"/></g>`).join('')}
  <path d="M212 48c8-5 20-3 21 6s-6 14-13 13-14-14-8-19z" fill="#0b1220"/>
  <g><rect x="128" y="50" width="29" height="21" rx="5" fill="#ffffff"/></g>
  <path d="M298 262c-5 1-9 5-7 10s8 5 11 1 1-12-4-11z" fill="#0b1220"/>
  ${sharp
    ? `<path d="M128 216c12 30 34 34 22 74" stroke="#5a4632" stroke-width="2.2" fill="none"/><path d="M128 216c-3-5-8-6-12-4M150 290c4 5 3 10-2 13" stroke="#5a4632" stroke-width="2.2" fill="none"/>
       <g stroke="#fff" stroke-width="1.5" opacity=".7"><path d="M133 55l8 3M146 63l6 3"/></g><path d="M216 54c4-2 9-1 10 3" stroke="#3a2a1c" stroke-width="2" fill="none"/>`
    : `<path d="M128 216c12 30 34 34 22 74" stroke="#0b1220" stroke-width="4" fill="none"/><rect x="24" y="200" width="78" height="82" rx="24" fill="#080d18" opacity=".62"/>`}
  </g>
  ${sharp ? '' : '<defs><filter id="soft" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation="3.4"/></filter></defs>'}</svg>`;

const FINDINGS = [
  { at: [222, 60], sure: 94, says: 'Dark spot on this tooth. Looks like a cavity.', ok: true, seen: 'A real hole. The AI was right.' },
  { at: [142, 256], sure: 97, says: 'A crack runs through this tooth.', ok: false, seen: 'It is a hair that was lying on the film.', why: 'Something on the picture, not on the tooth' },
  { at: [142, 62], sure: 88, says: 'An old filling. Looks fine.', ok: true, seen: 'A clean filling, just as it said.' },
  { at: [62, 240], sure: 91, says: 'This tooth is missing.', ok: false, seen: 'The tooth is there. The picture is dark in that corner.', why: 'The picture is too dark here' },
  { at: [299, 267], sure: 52, says: 'Maybe a small spot. Hard to say.', ok: true, seen: 'Small, and real. It was unsure and still right.' },
];
const WHYS = ['The picture is too dark here', 'Something on the picture, not on the tooth', 'I just don’t like it'];
const DRAFT = [
  { text: 'Cavity, upper right', ok: true },
  { text: 'Old filling checked, no work', ok: true },
  { text: 'Gold crown, lower left', ok: false },
  { text: 'Small spot, look again in 6 months', ok: true },
];

export default function (ctx) {
  const { root, sound } = ctx;
  root.dataset.color = 'paper';
  let i = 0;
  let right = 0;
  let blind = 0;    // decided without looking
  let looked = false;
  let over = false;
  let busy = false;

  const base = h('div.film', { html: film(false) });
  const lens = h('div.lens', { hidden: true }, h('div', { html: film(true) }));
  const marks = h('div.marks');
  const view = h('div.viewer', base, marks, lens);
  const panel = h('div.find');
  root.append(h('div.check', h('p.check-top', 'Cartoon teeth. Not medical advice.'), view, panel));

  // everything on the film is placed in its own 364 × 330 pixels, then scaled to the room there is
  let k = 1;
  const fit = () => {
    const box = root.firstElementChild;
    const { paddingLeft, paddingRight } = getComputedStyle(box);
    // lying down, the film takes the whole height and leaves a column for the words
    const [wide, high] = root.closest('.land')
      ? [box.clientWidth - parseFloat(paddingLeft) - parseFloat(paddingRight) - 300, box.clientHeight]
      : [root.clientWidth - 26, root.clientHeight - 392];
    k = clamp(Math.min(wide / 364, high / 330), .5, 1.6);
    view.style.setProperty('--k', k);
    view.style.width = 364 * k + 'px';
    view.style.height = 330 * k + 'px';
  };

  function look(e) {
    const r = view.getBoundingClientRect();
    const [x0, y0] = ctx.view.toLocal(r.left, r.top);
    const [x, y] = ctx.local(e);
    place(clamp((x - x0) / k, 0, 364), clamp((y - y0) / k, 0, 330), e.pointerType === 'touch');
  }
  function place(x, y, lifted) {
    lens.hidden = false;
    const up = lifted ? 58 : 0; // stay visible above the fingertip
    lens.style.transform = `translate(${x * k - 62}px, ${y * k - 62 - up}px)`;
    lens.firstElementChild.style.transform = `translate(${62 - x * k * 2.1}px, ${62 - y * k * 2.1}px) scale(${k * 2.1})`;
    const f = FINDINGS[i];
    if (f && Math.hypot(x - f.at[0], y - f.at[1]) < 34 && !looked) { looked = true; panel.classList.add('looked'); sound.tick(); }
  }
  view.addEventListener('pointerdown', e => { view.setPointerCapture(e.pointerId); look(e); });
  view.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' || e.buttons) look(e); });

  function show() {
    const f = FINDINGS[i];
    looked = false;
    busy = false;
    lens.hidden = true;
    panel.className = 'find';
    marks.replaceChildren(...FINDINGS.slice(0, i + 1).map((m, n) => h('i', {
      class: n < i ? (m.kept ? 'kept' : 'gone') : 'now', style: { left: m.at[0] / 3.64 + '%', top: m.at[1] / 3.3 + '%' } })));
    panel.replaceChildren(
      h('div.find-says', h('small', `The AI says, ${i + 1} of ${FINDINGS.length}`), h('b', f.says),
        h('span.sure', { style: { '--s': f.sure / 100 } }, h('i'), `${f.sure}% sure`)),
      h('p.find-tip', i ? 'Look first. Then decide.' : 'Drag over the picture to look closer.'),
      h('div.find-go',
        h('button.big.no', { type: 'button', onclick: () => decide(false) }, svg(icon.close), 'Reject'),
        h('button.big.yes', { type: 'button', onclick: () => decide(true) }, svg(icon.check), 'Accept')));
  }

  async function decide(yes) {
    if (busy) return;
    busy = true;
    const f = FINDINGS[i];
    if (!looked) blind++;
    const good = yes === f.ok;
    f.kept = yes;
    if (good) right++;
    sound.stamp();
    marks.lastElementChild.className = yes ? 'kept' : 'gone';
    place(f.at[0], f.at[1]);
    if (!yes) { // the app asks why, because the reason is worth keeping
      panel.replaceChildren(h('div.find-says', h('small', 'You rejected it'), h('b', 'Why?')),
        h('div.whys', WHYS.map(w => h('button.option', { type: 'button', onclick: () => after(good, w === f.why) }, w))));
      return;
    }
    after(good);
  }
  async function after(good, reason) {
    const f = FINDINGS[i];
    good ? sound.right() : sound.wrong();
    panel.replaceChildren(h('div.find-says', { class: `find-says ${good ? 'good' : 'bad'}` },
      h('small', good ? 'Good call' : f.kept ? 'You accepted it' : 'You rejected it'), h('b', f.seen),
      !good ? h('span', f.sure > 85 ? `It was ${f.sure}% sure.` : 'It was not sure, and it was right.') : reason ? h('span', 'And that is the right reason.') : null),
      h('div.find-go', h('button.big', { type: 'button', onclick: () => { i++; i < FINDINGS.length ? show() : draft(); } }, i < FINDINGS.length - 1 ? 'Next' : 'Draft the claim')));
    panel.querySelector('button').focus({ preventScroll: true });
  }

  /** The claim is written for you too, so it gets the same treatment. */
  function draft() {
    lens.hidden = true;
    let done = false;
    const lines = DRAFT.map(d => {
      const b = h('button.option', { type: 'button', onclick: async () => {
        if (done) return;
        done = true;
        b.classList.add(d.ok ? 'wrong' : 'right');
        if (!d.ok) right++;
        d.ok ? sound.wrong() : sound.right();
        if (d.ok) lines[DRAFT.findIndex(x => !x.ok)].classList.add('right');
        await wait(1500);
        if (!over) finish();
      } }, d.text);
      return b;
    });
    root.firstElementChild.classList.add('drafting');
    panel.replaceChildren(h('div.find-says', h('small', 'Kiro drafted the claim'), h('b', 'One line was never on the picture. Tap it.')), h('div.whys', lines));
  }

  function finish() {
    const all = FINDINGS.length + 1;
    ctx.finish({
      stars: right === all ? 3 : right === all - 1 ? 2 : 1,
      title: right === all ? 'Nothing got past you' : `${right} of ${all} right`,
      lines: [blind > 1 ? `You decided ${blind} times without looking. The AI was 97% sure about a hair.` : 'It was 97% sure about a hair, and half sure about a real spot. Sure is not the same as right.',
        'So the AI drafts, and a person decides.'],
      note: `${right} of ${all} right`,
    });
  }

  ctx.resize = fit;
  ctx.key = e => {
    const yes = { a: true, ArrowRight: true, r: false, ArrowLeft: false }[e.key];
    if (yes == null || !panel.querySelector('.yes')) return false;
    decide(yes);
    return true;
  };
  fit();
  show();
  return () => { over = true; };
}
