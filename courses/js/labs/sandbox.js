// Runs an app somebody just built. The frame has scripts and nothing else: no access to this page,
// no storage, no network, no pop-ups. It talks to us only through postMessage.
import { h, uid } from '../util.js';

const RULES = "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; media-src data: blob:; font-src data:";
const MOST = 20000; // characters one app may remember

// Lives inside the frame. It gives the app a small memory (phone.save, phone.load), reports errors,
// and lets the test robot look, tap and type like a person.
const DRIVER = `(() => {
  const say = (type, data) => parent.postMessage({ lab: LAB_ID, type, ...data }, '*');
  let kept = LAB_KEPT;
  window.phone = {
    load: async () => kept,
    save: d => { const s = JSON.stringify(d === undefined ? null : d); if (s.length > ${MOST}) throw new Error('phone.save(): that is more than ${MOST} characters'); kept = JSON.parse(s); say('save', { data: s }); },
  };
  addEventListener('error', e => say('error', { text: String(e.message).slice(0, 300) }));
  addEventListener('unhandledrejection', e => say('error', { text: String(e.reason && e.reason.message || e.reason).slice(0, 300) }));
  addEventListener('keydown', e => {
    const at = document.activeElement;
    if (e.defaultPrevented || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Escape' || (e.key.length === 1 && e.key !== ' ' && !(at && at.matches('input,select,textarea,[contenteditable]')))) say('key', { key: e.key });
  });
  for (const k of ['alert', 'confirm', 'prompt']) window[k] = () => { say('error', { text: k + '() does not work inside the phone' }); return k === 'confirm' ? true : null; };
  const seen = el => { const r = el.getBoundingClientRect(); const s = getComputedStyle(el); return r.width > 2 && r.height > 2 && s.visibility !== 'hidden' && s.display !== 'none' && +s.opacity > .05; };
  const label = el => (el.getAttribute('aria-label') || (el.labels && el.labels[0] && el.labels[0].innerText) || el.innerText || el.placeholder || el.value || el.name || el.tagName).trim().replace(/\\s+/g, ' ').slice(0, 60);
  const all = () => [...document.querySelectorAll('button,[role=button],[role=checkbox],input,select,textarea,a[href],[onclick],summary,label')].filter(seen);
  const text = () => (document.body.innerText || '').replace(/\\s+/g, ' ').trim();
  const mid = e => { const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
  const thumb = 'button,[role=button],select,textarea,input:not([type=checkbox]):not([type=radio]):not([type=range])';
  const act = {
    look() {
      return { text: text().slice(0, 4000), wide: document.documentElement.scrollWidth - innerWidth,
        small: all().filter(e => e.matches(thumb) && e.getBoundingClientRect().height < 32).map(label).slice(0, 5),
        parts: all().map((e, i) => ({ i, tag: e.tagName.toLowerCase(), type: e.type || '', off: !!e.disabled, label: label(e) })).slice(0, 80) };
    },
    where({ i }) { const e = all()[i]; if (!e) return { gone: true }; e.scrollIntoView({ block: 'nearest' }); return mid(e); },
    tap({ i }) { const e = all()[i]; if (!e) return { gone: true }; e.click(); return new Promise(ok => setTimeout(() => ok({}), 60)); },
    type({ i, value }) {
      const e = all()[i]; if (!e) return { gone: true };
      e.dispatchEvent(new Event('focus'));
      if (e.tagName === 'SELECT') e.selectedIndex = Math.max(0, [...e.options].findIndex(o => o.text.toLowerCase().includes(String(value).toLowerCase())));
      else Object.getOwnPropertyDescriptor(e.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype, 'value').set.call(e, value);
      e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true }));
      return new Promise(ok => setTimeout(() => ok({}), 40));
    },
  };
  addEventListener('message', async e => {
    const m = e.data; if (e.source !== parent || !m || m.lab !== LAB_ID || !act[m.do]) return;
    let out; try { out = await act[m.do](m); } catch (err) { out = { failed: String(err.message || err) }; }
    say('answer', { n: m.n, out });
  });
  addEventListener('DOMContentLoaded', () => setTimeout(() => say('ready', {}), 30));
})();`;

/** Put the driver and the content rules in front of whatever the app brings. */
export function seal(html, id, saved = null) {
  const kept = JSON.stringify(saved ?? null).replace(/</g, '\\u003c');
  const driver = DRIVER.split('LAB_ID').join(JSON.stringify(id)).split('LAB_KEPT').join(kept);
  const head = `<meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${RULES}"><meta name="viewport" content="width=device-width,initial-scale=1"><script>${driver}<\/script>`;
  let doc = String(html);
  if (!/<html[\s>]/i.test(doc)) doc = `<!DOCTYPE html><html lang="en"><head></head><body>${doc}</body></html>`;
  // The replacement is a function, so a "$" in the driver or in saved data stays a "$".
  if (/<head[^>]*>/i.test(doc)) return doc.replace(/<head[^>]*>/i, m => m + head);
  return doc.replace(/<html[^>]*>/i, m => `${m}<head>${head}</head>`);
}

/** `onKey` gets the keys that were pressed in the app and that it had no use for. */
export function appFrame(html, { title = 'App', saved = null, onError, onSave, onKey } = {}) {
  const id = uid();
  const errors = [];
  const waiting = new Map();
  let n = 0;
  let go;
  const ready = new Promise(ok => { go = ok; });
  const el = h('iframe.app-frame', { title });
  el.setAttribute('sandbox', 'allow-scripts allow-forms');
  el.srcdoc = seal(html, id, saved);

  const hear = e => {
    if (e.source !== el.contentWindow || e.data?.lab !== id) return;
    const m = e.data;
    if (m.type === 'ready') go(true);
    if (m.type === 'error') { errors.push(String(m.text)); onError?.(String(m.text)); }
    if (m.type === 'key') onKey?.(String(m.key));
    if (m.type === 'answer') { waiting.get(m.n)?.(m.out); waiting.delete(m.n); }
    if (m.type === 'save' && typeof m.data === 'string' && m.data.length <= MOST) {
      try { onSave?.(JSON.parse(m.data)); } catch { /* not JSON: not ours */ }
    }
  };
  addEventListener('message', hear);

  return {
    el,
    errors,
    ready: Promise.race([ready, new Promise(ok => setTimeout(() => ok(false), 5000))]),
    ask(action, data = {}) {
      return new Promise(ok => {
        const k = ++n;
        const late = setTimeout(() => { waiting.delete(k); ok({ late: true }); }, 2500);
        waiting.set(k, out => { clearTimeout(late); ok(out || {}); });
        el.contentWindow?.postMessage({ lab: id, do: action, n: k, ...data }, '*');
      });
    },
    dispose() { removeEventListener('message', hear); el.remove(); },
  };
}
