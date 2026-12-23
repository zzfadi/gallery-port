// Everything the phone remembers about one learner. It stays in this browser: no account, no server.
import { emitter } from './util.js';

const KEY = 'zd-courses.v1';
const DAY = 864e5;
const REST = [2, 7, 30, 120]; // days until an idea comes back, after the first, second, third and any later right answer
const LOG = 500; // answers to remember
export const KEPT = 3; // right that many times in a row, each time after a rest: the idea has stuck

/** Midnight, that many days from now. What is due on a day is due from its first hour. */
export function inDays(days, from = Date.now()) {
  const d = new Date(from);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + days);
  return d.getTime();
}

const fresh = () => ({
  v: 1,
  started: 0,        // first swipe
  at: null,          // { topic, card } to come back to
  places: {},        // courseId -> the same, for each course
  seen: {},          // cardId -> time it was finished
  quiz: {},          // cardId -> { right, tries, last }, and run and due for the first version of this page, so going back to it loses nothing
  ideas: {},         // ideaId -> { right, streak, last, due }: the last answer, and how often in a row it was right
  answers: [],       // [cardId, right, time], oldest first: what a smarter schedule could learn from one day
  liked: {},
  saved: {},
  labs: {},          // labId -> { plays, best, note, last }
  begun: {},         // labId -> { done, of, sum }: a lab left in the middle, how many rounds are done, and what they add up to
  stickers: {},      // topicId -> time it was finished
  gold: {},          // topicId -> time all its ideas had stuck
  missions: {},      // cardId -> time
  apps: [],          // apps built in the lab: { id, name, icon, color, html, at, by }
  mine: [],          // clips added in the studio
  prefs: { fun: true, calm: false, auto: false, sound: false, finish: 'graphite', size: 'm', name: '' },
});

function read(key) {
  try { return JSON.parse(localStorage.getItem(key)); } catch { return null; }
}
function write(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch { return false; }
}

export function createStore() {
  const base = fresh();
  const saved = read(KEY);
  const state = saved && saved.v === 1 ? { ...base, ...saved, prefs: { ...base.prefs, ...saved.prefs } } : base;
  const bus = emitter();
  let timer = 0;

  const save = () => { clearTimeout(timer); timer = 0; write(KEY, state); };
  const touch = what => {
    if (!timer) timer = setTimeout(save, 250);
    bus.emit('change', what);
  };
  addEventListener('pagehide', save);

  return {
    state,
    on: bus.on,
    touch,

    pref(name, value) {
      if (value === undefined) return state.prefs[name];
      state.prefs[name] = value;
      touch('prefs');
      bus.emit('pref:' + name, value);
      return value;
    },

    see(id) {
      if (state.seen[id]) return false;
      state.seen[id] = Date.now();
      touch('seen');
      return true;
    },

    toggle(list, id) {
      if (state[list][id]) delete state[list][id];
      else state[list][id] = Date.now();
      touch(list);
      return !!state[list][id];
    },

    /**
     * An answer counts for the idea its question belongs to. Right, and the idea was due: it rests for 2 days, then 7,
     * 30 and 120. Right before that: it keeps its date. Wrong: it starts again tomorrow.
     */
    answer(card, right) {
      const id = card.of || card.id;
      const now = Date.now();
      const old = state.quiz[id] || { tries: 0, run: 0 };
      const run = right ? (old.run || 0) + 1 : 0;
      state.quiz[id] = { right, run, tries: old.tries + 1, last: now, due: now + (right ? (run > 1 ? 7 : 2) * DAY : 0) };
      state.answers.push([id, right, now]);
      if (state.answers.length > LOG) state.answers.shift();
      if (card.idea) {
        let { streak, due } = state.ideas[card.idea] || { streak: 0, due: 0 };
        if (!right) { streak = 0; due = inDays(1); }
        else if (now >= due) { streak++; due = inDays(REST[Math.min(streak, REST.length) - 1]); }
        state.ideas[card.idea] = { right, streak, last: now, due };
      }
      touch('quiz');
    },
    /** Answers from before ideas were counted still count: each question names its idea. */
    adopt(ideas) {
      for (const { id, questions } of ideas) {
        const last = questions.map(q => state.quiz[q.id]).filter(Boolean).sort((a, b) => b.last - a.last)[0];
        if (last && !state.ideas[id]) state.ideas[id] = { right: last.right, streak: last.right ? 1 : 0, last: last.last, due: inDays(last.right ? REST[0] : 1, last.last) };
      }
    },

    lab(id, result) {
      const old = state.labs[id] || { plays: 0, best: 0 };
      state.labs[id] = {
        plays: old.plays + 1,
        best: Math.max(old.best || 0, result.stars || 0),
        note: result.note || old.note || '',
        last: Date.now(),
      };
      delete state.begun[id];
      touch('labs');
    },
    /** A round of a lab is done, and there are more. Null forgets it. */
    begun(id, half) {
      if (half) state.begun[id] = structuredClone(half);
      else delete state.begun[id];
      touch('labs');
    },

    /** `classic`: where the course's own web page keeps its list of finished lessons. It gets the tick too. */
    finishTopic(id, classic) {
      const first = !state.stickers[id];
      if (first) state.stickers[id] = Date.now();
      const list = classic && read(classic) || [];
      if (classic && Array.isArray(list) && !list.includes(id)) write(classic, [...list, id]);
      touch('stickers');
      return first;
    },
    /** Every idea of a topic has stuck. */
    gildTopic(id) {
      state.gold[id] = Date.now();
      touch('stickers');
    },

    addApp(app) {
      const i = state.apps.findIndex(a => a.id === app.id);
      if (i >= 0) state.apps[i] = app;
      else state.apps.push(app);
      if (state.apps.length > 12) state.apps.shift();
      touch('apps');
    },
    removeApp(id) {
      state.apps = state.apps.filter(a => a.id !== id);
      touch('apps');
    },

    reset(classics = []) {
      const keep = { ...state.prefs };
      for (const key of classics) { // only the ticks that came from here
        const done = read(key);
        if (Array.isArray(done)) write(key, done.filter(id => !state.stickers[id]));
      }
      Object.assign(state, fresh(), { prefs: keep });
      save();
      bus.emit('change', 'reset');
      bus.emit('reset');
    },
  };
}
