// Clips. Three <video> elements serve the whole feed: the clip on screen, the next one and the last one.
// Reusing them keeps memory low and lets one tap unlock sound for every clip, also on iPhones.
import { h, clamp } from '../util.js';

const SLOW = 9000; // after this long without a picture the reading version takes over
const RAIL = 60; // the width of the column of buttons on the right

function makeVideo() {
  const v = document.createElement('video');
  v.playsInline = true;
  v.muted = true;
  v.loop = false;
  v.preload = 'auto';
  v.disablePictureInPicture = true;
  v.setAttribute('playsinline', '');
  v.setAttribute('webkit-playsinline', '');
  v.setAttribute('disableremoteplayback', '');
  v.tabIndex = -1;
  return v;
}

export class VideoPool {
  constructor(size = 3) {
    this.free = Array.from({ length: size }, makeVideo);
    this.all = this.free.slice();
    this.held = new Map(); // clip -> video
  }

  /** Give videos to these clips (most important first) and take them from every other clip. */
  assign(clips) {
    const wanted = clips.filter(c => c && c.needsVideo()).slice(0, this.all.length);
    for (const [clip, video] of [...this.held]) {
      if (wanted.includes(clip)) continue;
      clip.drop(video);
      this.held.delete(clip);
      this.free.push(video);
    }
    for (const clip of wanted) {
      if (this.held.has(clip)) continue;
      const video = this.free.pop();
      if (!video) break;
      this.held.set(clip, video);
      clip.take(video);
    }
  }

  /** Must run inside a tap: browsers only allow sound on elements a person has started. */
  unlock(on) {
    for (const v of this.all) {
      v.muted = !on;
      if (on && v.paused && v.src) v.play().then(() => { if (!v.dataset.live) v.pause(); }).catch(() => {});
    }
  }

  dispose() {
    this.assign([]);
    for (const v of this.all) { v.removeAttribute('src'); v.load(); }
  }
}

/** One clip on one card: a real video if it can play, otherwise its own words, set in type. */
export class Clip {
  /** `room` gives the top and bottom of the space between the feed's buttons and its text. */
  constructor({ card, content, env, room, onProgress, onEnd, onState }) {
    Object.assign(this, { card, content, env, room, onProgress, onEnd, onState });
    this.box = h('div.media');
    this.box.classList.toggle('has-wide', !!card.wide);
    const poster = content.poster(card);
    if (poster) {
      this.still = h('img.still', { src: poster, alt: '', loading: 'lazy', decoding: 'async' });
      this.still.addEventListener('error', () => { this.still.remove(); this.still = null; }, { once: true });
      this.box.append(this.still);
    }
    this.watch = new ResizeObserver(() => this.fit());
    this.watch.observe(this.box);
    this.video = null;
    this.reader = null;
    this.live = false;
    this.paused = false;
    this.ended = false;
    this.land = false;
    this.failed = !content.media(card.src);
    this.handlers = {
      timeupdate: () => this.live && this.report(),
      playing: () => { if (this.reader) return; clearTimeout(this.slow); this.box.classList.add('has-picture'); this.onState?.(); },
      waiting: () => this.onState?.(),
      pause: () => this.onState?.(),
      loadeddata: () => { clearTimeout(this.slow); if (this.reader && !this.late()) return; this.box.classList.add('has-picture'); this.fit(); },
      ended: () => this.finish(),
      error: () => this.fail(),
    };
  }

  needsVideo() { return !this.failed; }
  source() { return this.content.media(this.land && this.card.wide ? this.card.wide : this.card.src); }

  take(video) {
    this.video = video;
    for (const [name, fn] of Object.entries(this.handlers)) video.addEventListener(name, fn);
    this.load();
    this.still ? this.still.after(video) : this.box.prepend(video);
    this.fit();
  }
  drop(video) {
    clearTimeout(this.slow);
    for (const [name, fn] of Object.entries(this.handlers)) video.removeEventListener(name, fn);
    delete video.dataset.live;
    video.pause();
    video.remove();
    this.box.classList.remove('has-picture');
    this.video = null;
  }
  load(at = 0) {
    const src = this.source();
    const v = this.video;
    if (v.dataset.src === src) { if (!at && !this.live) v.currentTime = 0; return; }
    v.dataset.src = src;
    // Asking for CORS lets the room take its light from the picture. Only where the bucket allows it.
    const other = new URL(src, location.href).origin !== location.origin;
    if (other && this.env.mediaCors) v.crossOrigin = 'anonymous';
    else v.removeAttribute('crossorigin');
    v.src = src;
    if (at) v.addEventListener('loadedmetadata', () => { v.currentTime = Math.min(at, v.duration - .2); }, { once: true });
  }

