// The builder with a real model. Inside claude.ai it asks Claude on the account of the person who is looking.
// On your own site it can ask a small server of yours (config.json: claude.endpoint). Otherwise there is none,
// and the lab uses practice mode.
import { PROMPTS } from './prompts.js';
import { wait } from '../util.js';

/** Resolves to a builder { kind, plan, write, repair, change }, or null. */
export async function connect(config = {}) {
  if (window.claude?.use) {
    const sample = await Promise.race([window.claude.use('sample').catch(() => null), wait(12000)]);
    if (sample) {
      return builder('claude', (job, data, { onText, signal, tier } = {}) =>
        sample(PROMPTS[job](data), { signal, cache: false, modelTier: tier || 'default', ...(onText && { onText: ({ text }) => onText(text) }) })
          .then(r => { if (r.truncated) throw { code: 'too_long' }; return r.text; }));
    }
  }
  const url = config.claude?.endpoint;
  if (url) return builder('server', (job, data, opts) => askServer(url, job, data, opts));
  return null;
}

/** The server in _server/. It answers in lines of JSON: { text } as it is written, then { done } or { error }. */
async function askServer(url, job, data, { onText, signal } = {}) {
  let res;
  try {
    res = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ job, data }), signal });
  } catch { throw { code: signal?.aborted ? 'cancelled' : 'upstream_error' }; }
  if (!res.ok) throw { code: { 403: 'not_granted', 413: 'too_long', 429: 'rate_limited' }[res.status] || 'upstream_error' };
  const reader = res.body.getReader();
  const words = new TextDecoder();
  let text = '';
  let rest = '';
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      const lines = (rest + words.decode(value, { stream: true })).split('\n');
      rest = lines.pop();
      for (const line of lines) {
        const part = JSON.parse(line);
        if (part.error) throw { code: part.error };
        if (part.text) { text += part.text; onText?.(text); }
        if (part.done) return text;
      }
    }
  } catch (err) { throw err.code && typeof err.code === 'string' ? err : { code: signal?.aborted ? 'cancelled' : 'upstream_error' }; }
  throw { code: 'upstream_error' }; // it stopped in the middle
}

/* ---------- reading the answers ---------- */
const short = (v, n) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
const few = (v, most, n) => (Array.isArray(v) ? v : []).map(t => short(t, n)).filter(Boolean).slice(0, most);

function readPlan(text) {
  let p;
  try { p = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1)); } catch { throw { code: 'invalid_json' }; }
  const step = s => {
    if (!s || typeof s !== 'object') return null;
    const say = v => (Array.isArray(v) ? few(v, 6, 80) : short(v, 80));
    if (s.tap) return { tap: short(s.tap, 60) };
    if (s.into !== undefined) return { type: String(s.type ?? '').slice(0, 200), into: short(s.into, 60) };
    if (s.see) return { see: say(s.see) };
    if (s.hide) return { hide: say(s.hide) };
    if (s.wait) return { wait: Math.min(2000, +s.wait || 0) };
    return null;
  };
  const plan = {
    name: short(p.name, 24) || 'My App',
    icon: [...new Intl.Segmenter().segment(short(p.icon, 12) || '✨')][0].segment,
    color: /^#[0-9a-f]{6}$/i.test(p.color) ? p.color : '#FF7A59',
    in: few(p.in, 3, 60), parts: few(p.parts, 4, 60), out: few(p.out, 3, 60), later: few(p.later, 4, 60),
    forgot: { question: short(p.forgot?.question, 120), options: few(p.forgot?.options, 3, 60) },
    checks: (Array.isArray(p.checks) ? p.checks : []).slice(0, 3).map(c => ({ name: short(c?.name, 70), steps: (Array.isArray(c?.steps) ? c.steps : []).map(step).filter(Boolean).slice(0, 10) })).filter(c => c.name && c.steps.length),
    next: few(p.next, 3, 44),
  };
  if (!plan.parts.length || !plan.out.length) throw { code: 'invalid_json' };
  return plan;
}

export function readHtml(text) {
  const start = text.search(/<!doctype html|<html[\s>]/i);
  if (start < 0) return '';
  const end = text.toLowerCase().lastIndexOf('</html>');
  return text.slice(start, end > start ? end + 7 : undefined).trim();
}

/** Put the edits into the file. Null if one of them does not fit exactly once. */
export function applyEdits(html, reply) {
  let out = html;
  let n = 0;
  for (const [, block] of reply.matchAll(/<edit>([\s\S]*?)<\/edit>/g)) {
    const find = block.match(/<find>\n?([\s\S]*?)\n?<\/find>/)?.[1];
    const put = block.match(/<replace>\n?([\s\S]*?)\n?<\/replace>/)?.[1];
    if (!find || put === undefined) return null;
    const at = out.indexOf(find);
    if (at < 0 || out.indexOf(find, at + 1) >= 0) return null;
    out = out.slice(0, at) + put + out.slice(at + find.length);
    n++;
  }
  return n ? out : null;
}

function builder(kind, ask) {
  const edit = async (job, data, task, opts) => {
    const reply = await ask(job, data, opts);
    const say = short(reply.match(/<say>([\s\S]*?)<\/say>/)?.[1], 160);
    let html = applyEdits(data.html, reply);
    if (!html) html = readHtml(await ask('whole', { html: data.html, task }, opts));
    if (!html) throw { code: 'empty_completion' };
    return { html, say };
  };
  return {
    kind,
    plan: async (words, opts) => readPlan(await ask('plan', { words }, opts)),
    async write(plan, answer, opts, words) {
      const html = readHtml(await ask('write', { words, plan, answer }, opts));
      if (!html) throw { code: 'empty_completion' };
      return html;
    },
    repair: (html, failures, opts) => edit('fix', { html, failures }, `These checks failed, fix them:\n${failures.map(f => `- ${f.name}: ${f.why}`).join('\n')}`, opts),
    change: (html, comment, opts) => edit('change', { html, comment }, comment, opts),
  };
}

/** What to tell a person when a call fails. gone: there is no point in asking again here. */
export function trouble(err) {
  const code = err?.code || 'upstream_error';
  if (code === 'cancelled') return null;
  if (['not_granted', 'sampling_disabled', 'not_declared', 'capability_disabled', 'capability_removed'].includes(code)) return { gone: true, text: 'Claude is not available here, so this is practice mode.' };
  if (code === 'rate_limited') return { text: 'Claude needs a break: a usage limit was reached. Try later, or go on in practice mode.' };
  if (code === 'session_expired') return { text: 'Your Claude session has ended. Sign in again, or go on in practice mode.' };
  if (code === 'refused') return { text: 'Claude did not want to build that one. Describe it another way, or pick another idea.' };
  if (code === 'too_long') return { text: 'That app is too big for version 1. Ask for less at first.' };
  return { text: 'That did not work. Try once more, or go on in practice mode.' };
}
