// The part around the model. It opens the app, taps and types like a person, and writes down what went wrong.
// The same code tests an app that Claude wrote and one from practice mode.
import { wait } from '../util.js';
import { appFrame } from './sandbox.js';

const plain = s => String(s ?? '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[“”„"'’‘`]/g, '').replace(/\s+/g, ' ').trim();
const list = v => (Array.isArray(v) ? v : [v]).map(String).filter(Boolean);
const field = p => (p.tag === 'input' && !['checkbox', 'radio', 'button', 'submit'].includes(p.type)) || p.tag === 'textarea' || p.tag === 'select';
const quote = s => `“${String(s).slice(0, 60)}”`;

function find(parts, name, fields) {
  const want = plain(name);
  const set = parts.filter(p => field(p) === fields);
  const by = test => set.find(p => test(plain(p.label)));
  return by(l => l === want) || by(l => l.startsWith(want)) || by(l => l.includes(want)) || by(l => l.length > 2 && want.includes(l)) || (fields && set.length === 1 ? set[0] : null);
}

export const OPENS = 'It opens without an error';
export const FITS = 'It fits on a phone';

/**
 * Run every check, each on a freshly opened copy of the app.
 * place: the element the app appears in. on.finger(x, y, tap), on.start(name), on.result(result).
 * Returns [{ name, ok, why }].
 */
export async function testApp(html, checks, { place, on = {}, pace = 1, stopped = () => false }) {
  const results = [];
  let frame = null;
  const open = async () => {
    frame?.dispose();
    frame = appFrame(html, { title: 'The app being tested' });
    place.replaceChildren(frame.el);
    const ok = await frame.ready;
    await wait(40);
    return ok;
  };
  const report = (name, why = '') => {
    const r = { name, ok: !why, why };
    results.push(r);
    on.result?.(r);
  };
  const crash = () => (frame.errors.length ? `The app crashed: ${frame.errors[0]}` : '');

  const step = async s => {
    if (s.wait) { await wait(Math.min(2500, +s.wait || 0)); return ''; }
    const { parts = [], text = '', late } = await frame.ask('look');
    if (late) return 'The app stopped answering.';
    if (s.tap !== undefined || s.type !== undefined) {
      const typing = s.type !== undefined;
      const name = typing ? s.into : s.tap;
      const part = find(parts, name, typing);
      if (!part) return `There is no ${typing ? 'box' : 'button'} called ${quote(name)}. I can see: ${parts.filter(p => field(p) === typing).map(p => quote(p.label)).slice(0, 8).join(', ') || 'none'}.`;
      const at = await frame.ask('where', { i: part.i });
      on.finger?.(at.x, at.y, false);
      await wait(150 * pace);
      on.finger?.(at.x, at.y, true);
      await frame.ask(typing ? 'type' : 'tap', { i: part.i, value: String(s.type ?? '') });
      await wait(110 * pace);
      return '';
    }
    const now = plain(text);
    if (s.see !== undefined) {
      if (list(s.see).some(t => now.includes(plain(t)))) return '';
      return `The screen should say ${list(s.see).slice(0, 3).map(quote).join(' or ')}. It says: ${quote(text.slice(0, 60))}`;
    }
    if (s.hide !== undefined) {
      const bad = list(s.hide).find(t => now.includes(plain(t)));
      return bad ? `The screen says ${quote(bad)}.` : '';
    }
    return '';
  };

  on.start?.(OPENS);
  const opened = await open();
  report(OPENS, crash() || (opened ? '' : 'It did not start.'));
  if (stopped()) { frame.dispose(); return results; }
  if (opened) {
    const look = await frame.ask('look');
    await wait(180 * pace);
    report(FITS, look.wide > 1 ? `It is ${Math.round(look.wide)} pixels wider than the screen.` : look.small?.length ? `Too small for a thumb: ${look.small.map(quote).join(', ')}.` : '');
    for (const check of checks) {
      if (stopped()) break;
      on.start?.(check.name);
      await open();
      let why = '';
      for (const s of check.steps) {
        why = await step(s) || crash();
        if (why || stopped()) break;
      }
      if (stopped()) break;
      report(check.name, why);
      on.finger?.(null);
    }
  }
  return results;
}
