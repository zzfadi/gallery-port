// The vertical feed: one card per screen, native scrolling with snap points, and one swipe, wheel turn,
// arrow key or mouse drag always moves exactly one card.
import { h, tween, clamp, ease } from '../util.js';
import { makeCard } from './cards.js';
import { VideoPool } from './video.js';

/** The card to come back to. An old question from another lesson has its place right after one of this lesson's own cards. */
export const placeOf = card => card.place || card.of || card.id;

export class Feed {
  constructor(app, host) {
    this.app = app;
    this.pool = new VideoPool();
    this.views = [];
    this.index = -1;
    this.topic = null;
    this.asleep = true;
    this.spot = 0;       // where the feed is, counted in cards: it stays true when the screen changes its size
    this.held = false;   // by a finger or the mouse
    this.rolling = false; // still coming to rest
    this.list = h('div.feed', { 'data-scroll': 'feed', tabindex: -1 });
    this.segs = h('div.segs', { 'aria-hidden': 'true' });
    this.pos = h('p.sr', { 'aria-live': 'polite' });
    host.append(this.list, this.segs, this.pos);
    app.store.adopt(app.content.ideas.values());
    app.store.on('change', what => { if (what === 'quiz' || what === 'labs') this.views.forEach(v => v.paint?.()); }); // the end card lists what is open

    this.list.addEventListener('scroll', () => this.onScroll(), { passive: true });
    this.wheel = new WheelPager(d => this.go(d));
    this.drag();
  }

  get current() { return this.views[this.index]; }
  get height() { return this.list.clientHeight || 1; }
  get busy() { return this.moving || this.held || this.rolling; }

  /** Show a topic. `cardId` picks the card to start on. */
  open(topicId, cardId, { quiet = false } = {}) {
    const { app, current: old } = this;
    const cards = app.content.feed(topicId, app.store, cardId);
    old?.leave();
    this.pool.assign([]);
    this.views.forEach(v => v.clip?.dispose());
    this.topic = app.content.topic(topicId);
    const stays = old?.card.next && old.card.topic === this.topic ? old : null; // its cover is on screen already
    this.views = cards.map((card, i) => (stays && !i ? Object.assign(stays, { card }) : makeCard(card, app)));
    const land = app.view.orient === 'land';
    this.views.forEach(v => v.setLand(land));
    if (stays) {
      for (const el of [...this.list.children]) if (el !== stays.el) el.remove();
      this.list.append(...this.views.slice(1).map(v => v.el));
    } else this.list.replaceChildren(...this.views.map(v => v.el));
    this.paintSegs();
    const at = Math.max(0, this.views.findIndex(v => v.card.id === cardId || v.card.of === cardId));
    this.index = -1;
    this.stop?.();
    this.moving = false;
    this.put(at);
    this.settle(at, quiet);
  }

  /** Rebuild around the same card, for example after a setting changed or a clip was added. */
  refresh() {
    if (this.topic) this.open(this.topic.id, this.current && placeOf(this.current.card));
  }

  /** Below the end card waits the cover of the next lesson. Whoever stops there is in that lesson. */
  follow() {
    const { card } = this.current || {};
    if (!card?.next) return false;
    this.open(card.topic.id, card.id, { quiet: true });
    return true;
  }

  /** Done before, in this visit or an earlier one. An old question has to be answered again to count. */
  was(view) { return view.done || (!view.card.of && !!this.app.store.state.seen[view.card.id]); }
  paintSegs() {
    const bars = this.views.map(v => {
      v.seg = h('i');
      if (this.was(v)) v.seg.style.transform = 'scaleX(1)';
      return h('span', { 'data-kind': v.card.type }, v.seg);
    });
    this.segs.replaceChildren(...bars.filter((_, i) => !this.views[i].card.next));
  }
  segment(p) {
    const v = this.current;
    if (v && !v.done) v.seg.style.transform = `scaleX(${p})`;
  }

  complete(view) {
    if (!view || view.done) return;
    view.done = true;
    view.seg.style.transform = 'scaleX(1)';
    if (!view.card.of) this.app.store.see(view.card.id);
  }

  /** A question answered wrong comes back once, just before the end. */
  askAgain(card) {
    const again = { ...card, id: `${card.id}-again`, of: card.of || card.id, retry: true };
    if (this.views.some(v => v.card.id === again.id)) return;
    const view = makeCard(again, this.app);
    view.setLand(this.app.view.orient === 'land');
    const i = this.views.findIndex(v => v.card.type === 'end');
    this.views.splice(i, 0, view);
    this.list.insertBefore(view.el, this.views[i + 1].el);
    const { index } = this;
    this.paintSegs();
    this.index = index;
    this.mark();
  }

  put(spot) {
    this.spot = spot;
    this.list.scrollTop = spot * this.height;
  }

