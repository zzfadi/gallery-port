// A small server, so people on your own site can build with real Claude in the last lab.
// It does five fixed jobs, never a free prompt, and it stops at the daily limits in wrangler.jsonc.
import Anthropic from '@anthropic-ai/sdk';
import { DurableObject } from 'cloudflare:workers';
import { PROMPTS } from '../../js/labs/prompts.js';

// How hard Claude thinks about each job, and the longest answer it may give, thinking included.
const JOBS = {
  plan: { effort: 'low', max_tokens: 6000 },
  write: { effort: 'medium', max_tokens: 20000 },
  fix: { effort: 'low', max_tokens: 12000 },
  change: { effort: 'low', max_tokens: 12000 },
  whole: { effort: 'low', max_tokens: 20000 },
};
const MOST_BYTES = 120_000;

export default {
  async fetch(request, env, ctx) {
    const origin = request.headers.get('origin');
    if (!origin || !env.ORIGINS.split(/\s+/).includes(origin)) return new Response('Not from here.', { status: 403 });
    const headers = {
      'access-control-allow-origin': origin, 'access-control-allow-methods': 'POST', 'access-control-allow-headers': 'content-type',
      'access-control-max-age': '86400', vary: 'origin', 'cache-control': 'no-store',
    };
    const no = status => new Response(null, { status, headers });
    if (request.method === 'OPTIONS') return no(204);
    if (request.method !== 'POST') return no(405);

    let job;
    let prompt;
    try {
      const raw = await request.text();
      if (raw.length > MOST_BYTES) return no(413);
      const body = JSON.parse(raw);
      if (!Object.hasOwn(JOBS, body.job)) return no(400);
      job = JOBS[body.job];
      prompt = PROMPTS[body.job](body.data);
    } catch { return no(400); }

    const dollars = (tokensIn, tokensOut) => (tokensIn * env.PRICE_IN + tokensOut * env.PRICE_OUT) / 1e6;
    const most = dollars(prompt.length / 2, job.max_tokens);
    const meter = env.METER.get(env.METER.idFromName('all'));
    const day = await meter.open(await visitor(request), most);
    if (!day) return no(429);

    const stream = new Anthropic().beta.messages.stream({
      model: env.MODEL,
      max_tokens: job.max_tokens,
      output_config: { effort: job.effort },
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default', // if this model declines, another one gets a try inside the same call
      messages: [{ role: 'user', content: prompt }],
    });

    // One JSON object per line: { text } as it is written, then { done } or { error }.
    const { readable, writable } = new TransformStream();
    const writer = writable.getWriter();
    const words = new TextEncoder();
    const send = part => writer.write(words.encode(JSON.stringify(part) + '\n')).catch(() => stream.abort());
    stream.on('text', text => send({ text }));
    ctx.waitUntil((async () => {
      try {
        const message = await stream.finalMessage();
        const { usage } = message;
        const used = (usage.iterations?.length ? usage.iterations : [usage])
          .reduce((sum, u) => sum + dollars((u.input_tokens || 0) + (u.cache_creation_input_tokens || 0) + (u.cache_read_input_tokens || 0), u.output_tokens || 0), 0);
        await meter.close(day, most - used);
        const how = message.stop_reason;
        await send(how === 'refusal' ? { error: 'refused' } : how === 'max_tokens' ? { error: 'too_long' } : { done: true });
      } catch (err) { // what was set aside stays spent, because a broken call may still cost something
        console.error(err);
        await send({ error: err instanceof Anthropic.RateLimitError ? 'rate_limited' : err instanceof Anthropic.AuthenticationError ? 'not_granted' : 'upstream_error' });
      }
      await writer.close().catch(() => {});
    })());
    return new Response(readable, { headers: { ...headers, 'content-type': 'application/x-ndjson' } });
  },
};

/** Tells visitors apart for a day without keeping their address. */
async function visitor(request) {
  const ip = request.headers.get('cf-connecting-ip') || 'unknown';
  const net = ip.includes(':') ? ip.split(':').slice(0, 4).join(':') : ip; // one home has many IPv6 addresses
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(new Date().toISOString().slice(0, 10) + net));
  return [...new Uint8Array(hash).slice(0, 9)].map(b => b.toString(16).padStart(2, '0')).join('');
}

/** Counts in one place, so the limits hold when many people come at once. */
export class Meter extends DurableObject {
  async today() {
    const day = new Date().toISOString().slice(0, 10);
    const kept = await this.ctx.storage.get('today');
    return kept?.day === day ? kept : { day, dollars: 0, calls: {} };
  }
  /** Sets aside the most this call can cost. Answers with the day, or null if that would pass a limit. */
  async open(who, most) {
    const t = await this.today();
    const calls = t.calls[who] || 0;
    if (calls >= +this.env.CALLS_PER_VISITOR || t.dollars + most > +this.env.DOLLARS_PER_DAY) return null;
    t.calls[who] = calls + 1;
    t.dollars += most;
    await this.ctx.storage.put('today', t);
    return t.day;
  }
  /** Gives back what the call did not use. */
  async close(day, unused) {
    const t = await this.today();
    if (t.day !== day) return;
    t.dollars -= unused;
    await this.ctx.storage.put('today', t);
  }
}