  /** The same cut exists in portrait and in widescreen: turning the phone swaps them at the same second. */
  setLand(land) {
    if (this.land === land) return;
    this.land = land;
    if (!this.video || this.failed) return;
    if (!this.card.wide) { this.fit(); return; }
    const at = this.video.currentTime;
    this.box.classList.remove('has-picture');
    this.load(at);
    if (this.live && !this.paused) this.start();
  }

  /**
   * Where the picture goes. It fills the screen if that hides little of it, otherwise all of it shows.
   * A clip with a `frame` has its own title and captions: they go between the feed's buttons and its text.
   */
  fit() {
    const w = this.box.clientWidth;
    const tall = this.box.clientHeight;
    if (!w || !tall) return;
    const v = this.video;
    const wide = this.card.type === 'full' || (this.land && this.card.wide);
    const pic = v?.videoWidth ? v.videoWidth / v.videoHeight : wide ? 16 / 9 : 9 / 16;
    const screen = w / tall;
    let css;
    if (this.card.frame) {
      const [from, to] = pic < 1 ? this.card.frame.clear : [0, 1];
      const [top, bottom] = screen < 1 ? this.room() : pic < 1 ? [8, tall - 8] : [0, tall];
      const high = Math.min(w / pic, (bottom - top) / (to - from));
      const spare = bottom - top - high * (to - from);
      const side = w - high * pic; // what is left at the side goes to the column of buttons first
      const left = pic < 1 && screen > 1 ? (side - RAIL) * .75 : clamp(side - RAIL, 0, side / 2);
      css = `left:${left}px;top:${top - high * from + Math.min(24, spare * .35)}px;width:${high * pic}px;height:${high}px`;
    } else {
      const lost = 1 - Math.min(pic / screen, screen / pic);
      css = `object-fit:${lost < .13 ? 'cover' : 'contain'}`;
    }
    for (const el of [this.still, v]) if (el) el.style.cssText = css;
    this.box.classList.toggle('tall-in-wide', pic < 1 && screen > 1);
  }

  enter() {
    this.live = true;
    this.paused = false;
    this.ended = false;
    if (this.failed) { this.read(); return; }
    if (!this.video) return;
    if (this.video.currentTime > 0 && this.video.dataset.src) this.video.currentTime = 0;
    this.start();
    if (this.video.readyState < 2) this.slow = setTimeout(() => this.live && this.video?.readyState < 2 && this.words(), SLOW);
  }
  start() {
    const v = this.video;
    if (!v) return;
    v.dataset.live = '1';
    v.muted = !this.env.sound();
    const play = v.play();
    play?.catch(err => {
      if (err.name !== 'NotAllowedError' || !this.live) return;
      if (!v.muted) { v.muted = true; v.play().catch(() => { this.paused = true; this.onState?.(); }); return; }
      this.paused = true;
      this.onState?.();
    });
  }
  leave() {
    this.live = false;
    clearTimeout(this.slow);
    if (this.video) { delete this.video.dataset.live; this.video.pause(); }
    this.reader?.stop();
    if (this.reader && this.video && !this.video.error) this.unread(); // it was only slow, so it gets a new chance next time
  }

  toggle() {
    this.paused = !this.paused;
    if (this.reader) this.paused ? this.reader.pause() : this.reader.play();
    else if (this.video) this.paused ? this.video.pause() : this.start();
    this.onState?.();
    return this.paused;
  }
  hold(on) { // a sheet is open, or the page is hidden
    if (!this.live || this.paused) return;
    if (this.reader) on ? this.reader.pause() : this.reader.play();
    else if (this.video) on ? this.video.pause() : this.start();
  }

  get duration() { return this.reader ? this.reader.total : this.video?.duration || this.card.secs || 0; }
  get time() { return this.reader ? this.reader.at : this.video?.currentTime || 0; }
  seek(part) {
    const t = clamp(part) * this.duration;
    if (this.reader) this.reader.jump(t);
    else if (this.video && Number.isFinite(this.video.duration)) this.video.currentTime = t;
    this.report();
  }
  report() { this.onProgress?.(this.duration ? clamp(this.time / this.duration) : 0); }

