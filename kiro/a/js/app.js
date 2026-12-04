/* zuabi.dev — Zero to Hero in Kiro, view A (built by model 2). Vanilla JS, no build step.
   Content comes from ../shared/course.json, the contract shared with view B. Serve over http. */
fetch("../shared/course.json", { cache: "no-cache" }).then(r => r.json()).then(start).catch(err => {
  document.body.classList.remove("loading");
  document.getElementById("view").innerHTML = `<section class="wrap" style="padding:160px 0"><h1>Couldn't load the course.</h1><p style="color:var(--mute);margin-top:16px">${String(err)}. Open this page through the local server (python3 serve.py), not as a file.</p></section>`;
});
function start(COURSE) {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const view = $("#view");
  // a cross-page transition is skipped when the next page doesn't opt in (option 1): that's fine, keep it quiet
  addEventListener("pageswap", e => { const t = e.viewTransition; if (t) [t.ready, t.finished, t.updateCallbackDone].forEach(q => q.catch(() => {})); });
  addEventListener("pagereveal", e => { const t = e.viewTransition; if (t) [t.ready, t.finished, t.updateCallbackDone].forEach(q => q.catch(() => {})); });
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;

  // ---------- release mode + review mode ----------
  const META = COURSE.meta, Q = new URLSearchParams(location.search);
  const FULL = Q.get("mode") === "full" || META.releaseMode === "full";
  const REVIEW = Q.get("review") === "1";
  const UNLOCK = Date.parse(META.unlockIso);
  const MB = META.mediaBase, SP = META.storagePrefix, DEF_BY = META.views.a.defaultBy;
  const cutVisible = c => (c.status === "live" || (REVIEW && c.status === "review")) && (FULL || c.release === "now");
  const levelLocked = l => !FULL && l.lockUntil && Date.now() < Date.parse(l.lockUntil);

  // ---------- adapt course.json to the shapes this UI uses ----------
  const DIFF_LABEL = { "beginner": "Beginner", "going-further": "Going further", "deep-dive": "Deep dive" };
  const LESSONS = {}, ALIAS = {};
  const LEVELS = COURSE.levels.map(l => ({ ...l, all: [], lessons: [], locked: [] }));
  [...COURSE.lessons].sort((a, b) => a.level - b.level || a.order - b.order).forEach(src => {
    const lvl = LEVELS.find(l => l.n === src.level);
    const vis = levelLocked(lvl) ? [] : src.cuts.filter(cutVisible);
    vis.sort((a, b) => (b.by === DEF_BY) - (a.by === DEF_BY));
    const lockable = src.cuts.some(c => c.release === "dec4" && (c.status === "live" || REVIEW)) || !!lvl.lockUntil;
    const state = vis.length ? "open" : lockable ? "locked" : "hidden";
    const main = vis[0] || src.cuts.find(c => c.status === "live") || src.cuts[0];
    const s = { ...src, id: src.slug, vis, main, state, diff: DIFF_LABEL[src.difficulty] || "Beginner", dur: main.dur, takeaway: src.takeaways[0] || "" };
    LESSONS[s.id] = s; src.aliases.forEach(a => ALIAS[a] = s.id);
    if (state === "hidden") return;
    lvl.all.push(s.id); (state === "open" ? lvl.lessons : lvl.locked).push(s.id);
  });
  const STATS = COURSE.stats, ONRAMP = COURSE.onramp.map(o => ({ k: o.k, h: o.title, p: o.text, link: o.link, cta: o.cta }));
  const ROUTES = Object.fromEntries(COURSE.routes.map(r => [r.id, { ...r, path: r.path.filter(id => LESSONS[id] && LESSONS[id].state !== "hidden") }]));
  const GLOSSARY = COURSE.glossary.map(g => ({ ...g, auto: g.autoOnly || (g.auto ? null : []) }));

  // ---------- course index ----------
  const ORDER = LEVELS.flatMap(l => l.lessons);          // lessons you can watch now
  const LEVEL_OF = {}; LEVELS.forEach(l => l.all.forEach(id => LEVEL_OF[id] = l));
  const TOTAL = ORDER.length;
  const isOpen = id => LESSONS[id] && LESSONS[id].state === "open";
  const fmtPath = (c, f) => MB + c.formats[f === "v" ? "9:16" : "16:9"];
  const vid = id => { const c = LESSONS[id].main; return MB + (c.formats["16:9"] || c.formats["9:16"]); };
  const poster = id => MB + LESSONS[id].main.poster;
  const pad = n => String(n).padStart(2, "0");
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const secs = d => { const [m, s] = d.split(":").map(Number); return m * 60 + s; };
  const levelRuntime = l => { const t = l.lessons.reduce((a, id) => a + secs(LESSONS[id].dur), 0); return t >= 60 ? `${Math.floor(t / 60)} min ${pad(t % 60)} s` : `${t} s`; };
  const MODEL = { "model-2": "Claude Opus 5.5", "model-1": "Gemini 4 Neon" };
  const SCOPE = { any: "Works in any agent tool", kiro: "Kiro specific" };
  // A lesson's cuts are named by what the learner gets: the shortest is "Quick", the longest "Full walkthrough"
  // (or just "Longer cut" when even the longest is under a minute).
  const cutKind = (s, c) => {
    if (s.vis.length < 2) return "";
    const by = [...s.vis].sort((a, b) => secs(a.dur) - secs(b.dur)), lo = by[0], hi = by[by.length - 1];
    if (secs(lo.dur) === secs(hi.dur)) return "";
    return c === lo ? "Quick" : c === hi ? (secs(hi.dur) >= 60 ? "Full walkthrough" : "Longer cut") : "";
  };
  const cutName = (s, c) => cutKind(s, c) || c.label;
  const quickSecs = id => { const s = LESSONS[id]; return s.vis.length ? Math.min(...s.vis.map(c => secs(c.dur))) : secs(s.dur); };
  const COMPARABLE = () => ORDER.filter(id => new Set(LESSONS[id].vis.map(c => c.by)).size === 2);

  // ---------- countdown to the Dec 4 release ----------
  const left = () => { const ms = Math.max(0, UNLOCK - Date.now()); const d = Math.floor(ms / 864e5), h = Math.floor(ms / 36e5) % 24, m = Math.floor(ms / 6e4) % 60, s = Math.floor(ms / 1e3) % 60; return { d, h, m, s, done: ms === 0 }; };
  const countdownHTML = () => `<span class="cd" data-countdown>${["d", "h", "m", "s"].map(k => `<span><b data-cd="${k}">00</b><small>${k}</small></span>`).join("")}</span>`;
  const unlockDate = new Date(UNLOCK).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZoneName: "short" });
  function countdowns(root) {
    const els = $$("[data-countdown]", root); if (!els.length) return;
    const tick = () => { const t = left(); els.forEach(el => ["d", "h", "m", "s"].forEach(k => { const b = el.querySelector(`[data-cd="${k}"]`); if (b) b.textContent = pad(t[k]); })); };
    tick(); const iv = setInterval(tick, 1000); onCleanup(() => clearInterval(iv));
  }

  // ---------- difficulty ----------
  const DIFFS = ["Beginner", "Going further", "Deep dive"];
  const diffOf = id => LESSONS[id].diff || "Beginner";
  const diffCls = d => ({ "Beginner": "d-b", "Going further": "d-g", "Deep dive": "d-d" }[d] || "d-b");
  const diffChip = id => `<span class="diff ${diffCls(diffOf(id))}">${diffOf(id)}</span>`;

  // ---------- glossary ----------
  const gslug = t => t.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const GL_TERMS = GLOSSARY.map(g => ({ ...g, key: gslug(g.term) }));
  const GL_BY = Object.fromEntries(GL_TERMS.map(g => [g.key, g]));
  // longest spellings first, so "MCP server" wins over shorter terms and "sub-agent" over "agent"
  const GL_PATTERNS = GL_TERMS.flatMap(g => (g.auto || [g.term, ...(g.match || [])]).map(w => ({ w, key: g.key }))).sort((a, b) => b.w.length - a.w.length);
  const reEsc = w => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const GL_RE = GL_PATTERNS.length ? new RegExp(`(?<![\\w-])(${GL_PATTERNS.map(p => reEsc(p.w)).join("|")})(?![\\w-])`, "gi") : null;
  const glKeyFor = w => (GL_PATTERNS.find(p => p.w.toLowerCase() === w.toLowerCase()) || {}).key;
  // wrap the first use of each term inside [data-gloss] elements of a view
  function glossify(root) {
    if (!GL_RE) return;
    const used = new Set();
    $$("[data-gloss]", root).forEach(el => {
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, { acceptNode: n => n.parentElement.closest(".gl, a, q, .ch") ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT });
      const nodes = []; while (walker.nextNode()) nodes.push(walker.currentNode);
      nodes.forEach(node => {
        const txt = node.textContent; let out = null, last = 0, m;
        GL_RE.lastIndex = 0;
        while ((m = GL_RE.exec(txt))) {
          const key = glKeyFor(m[1]); if (!key || used.has(key)) continue;
          used.add(key); out = out || document.createDocumentFragment();
          out.append(txt.slice(last, m.index));
          const sp = document.createElement("span"); sp.className = "gl"; sp.tabIndex = 0; sp.dataset.term = key; sp.textContent = m[1];
          sp.setAttribute("role", "button"); sp.setAttribute("aria-label", `${m[1]}: show definition`);
          out.append(sp); last = m.index + m[1].length;
        }
        if (out) { out.append(txt.slice(last)); node.replaceWith(out); }
      });
    });
  }
  // one shared tooltip card
  const gtip = document.createElement("div"); gtip.className = "gtip"; gtip.setAttribute("role", "tooltip"); document.body.append(gtip);
  let gtipFor = null, gtipHide;
  function showTip(el) {
    const g = GL_BY[el.dataset.term]; if (!g) return;
    clearTimeout(gtipHide); gtipFor = el;
    gtip.innerHTML = `<div class="gt-k">Glossary</div><b>${g.term}</b><p>${g.def}</p><a href="#/glossary/${g.key}">All terms →</a>`;
    gtip.classList.add("show");
    const r = el.getBoundingClientRect(), w = Math.min(340, innerWidth - 24);
    gtip.style.width = w + "px";
    const left = Math.max(12, Math.min(innerWidth - w - 12, r.left + r.width / 2 - w / 2));
    const h = gtip.offsetHeight; const above = r.top - h - 12 > 70;
    gtip.style.left = left + "px"; gtip.style.top = (above ? r.top - h - 12 : r.bottom + 12) + "px";
    gtip.classList.toggle("below", !above);
  }
  const hideTip = (now) => { clearTimeout(gtipHide); gtipHide = setTimeout(() => { gtip.classList.remove("show"); gtipFor = null; }, now ? 0 : 160); };
  document.addEventListener("pointerover", e => { const el = e.target.closest(".gl"); if (el && e.pointerType === "mouse") showTip(el); else if (e.target.closest(".gtip")) clearTimeout(gtipHide); });
  document.addEventListener("pointerout", e => { if (e.pointerType !== "mouse") return; if (e.target.closest(".gl, .gtip") && !(e.relatedTarget && e.relatedTarget.closest && e.relatedTarget.closest(".gl, .gtip"))) hideTip(); });
  document.addEventListener("click", e => {
    const el = e.target.closest(".gl");
    if (el) { e.preventDefault(); gtipFor === el && gtip.classList.contains("show") ? hideTip(true) : showTip(el); return; }
    if (!e.target.closest(".gtip")) hideTip(true);
  });
  document.addEventListener("focusin", e => { const el = e.target.closest && e.target.closest(".gl"); if (el) showTip(el); });
  document.addEventListener("focusout", e => { if (e.target.closest && e.target.closest(".gl")) hideTip(); });
  addEventListener("scroll", () => gtipFor && hideTip(true), { passive: true });
  addEventListener("keydown", e => { if (e.key === "Escape") hideTip(true); });

  // ---------- starting point ----------
  const getRoute = () => { const k = localStorage.getItem(SP + "route"); return ROUTES[k] ? k : null; };
  const routeNext = k => { const r = ROUTES[k], d = store.done; const p = r.path.filter(isOpen); return p.find(id => !d.has(id)) || p[p.length - 1]; };

  // ---------- progress ----------
  // one-time migration from the old site's keys (zh.*), mapping old lesson ids to slugs
  if (!localStorage.getItem(SP + "migrated")) {
    try {
      const slug = id => LESSONS[id] ? id : ALIAS[id];
      const od = JSON.parse(localStorage.getItem("zh.done") || "[]"), ot = JSON.parse(localStorage.getItem("zh.try") || "{}");
      const nd = new Set(JSON.parse(localStorage.getItem(SP + "done") || "[]")); od.forEach(id => slug(id) && nd.add(slug(id)));
      const nt = JSON.parse(localStorage.getItem(SP + "try") || "{}"); Object.entries(ot).forEach(([id, v]) => { const s = slug(id); if (s && !nt[s]) nt[s] = v; });
      localStorage.setItem(SP + "done", JSON.stringify([...nd])); localStorage.setItem(SP + "try", JSON.stringify(nt));
      const or = localStorage.getItem("zh.route"); if (or && !localStorage.getItem(SP + "route")) localStorage.setItem(SP + "route", or);
    } catch {}
    localStorage.setItem(SP + "migrated", "1");
  }
  if (window.top === window) localStorage.setItem(SP + "view", "a"); // not when shown as the intro page's preview
  const store = {
    get done() { try { return new Set(JSON.parse(localStorage.getItem(SP + "done") || "[]").filter(isOpen)); } catch { return new Set(); } },
    set done(s) { const keep = JSON.parse(localStorage.getItem(SP + "done") || "[]").filter(id => !isOpen(id)); localStorage.setItem(SP + "done", JSON.stringify([...keep, ...s])); },
    get tries() { try { return JSON.parse(localStorage.getItem(SP + "try") || "{}"); } catch { return {}; } },
    set tries(o) { localStorage.setItem(SP + "try", JSON.stringify(o)); },
  };
  const rankFor = n => n >= TOTAL ? "Hero" : LEVELS[Math.min(5, Math.floor(n / TOTAL * 6))].rank;
  function updateXP() {
    const n = store.done.size;
    $("#xpbar").style.strokeDashoffset = 100.5 * (1 - n / TOTAL);
    $("#xpRank").textContent = rankFor(n);
    $("#xpCount").textContent = `${n} / ${TOTAL} lessons`;
  }

  // ---------- per-view lifecycle ----------
  let cleanups = [];
  let scrollers = [];
  const onCleanup = f => cleanups.push(f);
  const onScroll = f => { scrollers.push(f); f(); };
  let ticking = false;
  addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(() => { scrollers.forEach(f => f()); ticking = false; }); } }, { passive: true });
  addEventListener("resize", () => scrollers.forEach(f => f()));

  // ---------- text effects ----------
  function split(el) {
    if (el.dataset.split) return; el.dataset.split = 1;
    let i = 0;
    const walk = node => {
      [...node.childNodes].forEach(c => {
        if (c.nodeType === 3) {
          const frag = document.createDocumentFragment();
          c.textContent.split(/(\s+)/).forEach(tok => {
            if (!tok) return;
            if (/^\s+$/.test(tok)) { frag.append(" "); return; }
            const w = document.createElement("span"); w.className = "w";
            [...tok].forEach(ch => { const s = document.createElement("span"); s.className = "ch"; s.style.setProperty("--i", i++); s.textContent = ch; w.append(s); });
            frag.append(w);
          });
          c.replaceWith(frag);
        } else if (c.nodeType === 1 && c.classList.contains("grad")) {
          // Gradient text animates as one unit: Safari won't paint a parent's background-clip:text into split child spans.
          const w = document.createElement("span"); w.className = "w";
          c.replaceWith(w); w.append(c);
          c.classList.add("ch"); c.style.setProperty("--i", i); i += c.textContent.length;
        } else if (c.nodeType === 1) walk(c);
      });
    };
    walk(el); el.classList.add("split");
  }
  const GLYPHS = "!<>-_\\/[]{}—=+*^?#01アイウエオ";
  function scramble(el) {
    const final = el.dataset.text || el.textContent; el.dataset.text = final;
    let f = 0; const total = 26;
    const run = () => {
      el.textContent = [...final].map((c, i) => (c === " " || i < (f / total) * final.length) ? c : GLYPHS[Math.random() * GLYPHS.length | 0]).join("");
      if (++f <= total) requestAnimationFrame(run); else el.textContent = final;
    };
    run();
  }
  function countUp(el, to, dur = 1800, fmt = n => n.toLocaleString("en-US")) {
    const from = +(el.dataset.from || 0); const t0 = performance.now();
    const tick = now => { const p = Math.min(1, (now - t0) / dur); const e = 1 - Math.pow(1 - p, 4); el.textContent = fmt(Math.round(from + (to - from) * e)); if (p < 1) requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  }

  // ---------- reveal observer ----------
  function observe(root) {
    $$("[data-split]", root).forEach(el => { if (!el.classList.contains("split")) { el.removeAttribute("data-split"); split(el); el.setAttribute("data-reveal-split", ""); } });
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      const el = e.target; el.classList.add("in"); io.unobserve(el);
      if (el.matches(".scramble")) scramble(el);
      if (el.dataset.count) countUp(el, +el.dataset.count);
      el.dispatchEvent(new CustomEvent("reveal"));
    }), { threshold: .15, rootMargin: "0px 0px -6% 0px" });
    $$("[data-reveal], [data-reveal-split], .scramble, [data-count], .stat, [data-onreveal]", root).forEach(el => io.observe(el));
    onCleanup(() => io.disconnect());
  }

  // ---------- interactions ----------
  function magnetic(root) {
    if (!fine) return;
    $$("[data-magnetic]", root).forEach(el => {
      const move = e => { const r = el.getBoundingClientRect(); const x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2; el.style.transform = `translate(${x * .25}px, ${y * .35}px)`; };
      const leave = () => el.style.transform = "";
      el.addEventListener("pointermove", move); el.addEventListener("pointerleave", leave);
    });
  }
  function tilt(root) {
    if (!fine) return;
    $$("[data-tilt]", root).forEach(el => {
      el.addEventListener("pointermove", e => {
        const r = el.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        el.style.setProperty("--ry", `${(x - .5) * 8}deg`); el.style.setProperty("--rx", `${(.5 - y) * 8}deg`);
        el.style.setProperty("--gx", `${x * 100}%`); el.style.setProperty("--gy", `${y * 100}%`);
      });
      el.addEventListener("pointerleave", () => { el.style.setProperty("--rx", "0deg"); el.style.setProperty("--ry", "0deg"); });
    });
  }
  function hoverPreviews(root) {
    $$(".lesson-card:not(.lc-locked)", root).forEach(card => {
      const media = $(".lc-media", card); let v;
      card.addEventListener("pointerenter", () => {
        if (!fine) return;
        if (!v) { v = document.createElement("video"); v.muted = true; v.loop = true; v.playsInline = true; v.preload = "auto"; v.src = vid(card.dataset.id);
          v.addEventListener("playing", () => v.classList.add("ready")); media.insertBefore(v, media.querySelector(".dur")); }
        v.currentTime = Math.min(2, v.duration || 0) || 0; v.play().catch(() => {});
      });
      card.addEventListener("pointerleave", () => v && v.pause());
    });
  }
  // shared-element morph: the card you click becomes the lesson's screen
  document.addEventListener("click", e => {
    const a = e.target.closest("a[href^='#/lesson/']");
    document.documentElement.style.setProperty("--vx", `${e.clientX}px`);
    document.documentElement.style.setProperty("--vy", `${e.clientY}px`);
    $$("[style*='view-transition-name']").forEach(el => el.style.viewTransitionName = "");
    if (a) { const m = a.querySelector(".lc-media, .vt-src"); if (m) m.style.viewTransitionName = "hero-media"; }
  }, true);

  // ---------- confetti burst ----------
  const bc = $("#burst"), bx = bc.getContext("2d"); let parts = [], bRun = false;
  function burst(x, y, n = 110) {
    bc.width = innerWidth * devicePixelRatio; bc.height = innerHeight * devicePixelRatio; bx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
    const cols = ["#3cf0c5", "#9b6bff", "#ff7a3d", "#ff6ad5", "#ffffff"];
    for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, s = 4 + Math.random() * 11;
      parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 6, r: 2 + Math.random() * 5, c: cols[i % cols.length], life: 1, rot: Math.random() * 6, vr: (Math.random() - .5) * .4, sq: Math.random() > .5 }); }
    if (!bRun) { bRun = true; requestAnimationFrame(stepB); }
  }
  function stepB() {
    bx.clearRect(0, 0, innerWidth, innerHeight);
    parts.forEach(p => { p.vy += .32; p.vx *= .985; p.x += p.vx; p.y += p.vy; p.rot += p.vr; p.life -= .011;
      bx.save(); bx.globalAlpha = Math.max(0, p.life); bx.fillStyle = p.c; bx.translate(p.x, p.y); bx.rotate(p.rot);
      if (p.sq) bx.fillRect(-p.r, -p.r / 2, p.r * 2, p.r); else { bx.beginPath(); bx.arc(0, 0, p.r / 1.4, 0, 7); bx.fill(); } bx.restore(); });
    parts = parts.filter(p => p.life > 0 && p.y < innerHeight + 40);
    if (parts.length) requestAnimationFrame(stepB); else { bRun = false; bx.clearRect(0, 0, innerWidth, innerHeight); }
  }
  let toastT;
  function toast(badge, t, s) {
    $("#toastBadge").textContent = badge; $("#toastT").textContent = t; $("#toastS").textContent = s;
    const el = $("#toast"); el.classList.add("show"); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove("show"), 3400);
  }

  // ---------- theme per route ----------
  function theme(hue, inten) {
    document.documentElement.style.setProperty("--hue", hue);
    window.GL && GL.setHue(hue); window.GL && GL.setIntensity(inten);
  }

  // =====================================================================
  // HOME
  // =====================================================================
  function homeHTML() {
    const deckCards = [
      { id: "conductor-mode", x: "-8%", y: "-8%", z: "-160px", r: "-6deg" },
      { id: "what-4000-credits-bought", x: "46%", y: "-16%", z: "-260px", r: "5deg" },
      { id: "customize-tour", x: "52%", y: "56%", z: "-120px", r: "-3deg" },
      { id: "ai-drafts-person-decides", x: "-14%", y: "62%", z: "-220px", r: "4deg" },
      { id: isOpen("demo") ? "demo" : "what-an-agent-is", x: "20%", y: "22%", z: "40px", r: "-1deg", live: true },
    ];
    const demoOpen = isOpen("demo");
    const words = [
      ["I've done most of the app in <em>one session</em> with conductor mode.", "Credits and board review · Nov 25"],
      ["I'm not worried about building the <em>intelligence layer</em> or maintaining it. Kiro Crew is doing all that for me.", "Dental Crew walkthrough · Nov 30"],
      ["Just give it the link to that install. <em>That's all</em> I'm gonna do.", "Fresh Mac install · Nov 30"],
      ["This helps even for the agents. Any new chat, it's more of like a <em>memory</em>.", "Technical walkthrough · Nov 30"],
      ["Oh nice. It's doing <em>steering</em>. Okay, I wasn't expecting this.", "Kiro Crew tour · Nov 23"],
      ["I like it because workflows are <em>safer</em> and more deterministic.", "First session · Nov 22"],
    ];
    const done = store.done;
    return `
    <section class="hero" id="hero">
      <div class="wrap hero-copy">
        <h1 data-split><span class="l1">Zero</span><span class="l2"><span class="arrow-ch">→</span><span class="grad">Hero</span></span><span class="l3">in <span class="serif">Kiro</span></span></h1>
        <p class="hero-sub" data-reveal style="--d:.7s">${META.pitch}</p>
        <div class="hero-cta" data-reveal style="--d:.85s">
          <a class="btn btn-primary" href="#/" data-goto="picker" data-magnetic data-hover>Pick your starting point <span class="arr">→</span></a>
          ${demoOpen ? `<a class="btn btn-ghost" href="#/lesson/demo" data-magnetic data-label="Play"><span class="play-dot"></span> Watch the 3-minute demo</a>` : `<a class="btn btn-ghost" href="#/level/5" data-magnetic data-hover><span class="lock-dot">🔒</span> Demo · Dec 4</a>`}
        </div>
      </div>
      <div class="deck" id="deck">
        ${deckCards.map(c => `<div class="card ${c.live ? "vid" : ""}" style="--x:${c.x};--y:${c.y};--z:${c.z};--r:${c.r};background-image:url(${poster(c.id)})">${c.live ? `<video src="${vid(c.id)}" muted loop playsinline autoplay preload="auto" poster="${poster(c.id)}"></video>` : ""}</div>`).join("")}
      </div>
      <div class="wrap hero-meta">
        <span class="scroll-hint"><i></i>Scroll</span>
      </div>
    </section>

    <section class="sec picker-sec" id="picker">
      <div class="wrap">
        <div class="picker" data-reveal>
          <div class="picker-head"><h3>Where are you starting?</h3></div>
          <div class="picker-opts">${Object.entries(ROUTES).map(([k, r]) => `<button class="pick" data-route="${k}" data-hover><span class="pick-dot"></span>${r.label}</button>`).join("")}</div>
          <div class="picker-out" id="pickOut"></div>
        </div>
      </div>
    </section>

    <section class="sec onramp" id="onramp" style="padding-top:0">
      <div class="wrap">
        <div class="sec-head">
          <div><h2 data-split>Before you <span class="serif">start.</span></h2></div>
        </div>
        <div class="onramp-grid">
          ${ONRAMP.map((o, i) => `<details class="or-card" data-reveal style="--d:${i * .08}s"><summary data-hover><span class="or-k">${o.k}</span><h3>${o.h}</h3><i class="or-plus" aria-hidden="true">+</i></summary><div class="or-more"><p data-gloss>${o.p}</p><a class="or-link" href="#/lesson/${o.link}" data-hover>${o.cta} <span class="arr">→</span></a></div></details>`).join("")}
        </div>
      </div>
    </section>

    <div class="marquee" aria-hidden="true"><div class="marquee-track">
      ${[0, 1].map(() => `<span>Conductor mode</span><span class="serif">side chats</span><span>Powers</span><span class="serif">comment steering</span><span>Workflows</span><span class="serif">grounding</span><span>Permission modes</span><span class="serif">one install file</span>`).join("")}
    </div></div>

    <section class="sec" id="path">
      <div class="wrap">
        <div class="sec-head">
          <div><h2 data-split>Six levels. <span class="serif">Zero</span> to <span class="grad">Hero.</span></h2></div>
        </div>
        <div class="path" id="pathWrap">
          <svg class="path-svg" id="pathSvg"><defs><linearGradient id="pathgrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9b6bff"/><stop offset=".5" stop-color="#ff7a3d"/><stop offset="1" stop-color="#3cf0c5"/></linearGradient></defs><path class="ghost"/><path class="live"/></svg>
          <div class="path-orb" id="pathOrb"></div>
          <div class="levels">
            ${LEVELS.map(l => {
              const n = l.lessons.filter(id => done.has(id)).length, lk = levelLocked(l);
              return `<article class="level ${lk ? "is-locked" : ""}" style="--lh:${l.hue}" data-reveal>
                <a class="level-card" href="#/level/${l.n}" data-tilt data-hover>
                  <span class="level-num">${pad(l.n)}</span>
                  <span class="rank">${l.rank}</span>
                  <h3>${l.title}</h3>
                  <div class="level-more"><div><div class="kick">${l.kicker}</div><p>${l.blurb}</p></div></div>
                  ${lk ? `<div class="level-lock"><span>🔒 Dec 4</span>${countdownHTML()}</div>` : ""}
                  <div class="level-foot"><span class="lp" style="--p:${l.lessons.length ? n / l.lessons.length : 0}"><i></i></span><span>${lk ? "Dec 4" : `${n}/${l.lessons.length}`}</span><span class="go"><i>→</i></span></div>
                </a>
                <div class="level-thumbs">${l.all.slice(0, 3).map(id => `<div class="t" style="background-image:url(${poster(id)})"></div>`).join("")}</div>
              </article>`;
            }).join("")}
          </div>
        </div>
      </div>
    </section>

    <section class="sec" id="agent">
      <div class="wrap agent">
        <div class="orbit" id="orbit" data-reveal>
          <svg viewBox="0 0 600 600"><circle class="ring" data-ring="0" cx="300" cy="300" r="150"/><circle class="ring" data-ring="1" cx="300" cy="300" r="215"/><circle class="ring" data-ring="2" cx="300" cy="300" r="280"/></svg>
          <div class="orbit-core"><b id="coreLbl">Agent</b></div>
          ${[["Model", "thinks", "#9b6bff", "25", "28s", "0s"], ["Harness", "loops", "#ff7a3d", "35.8", "40s", "-12s"], ["Tools", "reaches", "#3cf0c5", "46.6", "54s", "-30s"]]
            .map(([t, s, c, r, d, del], i) => `<div class="sat"><div class="sat-arm" style="--t:${d};--del:${del}"><div class="sat-body" style="--r:calc(${r} * var(--osz, 6));--t:${d};--del:${del}"><button data-sat="${i}" style="--c:${c}" data-hover>${t}<small>${s}</small></button></div></div></div>`).join("")}
        </div>
        <div class="agent-info">
          <h3 data-split>An agent is <span class="serif">three</span> things.</h3>
          <div class="agent-swap" id="agentSwap"></div>
          <a class="btn btn-ghost" style="margin-top:34px" href="#/lesson/what-an-agent-is" data-magnetic data-hover>Watch <span class="arr">→</span></a>
        </div>
      </div>
    </section>

    <section class="sec" id="boardSec">
      <div class="wrap board-sec">
        <div class="board-copy">
          <span class="eyebrow scramble">Conductor mode</span>
          <h3 class="board-h" data-split>One chat. <span class="serif">A board of work.</span></h3>
          <a class="btn btn-ghost" style="margin-top:34px" href="#/lesson/conductor-mode" data-magnetic data-hover>Watch <span class="arr">→</span></a>
        </div>
        <div class="board" id="board" data-onreveal data-reveal><div class="board-head"><span>Board</span></div></div>
      </div>
    </section>

    <section class="words" id="words">
      <div class="words-sticky">
        <div class="words-label"><span class="eyebrow">In my own words</span></div>
        <div class="words-track" id="wordsTrack">
          ${words.map(([q, c]) => `<div class="word-card"><blockquote>“${q}”</blockquote><cite>${c}</cite></div>`).join("")}
        </div>
        <div class="words-progress"><span id="wordsBar"></span></div>
      </div>
    </section>

    <section class="sec" style="padding-top:clamp(60px,8vw,120px)">
      <div class="wrap">
        <a class="feature ${demoOpen ? "" : "locked"}" href="${demoOpen ? "#/lesson/demo" : "#/level/5"}" data-reveal data-label="${demoOpen ? "Play" : "Soon"}">
          ${demoOpen ? `<video class="vt-src" src="${vid("demo")}" muted loop playsinline preload="metadata" poster="${poster("demo")}" id="featVid"></video>` : `<img class="vt-src" src="${poster("demo")}" alt="">`}
          <div class="feature-copy">
            <div><h3>Dental Crew, <span class="serif">built on Kiro Crew.</span></h3>${demoOpen ? "" : `<div class="feat-lock">${countdownHTML()}</div>`}</div>
            <span class="play">${demoOpen ? "Play" : "🔒"}</span>
          </div>
        </a>
      </div>
    </section>

    <section class="end">
      <div class="wrap">
        <h2 data-split>Start at <span class="grad">zero.</span></h2>
        <a class="btn btn-primary" style="margin-top:44px" href="#/level/0" data-magnetic data-hover>Begin <span class="arr">→</span></a>
        <div class="foot"><span>© 2026 Fadi · zuabi.dev</span><span class="foot-links"><a href="#/about" data-hover>About this course</a><a class="js-switch" href="../b/" data-theme-switch data-hover>Switch theme</a></span></div>
      </div>
    </section>`;
  }

  function pickerMount() {
    const out = $("#pickOut"); if (!out) return;
    const draw = () => {
      const k = getRoute();
      $$(".pick").forEach(b => b.classList.toggle("on", b.dataset.route === k));
      if (!k) { out.innerHTML = ""; out.classList.remove("show"); return; }
      const r = ROUTES[k], start = r.start, s = LESSONS[start], done = store.done;
      out.innerHTML = `
        <a class="pick-start" href="#/lesson/${start}" data-label="Start">
          <div class="ps-media"><img src="${poster(start)}" alt=""><span class="dur">${s.dur}</span></div>
          <div class="ps-body"><span class="ps-k">Start here</span><h3>${s.title}</h3><p>${r.why}</p></div>
        </a>
        <div class="pick-route"><span class="ps-k">Your route · ${r.path.length} lessons · about ${Math.max(1, Math.round(r.path.reduce((a, id) => a + quickSecs(id), 0) / 60))} min</span>
          <ol>${r.path.map(id => `<li class="${done.has(id) ? "done" : ""} ${isOpen(id) ? "" : "lk"}"><a href="#/lesson/${id}" data-hover><span>${LEVEL_OF[id].n}</span>${LESSONS[id].title}${isOpen(id) ? "" : " <small>· Dec 4</small>"}</a></li>`).join("")}</ol>
          <button class="pick-clear" id="pickClear" data-hover>Clear my choice</button></div>`;
      out.classList.add("show");
      $("#pickClear").addEventListener("click", () => { localStorage.removeItem(SP + "route"); draw(); });
    };
    $$(".pick").forEach(b => b.addEventListener("click", () => { localStorage.setItem(SP + "route", b.dataset.route); draw(); window.GL && GL.pulse(); }));
    draw();
  }

  function homeMount() {
    pickerMount();
    // hero deck parallax
    const deck = $("#deck");
    requestAnimationFrame(() => setTimeout(() => deck.classList.add("in"), 250));
    const pm = e => { deck.style.setProperty("--mx", e.clientX / innerWidth - .5); deck.style.setProperty("--my", e.clientY / innerHeight - .5); };
    addEventListener("pointermove", pm); onCleanup(() => removeEventListener("pointermove", pm));
    onScroll(() => { const y = scrollY; deck.style.translate = `0 ${y * -.25}px`; $(".hero-copy").style.translate = `0 ${y * .18}px`; $(".hero-copy").style.opacity = Math.max(0, 1 - y / (innerHeight * .8)); });
    setTimeout(() => $$("#hero [data-reveal-split]").forEach(el => el.classList.add("in")), 80);

    // path line
    const wrap = $("#pathWrap"), svg = $("#pathSvg"), ghost = $(".ghost", svg), live = $(".live", svg), orb = $("#pathOrb");
    let len = 0;
    const build = () => {
      const W = wrap.getBoundingClientRect(); const pts = [];
      $$(".level-card", wrap).forEach((c, i) => {
        const r = c.getBoundingClientRect(); const left = i % 2 === 0;
        const x = innerWidth < 860 ? 0 : (left ? r.right - W.left + 30 : r.left - W.left - 30);
        pts.push([x, r.top - W.top + r.height / 2]);
      });
      if (!pts.length) return;
      let d = `M ${W.width / 2} -60 `; let prev = [W.width / 2, -60];
      pts.forEach(p => { const my = (prev[1] + p[1]) / 2; d += `C ${prev[0]} ${my}, ${p[0]} ${my}, ${p[0]} ${p[1]} `; prev = p; });
      d += `C ${prev[0]} ${prev[1] + 120}, ${W.width / 2} ${W.height - 40}, ${W.width / 2} ${W.height + 60}`;
      ghost.setAttribute("d", d); live.setAttribute("d", d); len = live.getTotalLength();
      live.style.strokeDasharray = len;
    };
    build(); setTimeout(build, 600);
    const ro = new ResizeObserver(build); ro.observe(wrap); onCleanup(() => ro.disconnect());
    onScroll(() => {
      if (!len) return;
      const r = wrap.getBoundingClientRect(); const p = Math.max(0, Math.min(1, (innerHeight * .55 - r.top) / r.height));
      live.style.strokeDashoffset = len * (1 - p);
      const pt = live.getPointAtLength(len * p); orb.style.transform = `translate(${pt.x}px, ${pt.y}px)`; orb.style.opacity = p > 0 && p < 1 ? 1 : .3;
    });

    // agent orbit
    const orbit = $("#orbit");
    const setOsz = () => orbit.style.setProperty("--osz", orbit.getBoundingClientRect().width / 100 + "px"); setOsz();
    const ro2 = new ResizeObserver(setOsz); ro2.observe(orbit); onCleanup(() => ro2.disconnect());
    const INFO = [
      { k: "Piece one · the model", h: "The model does the thinking.", p: "This is the part everyone talks about. In Kiro you pick it in the model picker, and every model shows its credit multiplier right there.", ex: ["Auto", "Opus 5.5", "pick by cost, not name"], hue: 268, core: "Model" },
      { k: "Piece two · the harness", h: "The harness runs the loop.", p: "The program around the model that plans, calls tools and keeps going. Kiro Agent is the default in Kiro Crew, but you can bring your own, like the GitHub Copilot CLI.", ex: ["Kiro Agent", "Copilot CLI", "know what you lose"], hue: 22, core: "Harness" },
      { k: "Piece three · the tools", h: "Tools are what it can reach.", p: "Skills, MCP servers, files. In Kiro, powers bundle them up. Add a power and the same chat becomes a different agent.", ex: ["skills", "powers", "MCP servers", "your repo"], hue: 168, core: "Tools" },
    ];
    let cur = -1, auto;
    const show = i => {
      if (i === cur) return; cur = i;
      const d = INFO[i]; const box = $("#agentSwap");
      box.innerHTML = `<div class="k">${d.k}</div><h4>${d.h}</h4><p>${d.p}</p><div class="ex">${d.ex.map(x => `<span>${x}</span>`).join("")}</div>`;
      box.classList.remove("swapping"); void box.offsetWidth; box.classList.add("swapping");
      $$("[data-sat]").forEach(b => b.classList.toggle("on", +b.dataset.sat === i));
      $$(".ring").forEach(r => r.classList.toggle("active", +r.dataset.ring === i));
      $("#coreLbl").textContent = d.core;
      orbit.style.setProperty("--hue", d.hue); window.GL && GL.pulse();
    };
    show(0);
    auto = setInterval(() => show((cur + 1) % 3), 4200); onCleanup(() => clearInterval(auto));
    $$("[data-sat]").forEach(b => b.addEventListener("click", () => { clearInterval(auto); show(+b.dataset.sat); }));

    // conductor board
    const board = $("#board");
    for (let i = 0; i < 84; i++) { const c = document.createElement("div"); c.className = "cell"; board.append(c); }
    board.addEventListener("reveal", () => {
      const cells = $$(".cell", board); const idx = cells.map((_, i) => i).sort(() => Math.random() - .5);
      const miss = new Set([idx[82], idx[83]]); let k = 0;
      const step = () => {
        for (let j = 0; j < 2 && k < 84; j++, k++) {
          const c = cells[idx[k]];
          if (miss.has(idx[k])) c.classList.add("miss"); else { c.classList.add("done", "flash"); }
        }
        if (k < 84) setTimeout(step, 34);
      };
      setTimeout(step, 300);
    }, { once: true });

    // words horizontal scroll
    const words = $("#words"), track = $("#wordsTrack"), bar = $("#wordsBar");
    onScroll(() => {
      const r = words.getBoundingClientRect(); const max = words.offsetHeight - innerHeight;
      const p = Math.max(0, Math.min(1, -r.top / max));
      const dist = track.scrollWidth - innerWidth + innerWidth * .16;
      track.style.transform = `translate3d(${-dist * p}px,0,0)`; bar.style.transform = `scaleX(${p})`;
    });

    // feature video plays only when visible
    const fv = $("#featVid"); if (!fv) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting ? fv.play().catch(() => {}) : fv.pause(), { threshold: .3 });
    io.observe(fv); onCleanup(() => io.disconnect());
  }

  // =====================================================================
  // LEVEL
  // =====================================================================
  function levelHTML(l) {
    const done = store.done; const next = LEVELS[l.n + 1]; const prev = LEVELS[l.n - 1];
    const rk = getRoute(), route = rk ? ROUTES[rk] : null, onRoute = new Set(route ? route.path : []);
    const card = (id) => { const s = LESSONS[id], i = l.all.indexOf(id), lk = s.state !== "open", two = s.vis.some(c => cutKind(s, c) === "Full walkthrough"); return `
        <a class="lesson-card ${lk ? "lc-locked" : ""}" href="#/lesson/${id}" data-id="${id}" data-reveal style="--d:${(i % 6) * .08}s" data-label="${lk ? "Soon" : "Watch"}">
          <div class="lc-media"><img src="${poster(id)}" alt="" loading="lazy"><span class="idx">${l.n}.${i + 1}</span>${done.has(id) ? `<span class="chk">✓</span>` : ""}${lk ? `<span class="lc-lock">🔒 Dec 4</span>` : ""}<span class="dur">${s.dur}</span></div>
          <div class="lc-body"><h3>${onRoute.has(id) ? `<span class="lc-star" title="On your route">★</span>` : ""}${s.title}</h3><p class="lc-hook">${s.hook}</p>${two || (REVIEW && !s.textChecked) ? `<div class="lc-tags">${two ? `<span class="diff d-2">Quick + full</span>` : ""}${REVIEW && !s.textChecked ? `<span class="diff d-draft">Draft</span>` : ""}</div>` : ""}</div>
        </a>`; };
    const group = d => l.lessons.filter(id => diffOf(id) === d);
    const beg = group("Beginner"), fur = group("Going further"), deep = group("Deep dive");
    const nextUp = rk ? routeNext(rk) : null;
    return `
    <section class="lv-hero">
      <div class="big">${pad(l.n)}</div>
      <div class="wrap">
        <div class="crumbs"><a href="#/">Course</a> / <span>Level ${l.n}</span></div>
        <span class="rank" style="--h:${l.hue}">${l.rank}</span>
        <h1 data-split>${l.title}</h1>
        <details class="lv-about" data-reveal style="--d:.35s"><summary data-hover>About this level <i>+</i></summary><div class="lv-about-in" data-gloss><div class="kick">${l.kicker}</div><p>${l.blurb}</p></div></details>
        <div class="lv-bar" data-reveal style="--d:.5s">${LEVELS.map(x => `<a href="#/level/${x.n}" title="${esc(x.title)}" class="${x.n === l.n ? "cur" : ""} ${x.lessons.length && x.lessons.every(id => done.has(id)) ? "done" : ""}"></a>`).join("")}</div>
        ${l.locked.length && !l.lessons.length ? `<div class="lv-lock" data-reveal style="--d:.52s"><span>🔒</span>${countdownHTML()}</div>` : ""}
        ${route ? `<div class="route-hint" data-reveal style="--d:.55s"><span class="rh-k">Next on your route</span><a href="#/lesson/${nextUp}" data-hover>${LESSONS[nextUp].title}</a><a class="rh-change" href="#/" data-goto="picker" data-hover>change</a></div>` : ""}
      </div>
    </section>
    <section class="wrap">
      ${beg.length ? `<div class="lv-group-h"><span class="diff d-b">Beginner</span></div><div class="lessons">${beg.map(card).join("")}</div>` : ""}
      ${fur.length ? `<details class="lv-group" ${beg.length ? "" : "open"}><summary data-hover><span class="diff d-g">Going further</span><i>+</i></summary><div class="lessons">${fur.map(card).join("")}</div></details>` : ""}
      ${deep.length ? `<details class="lv-group"><summary data-hover><span class="diff d-d">Deep dives</span><i>+</i></summary><div class="lessons">${deep.map(card).join("")}</div></details>` : ""}
      ${l.locked.length ? `<div class="lv-group-h"><span class="diff d-lock">Dec 4</span>${l.lessons.length ? countdownHTML() : ""}</div><div class="lessons">${l.locked.map(card).join("")}</div>` : ""}
    </section>
    <div class="wrap lv-next">
      ${prev ? `<a href="#/level/${prev.n}" data-hover><div class="lab">← Level ${prev.n}</div><div class="t">${prev.title}</div></a>` : `<a href="#/" data-hover><div class="lab">←</div><div class="t">Course</div></a>`}
      ${next ? `<a href="#/level/${next.n}" style="text-align:right" data-hover><div class="lab">Level ${next.n} →</div><div class="t">${next.title}</div></a>` : `<a href="#/lesson/demo" style="text-align:right" data-hover><div class="lab">Finale →</div><div class="t">The demo</div></a>`}
    </div>`;
  }
  function levelMount() {
    countdowns(view);
    // reveal cards inside a group when it opens (they were hidden when the observer first looked)
    $$(".lv-group").forEach(d => d.addEventListener("toggle", () => { if (d.open) $$("[data-reveal]", d).forEach(el => el.classList.add("in")); }));
  }

  // ---------- glossary page ----------
  function glossaryHTML(focus) {
    const where = g => { const ws = [g.term, ...(g.match || [])].map(w => w.toLowerCase());
      return ORDER.filter(id => { const s = LESSONS[id]; const t = [s.title, s.hook, ...s.body].join(" ").toLowerCase(); return ws.some(w => new RegExp(`(?<![\\w-])${reEsc(w)}(?![\\w-])`).test(t)); }).slice(0, 4); };
    const terms = [...GL_TERMS].sort((a, b) => a.term.localeCompare(b.term));
    return `
    <section class="lv-hero gl-hero">
      <div class="wrap">
        <div class="crumbs"><a href="#/">Course</a> / <span>Glossary</span></div>
        <h1 data-split>Glossary</h1>
        <div class="gl-index" data-reveal style="--d:.4s">${terms.map(g => `<a href="#/glossary/${g.key}" data-hover>${g.term}</a>`).join("")}</div>
      </div>
    </section>
    <section class="wrap gl-list">
      ${terms.map(g => { const w = where(g); return `
        <article class="gl-item ${g.key === focus ? "focus" : ""}" id="g-${g.key}" data-reveal>
          <h3>${g.term}</h3>
          <div><p>${g.def}</p>${w.length ? `<div class="gl-where"><span>In</span>${w.map(id => `<a href="#/lesson/${id}" data-hover>${LESSONS[id].title}</a>`).join("")}</div>` : ""}</div>
        </article>`; }).join("")}
    </section>`;
  }

  // =====================================================================
  // LESSON
  // =====================================================================
  function cutTags(c) {
    return `${c.music ? `<span class="ctag">Music</span>` : ""}${c.status === "review" ? `<span class="ctag rv">In review</span>` : ""}${c.release === "dec4" ? `<span class="ctag d4">Dec 4</span>` : ""}`;
  }
  function lockedHTML(id) {
    return `<div class="screen h locked-screen" id="screen" style="view-transition-name:hero-media">
        <img src="${poster(id)}" alt=""><div class="lock-card"><span class="lock-ic">🔒</span><b>${unlockDate}</b>${countdownHTML()}</div></div>`;
  }
  function lessonHTML(id) {
    const s = LESSONS[id], l = LEVEL_OF[id], open = s.state === "open";
    const gi = ORDER.indexOf(id), li = l.all.indexOf(id);
    const seq = l.all.filter(x => isOpen(x) || x === id); // keep locked page navigable
    const prev = open ? ORDER[gi - 1] : seq[seq.indexOf(id) - 1], next = open ? ORDER[gi + 1] : (l.lessons.find(x => l.all.indexOf(x) > li) || ORDER[0]);
    const done = store.done.has(id); const tries = store.tries[id] || [];
    const byModel = ["model-2", "model-1"].sort((a, b) => (b === DEF_BY) - (a === DEF_BY)).map(m => [m, s.vis.filter(c => c.by === m)]).filter(([, cs]) => cs.length);
    const c0 = s.vis[0];
    const rk = getRoute(), rp = rk ? ROUTES[rk].path.filter(isOpen) : [], ri = rp.indexOf(id), rnext = ri >= 0 ? rp[ri + 1] : null;
    const draft = REVIEW && !s.textChecked ? `<span class="diff d-draft" title="textChecked is false in course.json">Draft · ${s.basis}</span>` : "";
    const needs = (s.needs || []).filter(n => LESSONS[n] && LESSONS[n].state !== "hidden");
    const many = s.vis.length > 1;
    return `
    <section class="ls"><div class="wrap">
      <header class="ls-head">
        <a class="ls-up" href="#/level/${l.n}" data-hover>← Level ${l.n}</a>
        <h1 data-split>${s.title}</h1>
        <div class="ls-meta"><span>${l.rank}</span><span id="cutDur">${open ? c0.dur : s.dur}</span>${SCOPE[s.scope] ? `<span class="scope sc-${s.scope}">${SCOPE[s.scope]}</span>` : ""}${draft}</div>
      </header>
      <div class="theater">
        ${open ? `
        <div class="screen ${c0.formats["16:9"] ? "h" : "v"}" id="screen" style="view-transition-name:hero-media"><div class="glow"></div>
          <video id="lv" src="${MB + (c0.formats["16:9"] || c0.formats["9:16"])}" poster="${MB + c0.poster}" controls playsinline preload="auto"></video></div>
        <div class="scrub" id="chapters"></div>
        <div class="theater-bar">
          <div class="seg" id="seg"><span class="pill"></span><button data-fmt="h">16:9</button><button data-fmt="v">9:16</button></div>
          ${many ? `<button class="cut-btn" id="cutBtn" aria-expanded="false" aria-controls="cuts" data-hover><span class="cut-n" aria-hidden="true">⇄</span><span id="cutLbl">${cutName(s, c0)}</span><i>▾</i></button>` : ""}
        </div>
        ${many ? `<div class="fold" id="cutsFold"><div class="fold-in"><div class="cutpick" id="cuts">
          <div class="cp-group">
            ${[...s.vis].sort((a, b) => secs(a.dur) - secs(b.dur)).map(c => `<button class="cp ${c === c0 ? "on" : ""}" data-cut="${c.id}" data-hover><img src="${MB + c.poster}" alt=""><span class="cp-t"><b>${cutName(s, c)}</b><small>${cutKind(s, c) ? c.label + " · " : ""}${c.formatDur ? Object.entries(c.formatDur).map(([f, d]) => `${f} ${d}`).join(" · ") : c.dur}</small><span class="cp-tags">${cutTags(c)}</span></span></button>`).join("")}</div>
        </div></div></div>` : ""}` : lockedHTML(id)}
      </div>
      ${open ? `
      <div class="ls-after">
        <p class="hook" data-gloss>${s.hook}</p>
        ${needs.length ? `<div class="needs"><span>Watch first</span>${needs.map(n => `<a href="#/lesson/${n}" data-hover>${LESSONS[n].title}</a>`).join("")}</div>` : ""}
        <div class="ls-tabs" role="group" aria-label="More on this lesson">
          <button class="tab" data-panel="note" aria-expanded="false" data-hover>Fadi's note</button>
          <button class="tab" data-panel="take" aria-expanded="false" data-hover>Remember</button>
          <button class="tab" data-panel="try" aria-expanded="false" data-hover>Try it <small id="tryN">${tries.length}/${s.tryit.length}</small></button>
          <button class="complete ${done ? "done" : ""}" id="complete" data-hover>${done ? "✓ Done" : "Mark done"}</button>
        </div>
        <div class="fold" data-fold="note"><div class="fold-in"><div class="panel">
          <div class="bodytxt" data-gloss>${s.body.map(p => `<p>${p}</p>`).join("")}</div>
          ${s.meter ? `<div class="minimeter"><div class="meter"><span class="budget">of 4,000</span><div class="meter-fill" id="miniFill"></div></div><div class="ticks" style="height:56px">${s.meter.slice(0, 3).map((n, i) => `<div class="tick on ${i === 2 ? "last" : ""}" style="left:${n / 40}%"><b>${n.toLocaleString("en-US")}</b></div>`).join("")}</div></div>` : ""}
          ${s.quotes.map(q => `<div class="qcard"><q>${q.q}</q><cite>${q.src}</cite></div>`).join("")}
        </div></div></div>
        <div class="fold" data-fold="take"><div class="fold-in"><div class="panel take">
          ${s.takeaways.length > 1 ? `<ol class="takes">${s.takeaways.map(t => `<li>${t}</li>`).join("")}</ol>` : `<p>${s.takeaway}</p>`}
        </div></div></div>
        <div class="fold" data-fold="try"><div class="fold-in"><div class="panel">
          <ul class="try" id="try">${s.tryit.map((t, i) => `<li class="${tries.includes(i) ? "on" : ""}" data-i="${i}" data-hover><span class="box"></span><span>${t}</span></li>`).join("")}</ul>
        </div></div></div>
      </div>` : ""}
      <nav class="ls-nav">
        ${prev ? `<a href="#/lesson/${prev}" class="pv" data-hover><div class="lab">←</div><div class="t">${LESSONS[prev].title}</div></a>` : `<span></span>`}
        ${rnext ? `<a href="#/lesson/${rnext}" class="nx" data-hover><div class="lab">Next on your route →</div><div class="t">${LESSONS[rnext].title}</div></a>` : next && next !== id ? `<a href="#/lesson/${next}" class="nx" data-hover><div class="lab">Next →</div><div class="t">${LESSONS[next].title}</div></a>` : `<a href="#/" class="nx" data-hover><div class="lab">You made it →</div><div class="t">Back to the course</div></a>`}
      </nav>
    </div></section>`;
  }

  // ---------- compare: both models side by side ----------
  function openCompare(id) {
    const s = LESSONS[id];
    const pick = m => s.vis.find(c => c.by === m);
    const sides = [pick(DEF_BY), pick(DEF_BY === "model-2" ? "model-1" : "model-2")];
    const src = c => MB + (c.formats["16:9"] || c.formats["9:16"]);
    const box = document.createElement("div"); box.className = "cmp"; box.setAttribute("role", "dialog"); box.setAttribute("aria-label", "Compare both models' cuts");
    box.innerHTML = `<div class="cmp-in">
      <div class="cmp-top"><div><span class="eyebrow">Compare</span><h3>${s.title}</h3></div>
        <div class="cmp-ctl"><label class="cmp-sw"><input type="checkbox" id="cmpFollow" checked><span></span>Audio follows hover</label>
        <button class="cmp-b" id="cmpPlay" data-hover>Pause both</button><button class="cmp-b" id="cmpRestart" data-hover>Restart</button><button class="cmp-x" id="cmpX" aria-label="Close" data-hover>✕</button></div></div>
      <div class="cmp-grid">${sides.map((c, i) => `<figure class="cmp-side" data-side="${i}">
        <div class="cmp-media ${c.formats["16:9"] ? "h" : "v"}"><video src="${src(c)}" poster="${MB + c.poster}" muted playsinline preload="auto" loop></video><span class="cmp-sound">🔊</span></div>
        <figcaption><b>${MODEL[c.by]}${c.by === DEF_BY ? " · this theme" : ""}</b><span>${c.label} · ${c.dur}</span><span class="cp-tags">${cutTags(c)}</span></figcaption></figure>`).join("")}</div>
      <p class="cmp-note">Both play muted. With “audio follows hover” on, the side under your pointer (or the one you tap) plays its sound.</p></div>`;
    document.body.append(box); document.body.classList.add("cmp-open");
    requestAnimationFrame(() => box.classList.add("show"));
    const vids = $$("video", box), figs = $$(".cmp-side", box);
    vids.forEach(v => v.play().catch(() => {}));
    let follow = true, playing = true;
    const solo = i => { vids.forEach((v, j) => v.muted = !(follow && j === i)); figs.forEach((f, j) => f.classList.toggle("audible", follow && j === i)); };
    figs.forEach((f, i) => { f.addEventListener("pointerenter", () => follow && solo(i)); f.addEventListener("click", () => follow && solo(i)); });
    $(".cmp-grid", box).addEventListener("pointerleave", e => { if (e.pointerType === "mouse") solo(-1); });
    $("#cmpFollow", box).addEventListener("change", e => { follow = e.target.checked; solo(-1); });
    $("#cmpPlay", box).addEventListener("click", e => { playing = !playing; vids.forEach(v => playing ? v.play().catch(() => {}) : v.pause()); e.target.textContent = playing ? "Pause both" : "Play both"; });
    $("#cmpRestart", box).addEventListener("click", () => vids.forEach(v => { v.currentTime = 0; v.play().catch(() => {}); }));
    const close = () => { removeEventListener("keydown", key); box.classList.remove("show"); document.body.classList.remove("cmp-open"); vids.forEach(v => { v.pause(); v.removeAttribute("src"); v.load(); }); setTimeout(() => box.remove(), 400); };
    const key = e => { if (e.key === "Escape") close(); };
    addEventListener("keydown", key);
    $("#cmpX", box).addEventListener("click", close);
    box.addEventListener("click", e => { if (e.target === box) close(); });
    onCleanup(() => box.isConnected && close());
  }

  function lessonMount(id) {
    const s = LESSONS[id];
    countdowns(view);
    if (s.state !== "open") return;
    const v = $("#lv"); const screen = $("#screen"); const seg = $("#seg");
    let cut = s.vis[0], fmt = cut.formats["16:9"] ? "h" : "v";
    const place = el => { if (!el) return; const b = $("button.on", el), p = $(".pill", el); if (b) { p.style.left = b.offsetLeft + "px"; p.style.top = b.offsetTop + "px"; p.style.height = b.offsetHeight + "px"; p.style.width = b.offsetWidth + "px"; } };

    // folds: one toggle per panel; several can be open
    const fold = (name, on) => {
      const f = $(`[data-fold="${name}"]`), t = $(`.tab[data-panel="${name}"]`); if (!f) return;
      on = on ?? !f.classList.contains("open");
      f.classList.toggle("open", on); t && t.setAttribute("aria-expanded", on);
      if (on && name === "note" && s.meter) setTimeout(() => { const m = $("#miniFill"); if (m) m.style.width = "95.55%"; }, 300);
    };
    $$(".tab").forEach(t => t.addEventListener("click", () => { touched.add(t.dataset.panel); fold(t.dataset.panel); }));
    const touched = new Set();
    const cutBtn = $("#cutBtn");
    if (cutBtn) cutBtn.addEventListener("click", () => { const f = $("#cutsFold"), on = !f.classList.contains("open"); f.classList.toggle("open", on); cutBtn.setAttribute("aria-expanded", on); });

    // chapters: one slim scrubber row under the video
    const dur = () => (isFinite(v.duration) && v.duration > 0 && fmt === "h") ? v.duration : secs(cut.formatDur ? cut.formatDur["16:9"] || cut.dur : cut.dur);
    const chapters = () => {
      const box = $("#chapters"); const ch = fmt === "h" ? (cut.chapters || []) : [];
      box.classList.toggle("on", ch.length > 0);
      if (!ch.length) { box.innerHTML = ""; return; }
      const D = dur();
      box.innerHTML = `<div class="sc-row">${ch.map((c, i) => { const end = i + 1 < ch.length ? ch[i + 1].t : D; return `<button class="sc" style="flex:${Math.max(1, end - c.t)}" data-t="${c.t}" data-i="${i}" aria-label="${esc(c.label)} at ${Math.floor(c.t / 60)}:${pad(c.t % 60)}"><i></i><span class="sc-tip">${c.label}</span></button>`; }).join("")}</div><div class="sc-now" id="scNow"></div>`;
      $$(".sc", box).forEach(b => b.addEventListener("click", () => { v.currentTime = +b.dataset.t; v.play().catch(() => {}); }));
      markChapter();
    };
    const markChapter = () => {
      const ch = fmt === "h" ? (cut.chapters || []) : []; if (!ch.length) return;
      let k = 0; ch.forEach((c, i) => { if (v.currentTime >= c.t) k = i; });
      const D = dur();
      $$("#chapters .sc").forEach((b, i) => {
        const st = ch[i].t, en = i + 1 < ch.length ? ch[i + 1].t : D;
        b.classList.toggle("on", i === k); b.classList.toggle("past", i < k);
        b.style.setProperty("--p", Math.max(0, Math.min(1, (v.currentTime - st) / Math.max(1, en - st))));
      });
      const now = $("#scNow"); if (now) now.textContent = `${k + 1}/${ch.length} · ${ch[k].label}`;
    };
    // the right moment: at 80% (or the end) the takeaway and the try-it list open
    let surfaced = false;
    const surface = () => {
      if (surfaced) return; surfaced = true;
      ["take", "try"].forEach(n => touched.has(n) || fold(n, true));
      const c = $("#complete"); if (c && !c.classList.contains("done")) c.classList.add("nudge");
    };
    v.addEventListener("timeupdate", () => { markChapter(); if (v.duration && v.currentTime / v.duration >= .8) surface(); });
    v.addEventListener("ended", surface);
    v.addEventListener("loadedmetadata", chapters);
    if (store.done.has(id)) ["take"].forEach(n => fold(n, true));

    const load = keepTime => {
      const t = v.currentTime, playing = !v.paused;
      screen.className = `screen ${fmt}`;
      v.poster = MB + cut.poster;
      v.src = fmtPath(cut, fmt);
      v.addEventListener("loadedmetadata", () => { if (keepTime) v.currentTime = Math.min(t, v.duration - .1); if (playing || !keepTime) v.play().catch(() => {}); }, { once: true });
    };
    const syncFmt = () => {
      const [h, vv] = $$("button", seg), wide = !!cut.formats["16:9"], tall = !!cut.formats["9:16"];
      h.disabled = !wide; vv.disabled = !tall;
      h.title = wide ? "Desktop" : "No 16:9 version of this cut"; vv.title = tall ? "Phone" : "No 9:16 version of this cut";
      if (fmt === "h" && !wide) fmt = "v";
      if (fmt === "v" && !tall) fmt = "h";
      $$("button", seg).forEach(x => x.classList.toggle("on", x.dataset.fmt === fmt)); place(seg);
      $("#cutDur").textContent = cut.formatDur ? cut.formatDur[fmt === "h" ? "16:9" : "9:16"] : cut.dur;
    };
    syncFmt(); chapters(); requestAnimationFrame(() => place(seg));
    $$("button", seg).forEach(b => b.addEventListener("click", () => {
      if (b.disabled || b.classList.contains("on")) return;
      fmt = b.dataset.fmt; syncFmt(); chapters(); load(true);
    }));
    $$("#cuts .cp").forEach(b => b.addEventListener("click", () => {
      if (b.classList.contains("on")) return;
      $$("#cuts .cp").forEach(x => x.classList.toggle("on", x === b));
      cut = s.vis.find(c => c.id === b.dataset.cut); $("#cutLbl").textContent = cutName(s, cut);
      syncFmt(); chapters(); load(false);
    }));
    const cb = $("#cmpBtn"); if (cb) cb.addEventListener("click", () => { v.pause(); openCompare(id); });
    v.play().catch(() => {});
    onCleanup(() => { v.pause(); v.removeAttribute("src"); v.load(); });

    $$("#try li").forEach(li => li.addEventListener("click", () => {
      li.classList.toggle("on"); const t = store.tries; t[id] = $$("#try li.on").map(x => +x.dataset.i); store.tries = t;
      $("#tryN").textContent = `${t[id].length}/${s.tryit.length}`;
      if (li.classList.contains("on")) { const r = li.querySelector(".box").getBoundingClientRect(); burst(r.left + 11, r.top + 11, 24); }
    }));
    $("#complete").addEventListener("click", e => {
      const d = store.done; const btn = e.currentTarget; const before = rankFor(d.size);
      btn.classList.remove("nudge");
      if (d.has(id)) { d.delete(id); store.done = d; btn.classList.remove("done"); btn.textContent = "Mark done"; updateXP(); return; }
      d.add(id); store.done = d; btn.classList.add("done"); btn.textContent = "✓ Done";
      const r = btn.getBoundingClientRect(); burst(r.left + r.width / 2, r.top + r.height / 2); window.GL && GL.pulse(); updateXP();
      const after = rankFor(d.size); const lvl = LEVEL_OF[id]; const lvDone = lvl.lessons.every(x => d.has(x));
      if (after !== before) toast("★", `Rank up: ${after}`, `${d.size} of ${TOTAL} lessons done`);
      else if (lvDone) toast(pad(lvl.n), `Level ${lvl.n} cleared`, lvl.title);
      else toast("+1", "Lesson complete", `${d.size} of ${TOTAL} · rank ${after}`);
    });
  }

  // =====================================================================
  // ROUTER
  // =====================================================================
  function parse() {
    const h = location.hash.replace(/^#\/?/, "");
    const [k, a] = h.split("/");
    if (k === "level" && LEVELS[+a]) return { name: "level", level: LEVELS[+a] };
    if (k === "lesson" && !LESSONS[a] && ALIAS[a]) { history.replaceState(null, "", `#/lesson/${ALIAS[a]}`); return parse(); }
    if (k === "lesson" && LESSONS[a] && LESSONS[a].state === "hidden") return { name: "level", level: LEVELS[LESSONS[a].level] };
    if (k === "lesson" && LESSONS[a]) return { name: "lesson", id: a };
    if (k === "glossary") return { name: "glossary", focus: GL_BY[a] ? a : null };
    if (k === "about") return { name: "about" };
    return { name: "home" };
  }
  function render() {
    cleanups.forEach(f => f()); cleanups = []; scrollers = [];
    const r = parse();
    document.body.classList.toggle("inner", r.name !== "home");
    $$(".nav a").forEach(a => a.classList.toggle("on", a.dataset.nav === (r.name === "lesson" && r.id === "demo" ? "demo" : r.name)));
    gtip.classList.remove("show");
    if (r.name === "home") { view.innerHTML = homeHTML(); theme(268, 1); document.title = "Zero to Hero in Kiro · zuabi.dev"; }
    if (r.name === "level") { view.innerHTML = levelHTML(r.level); theme(r.level.hue, .7); document.title = `${r.level.title} · Zero to Hero in Kiro`; }
    if (r.name === "lesson") { const l = LEVEL_OF[r.id]; view.innerHTML = lessonHTML(r.id); theme(l.hue, .5); document.title = `${LESSONS[r.id].title} · Zero to Hero in Kiro`; }
    if (r.name === "about") { view.innerHTML = aboutHTML(); theme(268, .6); document.title = "About this course · Zero to Hero in Kiro"; }
    if (r.name === "glossary") { view.innerHTML = glossaryHTML(r.focus); theme(200, .6); document.title = "Glossary · Zero to Hero in Kiro"; }
    hideTip(true); glossify(view);
    scrollTo(0, 0);
    observe(view); magnetic(view); tilt(view); hoverPreviews(view);
    if (r.name === "home") homeMount();
    if (r.name === "about") { $$("[data-cmp]", view).forEach(b => b.addEventListener("click", () => openCompare(b.dataset.cmp))); setTimeout(() => $$("[data-reveal-split]", view).forEach(el => el.classList.add("in")), 60); }
    if (r.name === "level") { levelMount(); setTimeout(() => $$("[data-reveal-split]", view).forEach(el => el.classList.add("in")), 60); }
    switchLink();
    if (r.name === "glossary") {
      setTimeout(() => $$("[data-reveal-split]", view).forEach(el => el.classList.add("in")), 60);
      if (r.focus) setTimeout(() => { const el = $(`#g-${r.focus}`); if (el) { el.classList.add("in"); scrollTo({ top: el.getBoundingClientRect().top + scrollY - 140, behavior: reduce ? "auto" : "smooth" }); } }, 350);
    }
    // links that should land on the home page's picker
    $$("[data-goto]", view).forEach(a => a.addEventListener("click", e => { e.preventDefault(); const go = () => { const t = $("#" + a.dataset.goto); t && t.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" }); }; if (parse().name === "home") go(); else { location.hash = "#/"; setTimeout(go, 900); } }));
    if (r.name === "lesson") { lessonMount(r.id); setTimeout(() => $$("[data-reveal-split]", view).forEach(el => el.classList.add("in")), 60); }
  }
  // "Switch view" carries the current hash (and any ?mode / ?review) to view B
  function switchLink() { const h = /^#\/(lesson|level)\//.test(location.hash) ? location.hash : ""; $$(".js-switch").forEach(a => a.href = `../b/${location.search}${h}`); }

  // =====================================================================
  // ABOUT: how the course was made. The model comparison lives here, out of the learner's path.
  // =====================================================================
  function aboutHTML() {
    const cmp = COMPARABLE();
    return `
    <section class="ls about"><div class="wrap">
      <header class="ls-head">
        <a class="ls-up" href="#/" data-hover>← Course</a>
        <h1 data-split>About this course</h1>
      </header>
      <div class="about-body">
        <p>${META.pitch}</p>
        <p>Every lesson is cut from the real screen recordings of that week. Where a lesson has two cuts, pick <b>Quick</b> for the idea in under a minute or <b>Full walkthrough</b> to watch it happen.</p>
        <p>Narrated cuts use an AI copy of my voice, and each one says so on screen. The rest is my real voice from the recordings.</p>
        <h3>Two themes, one course</h3>
        <p>The course comes in two themes on the same lessons, videos and progress. This one is <b>Ink</b>, designed by Claude Opus 5.5 with Fable 5.2. The other is <b>Neon</b>, designed by Gemini 4 Neon. Turn the corner at the bottom right of any page to switch, and you land on the same lesson.</p>
        <p><a class="btn btn-ghost js-switch" href="../b/" data-theme-switch data-hover>Switch to Neon <span class="arr">→</span></a></p>
        ${cmp.length ? `<h3>Compare the cuts side by side</h3>
        <p>Some lessons were also cut twice, once by each model. Open one to watch both versions play together.</p>
        <div class="about-cmp">${cmp.map(id => `<button class="cmp-btn" data-cmp="${id}" data-hover><span class="cmp-ic"><i></i><i></i></span>${LESSONS[id].title}</button>`).join("")}</div>` : ""}
      </div>
    </div></section>`;
  }
  let first = true;
  function navigate() {
    if (first || reduce) { first = false; render(); return; }
    if (document.startViewTransition) { const t = document.startViewTransition(() => render()); t.ready.catch(() => {}); t.finished.catch(() => {}); t.updateCallbackDone.catch(() => {}); return; }
    view.classList.add("fallback-out");
    setTimeout(() => { view.classList.remove("fallback-out"); render(); view.classList.add("fallback-in"); setTimeout(() => view.classList.remove("fallback-in"), 800); }, 380);
  }
  addEventListener("hashchange", navigate);

  // ---------- header ----------
  let lastY = 0;
  addEventListener("scroll", () => {
    const y = scrollY; const hdr = $("#hdr");
    hdr.classList.toggle("scrolled", y > 40); document.body.classList.toggle("scrolled", y > 120); hdr.classList.toggle("hide", y > 300 && y > lastY && !$("#pal").classList.contains("open")); lastY = y;
  }, { passive: true });

  // ---------- cursor ----------
  if (fine && !reduce) {
    document.documentElement.classList.add("has-cursor");
    const dot = $(".cursor"), ring = $(".cursor-ring"), lab = $("span", ring);
    let x = innerWidth / 2, y = innerHeight / 2, rx = x, ry = y;
    addEventListener("pointermove", e => { x = e.clientX; y = e.clientY; dot.style.transform = `translate(${x}px, ${y}px)`; });
    const loop = () => { rx += (x - rx) * .16; ry += (y - ry) * .16; ring.style.transform = `translate(${rx}px, ${ry}px)`; requestAnimationFrame(loop); }; loop();
    addEventListener("pointerover", e => {
      const l = e.target.closest("[data-label]"); const h = e.target.closest("a, button, [data-hover], li");
      ring.classList.toggle("label", !!l); lab.textContent = l ? l.dataset.label : "";
      ring.classList.toggle("hover", !l && !!h);
    });
    addEventListener("pointerdown", () => ring.classList.add("down")); addEventListener("pointerup", () => ring.classList.remove("down"));
  }

  // ---------- command palette ----------
  const pal = $("#pal"), pin = $("#palIn"), plist = $("#palList"); let sel = 0, hits = [];
  const openPal = () => { pal.classList.add("open"); pin.value = ""; filter(); setTimeout(() => pin.focus(), 50); };
  const closePal = () => pal.classList.remove("open");
  function filter() {
    const q = pin.value.trim().toLowerCase();
    const g = q ? GL_TERMS.filter(t => [t.term, ...(t.match || [])].some(w => w.toLowerCase().includes(q)) || t.def.toLowerCase().includes(q))
      .sort((a, b) => (b.term.toLowerCase().startsWith(q)) - (a.term.toLowerCase().startsWith(q))).map(t => "g:" + t.key) : [];
    hits = [...g, ...ORDER.filter(id => { const s = LESSONS[id]; return !q || [s.title, s.hook, s.takeaway, ...s.body, LEVEL_OF[id].title].join(" ").toLowerCase().includes(q); })];
    sel = 0; drawPal();
  }
  function drawPal() {
    plist.innerHTML = hits.length ? hits.map((id, i) => {
      if (id.startsWith("g:")) { const g = GL_BY[id.slice(2)]; return `<li class="${i === sel ? "sel" : ""}"><a href="#/glossary/${g.key}"><span class="pal-g">Aa</span><div><div class="t">${g.term}</div><div class="s">Glossary</div></div></a></li>`; }
      const s = LESSONS[id], l = LEVEL_OF[id];
      return `<li class="${i === sel ? "sel" : ""}"><a href="#/lesson/${id}"><img src="${poster(id)}" alt=""><div><div class="t">${s.title}</div><div class="s">Level ${l.n} · ${s.dur}</div></div></a></li>`; }).join("")
      : `<div class="empty">Nothing yet. Try “agent”, “MCP” or “credits”.</div>`;
    const el = plist.children[sel]; el && el.scrollIntoView && el.scrollIntoView({ block: "nearest" });
  }
  pin.addEventListener("input", filter);
  pin.addEventListener("keydown", e => {
    if (e.key === "ArrowDown") { sel = Math.min(hits.length - 1, sel + 1); drawPal(); e.preventDefault(); }
    if (e.key === "ArrowUp") { sel = Math.max(0, sel - 1); drawPal(); e.preventDefault(); }
    if (e.key === "Enter" && hits[sel]) { closePal(); location.hash = hits[sel].startsWith("g:") ? `#/glossary/${hits[sel].slice(2)}` : `#/lesson/${hits[sel]}`; }
  });
  plist.addEventListener("click", () => closePal());
  pal.addEventListener("click", e => { if (e.target === pal) closePal(); });
  $("#kbtn").addEventListener("click", openPal);
  addEventListener("keydown", e => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); pal.classList.contains("open") ? closePal() : openPal(); }
    else if (e.key === "Escape") closePal();
    else if (e.key === "/" && !/input|textarea/i.test(document.activeElement.tagName)) { e.preventDefault(); openPal(); }
    else if (!pal.classList.contains("open") && parse().name === "lesson" && !/input|textarea/i.test(document.activeElement.tagName)) {
      const id = parse().id, i = ORDER.indexOf(id);
      if (e.key === "ArrowRight" && e.shiftKey && ORDER[i + 1]) location.hash = `#/lesson/${ORDER[i + 1]}`;
      if (e.key === "ArrowLeft" && e.shiftKey && ORDER[i - 1]) location.hash = `#/lesson/${ORDER[i - 1]}`;
    }
  });

  // ---------- boot ----------
  function boot() {
    updateXP(); render();
    const loader = $("#loader"); const quick = sessionStorage.getItem("zh.booted") || reduce;
    const lines = [
      "<b>›</b> kiro crew · booting conductor",
      `<b>›</b> loading the path${FULL ? " · full mode" : ""}`,
      "<b>›</b> grounding agents in the sdk <i>✓</i>",
      "<b>›</b> ready. let's go from zero.",
    ];
    const box = $("#loaderLines"); box.innerHTML = lines.map(l => `<div>${l}</div>`).join("");
    const dur = quick ? 500 : 2100; const t0 = performance.now();
    const step = now => {
      const p = Math.min(1, (now - t0) / dur);
      $("#loaderBar").style.transform = `scaleX(${p})`; 
      $$("div", box).forEach((d, i) => d.classList.toggle("on", p > i / lines.length));
      if (p < 1) requestAnimationFrame(step);
      else setTimeout(() => {
        loader.classList.add("out"); document.body.classList.remove("loading"); sessionStorage.setItem("zh.booted", 1); window.GL && GL.pulse();
        setTimeout(() => { loader.remove(); $$("#hero [data-reveal-split]").forEach(el => { el.classList.remove("in"); void el.offsetWidth; el.classList.add("in"); }); }, 300);
      }, 250);
    };
    requestAnimationFrame(step);
  }
  boot();
}
