// Speaking instead of typing. Inside claude.ai it uses the page's dictation, elsewhere the browser's own.
// ear() resolves to { start(onText, onEnd), stop() } or null.

export async function ear() {
  if (window.claude?.use) {
    const d = await window.claude.use('dictation').catch(() => null);
    if (!d) return null;
    let done = '';
    let text = () => {};
    let end = () => {};
    d.onPartial(({ text: t }) => text(join(done, t)));
    d.onFinal(({ text: t }) => { done = join(done, t); text(done); });
    d.onState(({ state, reason }) => { if (state === 'idle') end(reason); });
    return {
      start(onText, onEnd) { done = ''; text = onText; end = onEnd; d.start().catch(e => onEnd(e?.code || 'not-allowed')); },
      stop: () => d.stop(),
    };
  }
  const Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Rec || !window.isSecureContext) return null;
  let rec = null;
  return {
    start(onText, onEnd) {
      rec = new Rec();
      rec.lang = navigator.language || 'en-US';
      rec.interimResults = true;
      rec.continuous = true;
      let why = '';
      rec.onresult = e => onText([...e.results].map(r => r[0].transcript).join(' ').replace(/\s+/g, ' ').trim());
      rec.onerror = e => { why = e.error; };
      rec.onend = () => onEnd(why);
      try { rec.start(); } catch { onEnd('not-allowed'); }
    },
    stop: () => rec?.stop(),
  };
}

const join = (a, b) => `${a} ${b}`.replace(/\s+/g, ' ').trim();