  onScroll() {
    if (this.asleep || this.resizing) return;
    if (!this.moving) this.spot = this.list.scrollTop / this.height;
    const i = clamp(Math.round(this.spot), 0, this.views.length - 1);
    if (i !== this.index) this.settle(i);
    else this.still();
  }

  /** Tell the app once nothing moves any more. The phone must not turn under a finger: that changes the size of every card. */
  still() {
    this.rolling = true;
    clearTimeout(this.calm);
    this.calm = setTimeout(() => {
      if (this.moving || this.held) { this.still(); return; }
      this.rolling = false;
      if (!this.asleep && this.current && !this.follow()) this.app.rest(this.current);
    }, 160);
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
    this.remember(v.card);
    app.onCard(v);
    if (this.moving) app.rest(v); else this.still();
    if (!v.card.next) this.pos.textContent = `Card ${i + 1} of ${this.segs.children.length}: ${v.card.title || v.card.q || v.card.topic.title}`;
  }

  /** Each course keeps its own place. */
  remember(card) {
    if (card.next || this.topic.round) return;
    const { state } = this.app.store;
    state.at = state.places[this.topic.course.id] = { topic: this.topic.id, card: placeOf(card) };
    this.app.store.touch('at');
  }

  mark() {
    this.views.forEach((v, n) => {
      v.el.classList.toggle('current', n === this.index);
      v.el.inert = n !== this.index;
      v.seg.parentNode.classList.toggle('now', n === this.index);
      if (!v.done && n !== this.index) v.seg.style.transform = this.was(v) ? 'scaleX(1)' : 'scaleX(0)';
    });
  }

  go(delta) {
    if (delta > 0) this.follow();
    const from = this.moving ? this.target : this.index;
    this.to(from + delta);
  }
  to(i, { instant = false } = {}) {
    const to = clamp(i, 0, this.views.length - 1);
    if (to === this.index && !this.moving) { this.bounce(i - this.index); return; }
    this.stop?.();
    this.target = to;
    if (instant || this.app.env.reduced) { this.moving = false; this.put(to); this.onScroll(); return; }
    const from = this.list.scrollTop / this.height;
    this.moving = true;
    this.list.classList.add('free');
    this.stop = tween(430, t => { this.put(from + (to - from) * t); this.onScroll(); }, () => {
      this.moving = false;
      this.list.classList.remove('free');
      this.put(to);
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
      this.still();
    }
  }
  hold(on) { this.current?.clip?.hold(on); }

  /** `one`: the phone lies down for the current card alone. The clips around it stay loaded the way they will be seen. */
  setLand(on, one) {
    this.views.forEach(v => v.setLand(on && (!one || v === this.current)));
    this.resized();
  }
  /** The screen changed size: stay on the same card, or on the way to the next one. */
  resized() {
    if (this.index < 0) return;
    this.resizing = true;
    const stay = () => this.put(this.moving ? this.spot : this.index);
    stay();
    this.views.forEach(v => v.clip?.fit());
    requestAnimationFrame(() => {
      stay();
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

  /** A mouse can pull the feed like a finger does. Touch screens scroll natively, so there we only note the finger. */
  drag() {
    const { list, app } = this;
    let start = null;
    for (const type of ['touchstart', 'touchend', 'touchcancel']) list.addEventListener(type, e => { this.held = e.touches.length > 0; this.still(); }, { passive: true });
    list.addEventListener('pointerdown', e => {
      if (e.pointerType !== 'mouse' || e.button !== 0 || e.target.closest('input,textarea,iframe,.scrub,a')) return;
      const box = e.target.closest('[data-scroll]');
      if (box !== list && box.scrollHeight > box.clientHeight + 1) return; // a list that can move keeps the mouse for itself
      const [, y] = app.view.toLocal(e.clientX, e.clientY);
      start = { y, spot: list.scrollTop / this.height, t: performance.now(), moved: false };
      this.held = true;
      const move = ev => {
        const [, ny] = app.view.toLocal(ev.clientX, ev.clientY);
        const d = start.y - ny;
        if (!start.moved && Math.abs(d) < 7) return;
        if (!start.moved) { start.moved = true; this.stop?.(); this.moving = false; list.classList.add('free', 'dragging'); }
        this.put(start.spot + d / this.height);
      };
      const up = ev => {
        removeEventListener('pointermove', move);
        removeEventListener('pointerup', up);
        removeEventListener('pointercancel', up);
        list.classList.remove('dragging');
        this.held = false;
        if (!start.moved) return;
        const [, ny] = app.view.toLocal(ev.clientX, ev.clientY);
        const d = start.y - ny;
        const fast = Math.abs(d) / Math.max(1, performance.now() - start.t) > .35;
        const from = Math.round(start.spot);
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