  finish() {
    if (!this.live) return;
    const first = !this.ended;
    this.ended = true;
    this.onEnd?.(first);
    if (!this.live) return; // the feed moved on by itself
    if (this.reader) this.reader.restart();
    else if (this.video) { this.video.currentTime = 0; this.start(); }
  }

  fail() {
    if (this.failed) return;
    const v = this.video;
    if (v?.crossOrigin && !this.retried) { // the bucket said no to CORS: play without it
      this.retried = true;
      this.env.mediaCors = false;
      v.dataset.src = '';
      this.load();
      if (this.live) this.start();
      return;
    }
    this.words();
  }
  /** No picture, or not in time: the clip's own words take its place. */
  words() {
    clearTimeout(this.slow);
    this.failed = true;
    if (this.video) this.video.muted = true; // a slow clip may still come, but never under its own words
    this.env.onWords?.();
    if (this.live) this.read();
  }
  read() {
    if (!this.reader) {
      this.reader = new Reader(this.card, () => this.report(), () => this.finish());
      this.box.append(this.reader.el);
      this.box.classList.add('reading');
    }
    if (this.live && !this.paused) this.reader.restart();
    this.onState?.();
  }

  /**
   * The picture has come while the words were on. In their first third the clip takes over, from its start. After
   * that the words go on, and the clip is there when you come back to the card.
   */
  late() {
    const { reader, video } = this;
    video.pause();
    if (video.dataset.src !== this.source()) { this.load(); return false; } // the phone was turned meanwhile: the other cut
    if (this.live && reader.at > reader.total / 3) return false;
    const going = this.live && reader.timer;
    this.unread();
    if (video.currentTime) video.currentTime = 0;
    if (going) this.start();
    return true;
  }
  unread() {
    this.reader.stop();
    this.reader.el.remove();
    this.reader = null;
    this.failed = false;
    this.box.classList.remove('reading');
    this.env.onWords?.();
    this.onState?.();
  }

  dispose() { this.leave(); this.reader?.stop(); this.watch.disconnect(); }
}

/** The lesson's own words, one line at a time. Used when a video cannot load. */
export class Reader {
  constructor(card, onTick, onEnd) {
    this.onTick = onTick;
    this.onEnd = onEnd;
    this.lines = linesOf(card);
    this.total = 0;
    for (const line of this.lines) { line.at = this.total; this.total += line.secs; }
    this.at = 0;
    this.i = -1;
    this.el = h('div.reader', { 'aria-live': 'off' });
    this.timer = 0;
  }
  restart() { this.at = 0; this.i = -1; this.play(); }
  play() {
    clearInterval(this.timer);
    this.last = performance.now();
    this.timer = setInterval(() => this.tick(), 100);
    this.show();
  }
  pause() { clearInterval(this.timer); this.timer = 0; }
  stop() { this.pause(); }
  jump(t) { this.at = t; this.show(); }
  tick() {
    const now = performance.now();
    this.at += (now - this.last) / 1000;
    this.last = now;
    if (this.at >= this.total) { this.pause(); this.at = this.total; this.onTick(); this.onEnd(); return; }
    this.show();
    this.onTick();
  }
  show() {
    let i = this.lines.findIndex(l => this.at < l.at + l.secs);
    if (i < 0) i = this.lines.length - 1;
    if (i === this.i) return;
    this.i = i;
    const line = this.lines[i];
    const words = line.text.split(' ');
    this.el.replaceChildren(h('p', { class: line.kind }, words.map((w, n) =>
      h('span', { style: { animationDelay: `${n * 55}ms` } }, w + (n < words.length - 1 ? ' ' : '')))));
  }
}

function linesOf(card) {
  const out = [{ kind: 'r-big', text: card.hook || card.title }];
  for (const p of (card.more || []).slice(0, 3)) {
    for (const s of p.match(/[^.!?]+[.!?]+/g) || [p]) {
      const text = s.trim();
      if (text) out.push({ kind: text.length > 110 ? 'r-small' : 'r-mid', text });
    }
  }
  if (card.take) out.push({ kind: 'r-big', text: card.take });
  for (const line of out) line.secs = 1.3 + line.text.split(' ').length * .27;
  return out;
}
