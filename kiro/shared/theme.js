/* shared/theme.js - the theme switch both course views share.

   One course, two themes on the same lessons and the same progress:
     Ink  (a/)  designed by Claude Opus 5.5 + Fable 5.2
     Neon (b/)  designed by Gemini 4 Neon

   The switch is a folded page corner, bottom right: the same fold that opens the course from zuabi.dev.
   Hover lifts it and names the other theme and who designed it. A click turns the page to that theme,
   on the same lesson. Include it in <head>, not deferred, so an arriving page is covered before it paints:
     <script src="../shared/theme.js" data-theme="ink"></script>     (a/index.html)
     <script src="../shared/theme.js" data-theme="neon"></script>    (b/index.html)
*/
(() => {
  const me = document.currentScript.dataset.theme === "neon" ? "neon" : "ink";
  const THEMES = {
    ink: { dir: "a", name: "Ink", by: "Designed by Claude Opus 5.5 + Fable 5.2" },
    neon: { dir: "b", name: "Neon", by: "Designed by Gemini 4 Neon" },
  };
  const to = me === "ink" ? "neon" : "ink", T = THEMES[to], M = THEMES[me];
  const TURN = "kiro-course.turn", VIEW = "kiro-course.view", SEEN = "kiro-course.theme-hint";
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const ss = { get: k => { try { return sessionStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { sessionStorage.setItem(k, v); } catch {} }, del: k => { try { sessionStorage.removeItem(k); } catch {} } };
  const root = document.documentElement;
  const fonts = new URL("fonts/", document.currentScript.src).href;

  // ---------- styles (self-contained, so both views get the identical switch) ----------
  const css = `
@font-face{font-family:'KT Serif';font-style:italic;font-weight:400;font-display:swap;src:url('${fonts}instrument-serif-italic-latin.woff2') format('woff2')}
@font-face{font-family:'KT Grotesk';font-style:normal;font-weight:500 700;font-display:swap;src:url('${fonts}space-grotesk-latin.woff2') format('woff2')}
@font-face{font-family:'KT Mono';font-style:normal;font-weight:400 600;font-display:swap;src:url('${fonts}jetbrains-mono-latin.woff2') format('woff2')}
@property --kf{syntax:'<length>';inherits:true;initial-value:0px}
:root{--kf:0px;--kt-idle:60px;--kt-lift:104px}
@media (max-width:760px){:root{--kt-idle:46px;--kt-lift:46px}}

/* a theme's page, as a sheet: its night, its light, its name */
.kt-sheet{position:fixed;inset:0;display:grid;place-items:center;text-align:center;pointer-events:none;overflow:hidden}
.kt-sheet.kt-ink{color:#f4f1fb;background:
  radial-gradient(42vmax 42vmax at 100% 100%,#ff8a3d 0%,#ff5fa2 26%,rgba(124,58,237,.75) 52%,transparent 74%),
  radial-gradient(90vmax 60vmax at 22% 8%,rgba(109,40,217,.62),transparent 70%),#07060b}
.kt-sheet.kt-neon{color:#f4f6fb;background:
  radial-gradient(42vmax 42vmax at 100% 100%,#38bdf8 0%,#8b7cff 34%,rgba(139,124,255,.35) 56%,transparent 74%),
  repeating-linear-gradient(0deg,rgba(255,255,255,.045) 0 1px,transparent 1px 56px),repeating-linear-gradient(90deg,rgba(255,255,255,.045) 0 1px,transparent 1px 56px),
  radial-gradient(80vmax 60vmax at 18% 0%,rgba(139,124,255,.22),transparent 70%),#06070a}
.kt-word{display:grid;gap:14px;justify-items:center;padding:0 24px}
.kt-word small{font:500 12px/1 'KT Mono',ui-monospace,monospace;letter-spacing:.28em;text-transform:uppercase;opacity:.7}
.kt-word b{font-weight:400;font-size:clamp(84px,17vw,230px);line-height:.9}
.kt-ink .kt-word b{font-family:'KT Serif',Georgia,serif;font-style:italic;letter-spacing:-.03em}
.kt-neon .kt-word b{font-family:'KT Grotesk',system-ui,sans-serif;font-weight:700;letter-spacing:-.05em;background:linear-gradient(90deg,#8b7cff,#38bdf8);-webkit-background-clip:text;background-clip:text;color:transparent}
.kt-word i{font:400 15px/1.3 'KT Grotesk',system-ui,sans-serif;font-style:normal;opacity:.78}

/* the fold: the other theme shows through the turned-back corner, and the paper flap lies over it */
#kt-under{z-index:60;clip-path:polygon(100% 100%,calc(100% - var(--kf)) 100%,100% calc(100% - var(--kf)))}
#kt-flap{position:fixed;right:0;bottom:0;z-index:61;width:var(--kf);height:var(--kf);pointer-events:none;filter:drop-shadow(-5px -7px 12px rgba(0,0,0,.5))}
#kt-flap::before{content:"";position:absolute;inset:0;clip-path:polygon(0 0,100% 0,0 100%);background:linear-gradient(135deg,#8f897c 0%,#d8d2c4 36%,#f3efe5 49.5%,#fffdf6 50%)}
#kt-flap::after{content:"";position:absolute;inset:0;clip-path:polygon(0 0,100% 0,0 100%);background:linear-gradient(135deg,transparent 40%,rgba(255,255,255,.55) 48%,transparent 50%)}
#kt{position:fixed;right:0;bottom:0;z-index:62;width:max(var(--kf),44px);height:max(var(--kf),44px);display:block;cursor:pointer;-webkit-tap-highlight-color:transparent}
#kt:focus-visible{outline:2px solid #fff;outline-offset:-4px;border-radius:4px}
#kt-lab{position:fixed;right:calc(var(--kf) + 12px);bottom:14px;z-index:62;display:grid;gap:5px;padding:11px 15px 12px;border-radius:14px;text-align:right;white-space:nowrap;
  color:#f5f3ee;background:rgba(10,12,20,.82);border:1px solid rgba(255,255,255,.18);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);
  opacity:0;transform:translate(10px,10px) scale(.96);transform-origin:100% 100%;pointer-events:none;transition:opacity .3s,transform .45s cubic-bezier(.34,1.4,.5,1)}
#kt-lab b{font:600 14px/1 'KT Grotesk',system-ui,sans-serif}
#kt-lab b span{opacity:.6;font-weight:500;margin-right:6px}
#kt-lab small{font:400 12px/1 'KT Grotesk',system-ui,sans-serif;opacity:.72}
.kt-hint #kt-lab,.kt-hover #kt-lab{opacity:1;transform:none}
.kt-anim{transition:--kf .5s cubic-bezier(.34,1.4,.5,1)}
.kt-turn{transition:--kf 1.05s cubic-bezier(.65,0,.35,1)}
.kt-turn #kt-under{z-index:2000}
.kt-turn #kt-flap{z-index:2001}
.kt-turn #kt-lab{opacity:0!important}
#kt-under .kt-word{opacity:0;transition:opacity .5s .35s}
.kt-turn #kt-under .kt-word{opacity:1}

/* arriving: the turned page is already this theme; it dissolves into the real one */
#kt-cover{z-index:2002;transition:opacity .55s ease,transform .7s cubic-bezier(.2,.8,.2,1)}
#kt-cover.kt-out{opacity:0;transform:scale(1.04)}
@media print{#kt,#kt-under,#kt-flap,#kt-lab,#kt-cover{display:none!important}}
`;
  const st = document.createElement("style"); st.id = "kt-style"; st.textContent = css; (document.head || root).append(st);

  const sheet = (theme, id) => {
    const el = document.createElement("div"); el.id = id; el.className = `kt-sheet kt-${theme}`; el.setAttribute("aria-hidden", "true");
    el.innerHTML = `<div class="kt-word"><small>Theme</small><b>${THEMES[theme].name}</b><i>${THEMES[theme].by}</i></div>`;
    return el;
  };

  // ---------- arriving from the other theme: cover first, before the page paints ----------
  const arriving = !reduce && Date.now() - Number(ss.get(TURN) || 0) < 8000;
  ss.del(TURN);
  let cover = null;
  if (arriving) {
    cover = sheet(me, "kt-cover"); root.append(cover);
    ss.set("zh.booted", "1");                      // view A: skip its long first-visit loader under the cover
  }

  // where the other theme's copy of this page lives: same lesson or level, flags mapped
  const QMAP = me === "ink" ? { mode: ["release", "full"], review: ["showReview", "1"] } : { release: ["mode", "full"], showReview: ["review", "1"] };
  function href() {
    const p = new URLSearchParams(location.search), o = new URLSearchParams();
    for (const [k, [k2, v]] of Object.entries(QMAP)) { if (p.get(k) === v) o.set(k2, v); if (p.get(k2) === v) o.set(k2, v); }
    const q = o.toString(), h = /^#\/(lesson|level)\//.test(location.hash) ? location.hash : "";
    return `../${T.dir}/${q ? "?" + q : ""}${h}`;
  }

  function mount() {
    const body = document.body;
    if (cover && cover.parentNode !== body) body.append(cover);
    const under = sheet(to, "kt-under"), flap = document.createElement("div"); flap.id = "kt-flap"; flap.setAttribute("aria-hidden", "true");
    const a = document.createElement("a"); a.id = "kt"; a.href = href(); a.setAttribute("data-hover", "");
    a.setAttribute("aria-label", `Switch to the ${T.name} theme. ${T.by}. Same lessons, same progress.`);
    const lab = document.createElement("div"); lab.id = "kt-lab"; lab.setAttribute("aria-hidden", "true");
    lab.innerHTML = `<b><span>Theme</span>${T.name} \u2192</b><small>${T.by}</small>`;
    body.append(under, flap, lab, a);

    const cs = k => getComputedStyle(root).getPropertyValue(k).trim();
    const setF = v => root.style.setProperty("--kf", v);
    const idle = () => setF(cs("--kt-idle")), lift = () => setF(cs("--kt-lift"));
    const full = () => Math.ceil(Math.hypot(innerWidth, innerHeight) * 1.45) + "px";
    let turning = false;

    const settle = () => { root.classList.add("kt-anim"); idle(); };
    if (reduce) idle();
    else if (cover) {
      // wait for the page under the cover, then let go of it and bring the corner to rest
      const ready = () => !body.classList.contains("loading");
      const t0 = performance.now();
      const tick = () => {
        if ((ready() && performance.now() - t0 > 350) || performance.now() - t0 > 3200) {
          cover.classList.add("kt-out"); setTimeout(() => cover.remove(), 750);
          root.classList.add("kt-anim"); lift(); setTimeout(idle, 520);
        } else requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    } else requestAnimationFrame(() => requestAnimationFrame(settle));

    // the first time in a session, say what the corner is; after that it speaks on hover or focus
    if (!cover && !ss.get(SEEN)) { ss.set(SEEN, "1"); setTimeout(() => root.classList.add("kt-hint"), 1600); setTimeout(() => root.classList.remove("kt-hint"), 6200); }

    const over = on => { if (turning) return; root.classList.toggle("kt-hover", on); on ? lift() : idle(); };
    a.addEventListener("pointerenter", e => e.pointerType !== "touch" && over(true));
    a.addEventListener("pointerleave", () => over(false));
    a.addEventListener("focus", () => over(true)); a.addEventListener("blur", () => over(false));
    const sync = () => { a.href = href(); };
    addEventListener("hashchange", sync); a.addEventListener("pointerdown", sync);

    a.addEventListener("click", e => {
      sync();
      try { localStorage.setItem(VIEW, T.dir); } catch {}
      if (reduce || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;   // plain link
      e.preventDefault(); if (turning) return; turning = true;
      ss.set(TURN, String(Date.now()));
      root.classList.remove("kt-anim", "kt-hover", "kt-hint"); root.classList.add("kt-turn"); setF(full());
      addEventListener("pageswap", ev => { const t = ev.viewTransition; if (t) { [t.ready, t.finished, t.updateCallbackDone].forEach(q => q.catch(() => {})); t.skipTransition(); } });
      const go = () => { location.href = a.href; };
      // registered custom properties animate the sweep; where they don't, the page still turns, at once
      setTimeout(go, CSS.registerProperty ? 1080 : 120);
    });
    // coming back with the browser's Back button: lay the page flat again
    addEventListener("pageshow", e => { if (e.persisted) { turning = false; root.classList.remove("kt-turn"); ss.del(TURN); settle(); } });
    addEventListener("resize", () => { if (!turning) idle(); });
    // any "Switch theme" link or button on the page turns the same corner
    document.addEventListener("click", e => { const t = e.target.closest && e.target.closest("[data-theme-switch]"); if (t) { e.preventDefault(); a.click(); } });
  }
  if (document.body) mount(); else document.addEventListener("DOMContentLoaded", mount);
})();
