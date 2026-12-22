// The vertical feed: one card per screen, native scrolling with snap points, and one swipe, wheel turn,
// arrow key or mouse drag always moves exactly one card.
import { h, tween, clamp, ease } from '../util.js';
import { makeCard } from './cards.js';
import { VideoPool } from './video.js';

export class Feed {
  constructor(app, host) {
    this.app = app;
    this.pool = new VideoPool();
    this.views = [];
    this.index = -1;
    this.topic = null;
    this.asleep = true;
    this.list = h('div.feed', { 'data-scroll': 'feed', tabindex: -1 });
    this.segs = h('div.segs', { 'aria-hidden': 'true' });
    this.pos = h('p.sr', { 'aria-live': 'polite' });
    host.append(this.list, this.segs, this.pos);

    this.list.addEventListener('scroll', () => this.onScroll(), { passive: true });
    this.wheel = new WheelPager(d => this.go(d));
    this.drag();
  }

  get current() { return this.views[this.index]; }
  get height() { return this.list.clientHeight || 1; }

  /** Show a topic. `cardId` picks the card to start on. */
  open(topicId, cardId, { quiet = false } = {}) {
    const { app } = this;
    const cards = app.content.feed(topicId, app.store);
    this.current?.leave();
    this.pool.assign([]);
    this.views.forEach(v => v.clip?.dispose());
    this.topic = app.content.topic(topicId);
    this.views = cards.map(card => makeCard(card, app));
    const land = app.view.orient === 'land';
    this.views.forEach(v => v.setLand(land));
    this.list.replaceChildren(...this.views.map(v => v.el));
    this.paintSegs();
    const at = Math.max(0, this.views.findIndex(v => v.card.id === cardId || v.card.of === cardId));
    this.index = -1;
    this.list.scrollTop = at * this.height;
    this.settle(at, quiet);
  }

  /** Rebuild around the same card, for example after a setting changed or a clip was added. */
  refresh() {
    if (this.topic) this.open(this.topic.id, this.current?.card.id);
  }

  paintSegs() {
    this.segs.replaceChildren(...this.views.map(v => {
      const i = h('i');
      const s = h('span', { 'data-kind': v.card.type }, i);
      if (this.app.store.state.seen[v.card.of || v.card.id] || v.done) i.style.transform = 'scaleX(1)';
      v.seg = i;
      return s;
    }));
  }
  segment(p) {
    const v = this.current;
    if (v && !v.done) v.seg.style.transform = `scaleX(${p})`;
  }

  complete(view) {
    if (!view || view.done) return;
    view.done = true;
    view.seg.style.transform = 'scaleX(1)';
    const id = view.card.id;
    if (view.card.of || view.card.retry) return;
    if (this.app.store.see(id)) this.app.light();
  }

  /** A question answered wrong comes back once, just before the end. */
  askAgain(card) {
    const again = { ...card, id: `${card.id}-again`, of: card.of || card.id, retry: true };
    if (this.views.some(v => v.card.id === again.id)) return;
    const view = makeCard(again, this.app);
    view.setLand(this.app.view.orient === 'land');
    const i = this.views.length - 1;
    this.views.splice(i, 0, view);
    this.list.insertBefore(view.el, this.views[i + 1].el);
    const { index } = this;
    this.paintSegs();
    this.index = index;
    this.mark();
  }

  onScroll() {
    if (this.asleep || this.resizing) return;
    const i = clamp(Math.round(this.list.scrollTop / this.height), 0, this.views.length - 1);
    if (i !== this.index) this.settle(i);
  }

  settle(i, quiet) {
    const { app } = this;
    const old = this.current;
    old?.leave();
    this.index = i;
    const v = this.current;
    if (!v) return;
    this.pool.assign([v.clip, this.views[i + 1]?.clip, this.views[i - 1]?.clip, this.views[i + 2]?.clip].filter(Boolean));
    this.mark();
    this.list.classList.remove('nudge');
    if (old && !quiet) app.sound.tick();
    if (!this.asleep) v.enter();
    if (i > 0 && !app.store.state.started) { app.store.state.started = Date.now(); app.emit('started'); }
    app.store.state.at = { topic: this.topic.id, card: v.card.of || v.card.id };
    app.store.touch('at');
    app.onCard(v);
    this.pos.textContent = `Card ${i + 1} of ${this.views.length}: ${v.card.title || v.card.q || v.card.topic.title}`;
  }

  mark() {
    this.views.forEach((v, n) => {
      v.el.classList.toggle('current', n === this.index);
      v.el.inert = n !== this.index;
      v.seg.parentNode.classList.toggle('now', n === this.index);
      if (!v.done && n !== this.index) v.seg.style.transform = this.app.store.state.seen[v.card.of || v.card.id] ? 'scaleX(1)' : 'scaleX(0)';
    });
  }

