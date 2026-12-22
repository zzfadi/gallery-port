// Everything the phone remembers about one learner. It stays in this browser: no account, no server.
import { emitter } from './util.js';

const KEY = 'zd-courses.v1';
const DAY = 864e5;

const fresh = () => ({
  v: 1,
  started: 0,        // first swipe
  at: null,          // { topic, card } to come back to
  seen: {},          // cardId -> time it was finished
  quiz: {},          // cardId -> { right, tries, last, due }
  liked: {},
  saved: {},
  labs: {},          // labId -> { plays, best, note, last }
  stickers: {},      // topicId -> time it was finished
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

    /** A right answer rests for two days, then a week. A wrong one comes back in this topic. */
    answer(id, right) {
      const old = state.quiz[id] || { tries: 0, run: 0 };
      const run = right ? (old.run || 0) + 1 : 0;
      state.quiz[id] = { right, run, tries: old.tries + 1, last: Date.now(), due: Date.now() + (right ? (run > 1 ? 7 : 2) * DAY : 0) };
      touch('quiz');
    },
    dueQuestions(now = Date.now()) {
      return Object.entries(state.quiz).filter(([, q]) => q.due <= now && (q.run || 0) < 3).map(([id]) => id);
    },

    lab(id, result) {
      const old = state.labs[id] || { plays: 0, best: 0 };
      state.labs[id] = {
        plays: old.plays + 1,
        best: Math.max(old.best || 0, result.stars || 0),
        note: result.note || old.note || '',
        last: Date.now(),
      };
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