  go(delta) {
    const from = this.moving ? this.target : this.index;
    this.to(from + delta);
  }
  to(i, { instant = false } = {}) {
    const to = clamp(i, 0, this.views.length - 1);
    if (to === this.index && !this.moving) { this.bounce(i - this.index); return; }
    this.stop?.();
    this.target = to;
    const top = to * this.height;
    if (instant || this.app.env.reduced) { this.list.scrollTop = top; this.onScroll(); return; }
    const start = this.list.scrollTop;
    this.moving = true;
    this.list.classList.add('free');
    this.stop = tween(430, t => { this.list.scrollTop = start + (top - start) * t; }, () => {
      this.moving = false;
      this.list.classList.remove('free');
      this.list.scrollTop = top;
      this.onScroll();
    }, ease.inOut);
  }
  /** Nothing further in this direction: say so with a small push instead of silence. */
  bounce(d) {
    if (!d || this.app.env.reduced) return;
    this.list.animate([{ transform: 'none' }, { transform: `translateY(${-Math.sign(d) * 22}px)` }, { transform: 'none' }], { duration: 320, easing: 'ease-out' });
  }
  nudge() { if (this.index < this.views.length - 1) this.list.classList.add('nudge'); }

  sleep(on) {
    if (this.asleep === on) return;
    this.asleep = on;
    if (on) this.current?.leave();
    else {
      this.resized();
      this.current?.enter();
    }
  }
  hold(on) { this.current?.clip?.hold(on); }

  setLand(on) {
    this.views.forEach(v => v.setLand(on));
    this.resized();
  }
  /** The screen changed size: stay on the same card. */
  resized() {
    if (this.index < 0) return;
    this.resizing = true;
    this.list.scrollTop = this.index * this.height;
    this.views.forEach(v => v.clip?.fit());
    requestAnimationFrame(() => {
      this.list.scrollTop = this.index * this.height;
      this.resizing = false;
    });
  }

  key(e) {
    if (this.current?.key(e)) return true;
    const step = { ArrowDown: 1, PageDown: 1, j: 1, ArrowUp: -1, PageUp: -1, k: -1 }[e.key];
    if (step) { this.go(step); return true; }
    if (e.key === 'Home') { this.to(0); return true; }
    if (e.key === 'End') { this.to(this.views.length - 1); return true; }
    return false;
  }

  /** A mouse can pull the feed like a finger does. Touch screens scroll natively and never come here. */
  drag() {
    const { list, app } = this;
    let start = null;
    list.addEventListener('pointerdown', e => {
      if (e.pointerType !== 'mouse' || e.button !== 0 || e.target.closest('input,textarea,iframe,.scrub,a')) return;
      if (e.target.closest('[data-scroll]') !== list) return;
      const [, y] = app.view.toLocal(e.clientX, e.clientY);
      start = { y, top: list.scrollTop, t: performance.now(), moved: false };
      const move = ev => {
        const [, ny] = app.view.toLocal(ev.clientX, ev.clientY);
        const d = start.y - ny;
        if (!start.moved && Math.abs(d) < 7) return;
        if (!start.moved) { start.moved = true; this.stop?.(); this.moving = false; list.classList.add('free', 'dragging'); }
        list.scrollTop = start.top + d;
      };
      const up = ev => {
        removeEventListener('pointermove', move);
        removeEventListener('pointerup', up);
        removeEventListener('pointercancel', up);
        list.classList.remove('dragging');
        if (!start.moved) return;
        const [, ny] = app.view.toLocal(ev.clientX, ev.clientY);
        const d = start.y - ny;
        const fast = Math.abs(d) / Math.max(1, performance.now() - start.t) > .35;
        const from = Math.round(start.top / this.height);
        const to = clamp(from + (fast || Math.abs(d) > this.height * .22 ? Math.sign(d) : 0), 0, this.views.length - 1);
        this.moving = true;
        this.to(to);
        addEventListener('click', stopClick, { capture: true, once: true });
        setTimeout(() => removeEventListener('click', stopClick, { capture: true }), 60);
      };
      addEventListener('pointermove', move);
      addEventListener('pointerup', up);
      addEventListener('pointercancel', up);
    });
    list.addEventListener('dragstart', e => e.preventDefault());
  }
}

const stopClick = e => { e.stopPropagation(); e.preventDefault(); };

/** Wheels and trackpads send many small steps, trackpads keep sending after you let go. One push, one card. */
export class WheelPager {
  constructor(go) { this.go = go; this.sum = 0; this.last = 0; this.size = 0; this.quietUntil = 0; }
  feed(e) {
    const now = e.timeStamp; // when it was turned, not when a busy page got round to it
    const d = e.deltaMode === 1 ? e.deltaY * 32 : e.deltaMode === 2 ? e.deltaY * 400 : e.deltaY;
    const size = Math.abs(d);
    if (now - this.last > 170) { this.sum = 0; this.size = 0; }
    this.last = now;
    if (now < this.quietUntil) { // still the tail of the last push, unless it clearly speeds up again
      const again = now > this.quietUntil - 250 && size > this.size * 1.6 && size > 24;
      this.size = Math.max(size, this.size * .92);
      if (!again) { this.quietUntil = Math.max(this.quietUntil, now + 90); return; }
    }
    this.size = size;
    this.sum += d;
    if (Math.abs(this.sum) < 34) return;
    this.go(Math.sign(this.sum));
    this.sum = 0;
    this.quietUntil = now + 520;
  }
}
