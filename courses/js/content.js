// Loads the course files and turns them into the list of cards a feed shows.
// What people see as a lesson is called a topic in the code. A topic lists its ideas, and most of its cards
// teach or ask one of them. Progress, old questions and stickers all count ideas, never cards.
import { LABS } from './labs/index.js';
import { KEPT, inDays } from './store.js';

const here = new URL('../', import.meta.url);
const at = path => new URL(path, here).href;
const OLD = 2; // old questions after each new idea
const SHORT = 6; // questions in a round of nothing but old ones

export async function loadContent() {
  const config = await (await fetch(at('content/config.json'))).json();
  const courses = [];
  for (const entry of config.courses) {
    const data = await (await fetch(at('content/' + entry.file))).json();
    const topics = data.lessons.map((t, i) => ({ ideas: [], ...t, n: i + 1, cards: t.cards.map(asShown).filter(Boolean) }));
    courses.push({ ...data.course, creator: data.creator, topics, id: entry.id, draft: entry.draft });
  }
  return new Content(config, courses);
}

/** A card that is not ready stays out. A clip on hold becomes a card to read, or stays out if it has no text. */
function asShown(card) {
  if (card.soon) return null;
  if (!card.hold) return card;
  return card.text ? { ...card, type: 'read', frame: null } : null; // the frame belongs to the picture
}

export class Content {
  constructor(config, courses) {
    this.config = config;
    this.courses = courses;
    this.course = courses[0];
    this.creator = this.course.creator;
    this.topics = courses.flatMap(c => c.topics.map(t => ({ ...t, course: c })));
    this.round = { id: 'round', round: true, title: 'Old questions', color: 'violet', ideas: [], cards: [], course: this.course };
    this.byCard = new Map();
    this.ideas = new Map(); // idea id -> the idea, the first topic that teaches it, and its cards from every course
    for (const topic of this.topics) {
      for (const idea of topic.ideas) if (!this.ideas.has(idea.id)) this.ideas.set(idea.id, { ...idea, topic, teach: [], questions: [] });
      for (const card of topic.cards) {
        this.byCard.set(card.id, { card, topic });
        this.ideas.get(card.idea)?.[card.type === 'quiz' ? 'questions' : 'teach'].push(card);
      }
    }
  }

  topic(id) { return id === this.round.id ? this.round : this.topics.find(t => t.id === id); }
  card(id) { return this.byCard.get(id)?.card; }
  /** The next lesson of the same course. After the last one: the first that has no sticker yet. So whoever had finished the
      course finds a lesson that came later, wherever it stands. */
  nextTopic(id, { stickers }) {
    const topic = this.topic(id);
    const list = this.topics.filter(t => t.course === topic?.course);
    return list[list.indexOf(topic) + 1] || list.find(t => t !== topic && !stickers[t.id]);
  }

  /** Where a file really lives: next to this page if it was bundled, otherwise on the media bucket. */
  media(path) {
    if (!path) return '';
    if (/^(https?:|blob:|data:)/.test(path)) return path;
    const { bundled, media } = this.config;
    if (bundled === true || bundled[path]) return at(bundled[path] || 'media/' + path);
    if (path.startsWith('media/')) return at(path);
    return media ? media + path : '';
  }
  poster(card) {
    if (card.poster) return this.media(card.poster);
    return card.src?.startsWith('media/') ? this.media(card.src.replace(/\.mp4$/, '.jpg')) : '';
  }

  /**
   * The cards of one lesson, in the order they are shown: cover, the lesson's own cards with the clips you added,
   * up to two old questions after each idea, the end, and the cover of what comes next.
   * `want` is a card somebody asked for. Questions kept for later are only here if one of them is that card.
   */
  feed(topicId, store, want) {
    const topic = this.topic(topicId);
    const { state } = store;
    const waiting = this.due(store).filter(idea => !topic.ideas.some(i => i.id === idea.id)); // its own ideas are asked in place
    let cards;
    if (topic.round) cards = waiting.splice(0, SHORT).map(idea => this.again(idea, store, topic, topic.id));
    else {
      const own = topic.cards.filter(c => (state.prefs.fun || c.type !== 'fun') && (!c.later || c.id === want));
      for (const clip of state.mine.filter(m => m.topic === topicId)) {
        if (clip.type === 'fun' && !state.prefs.fun) continue;
        const i = own.findIndex(c => c.id === clip.after);
        own.splice(i < 0 ? own.length : i + 1, 0, clip);
      }
      cards = own.flatMap((card, i) => {
        const last = card.idea && !own.slice(i + 1).some(c => c.idea === card.idea);
        return last ? [card, ...waiting.splice(0, OLD).map(idea => this.again(idea, store, topic, card.id))] : [card];
      });
    }
    const next = topic.round ? null : this.nextTopic(topicId, state) || (waiting.length ? this.round : null);
    return [
      { type: 'cover', id: `cover-${topicId}`, topic },
      ...cards.map(card => ({ ...card, topic })),
      { type: 'end', id: `end-${topicId}`, topic },
      ...(next ? [{ type: 'cover', id: `cover-${next.id}`, topic: next, next: true }] : []),
    ];
  }

  /** Ideas to ask about again, the longest wait first, from every course somebody has started. */
  due(store, now = Date.now()) {
    const { ideas, seen } = store.state;
    const since = idea => {
      if (ideas[idea.id]) return ideas[idea.id].due;
      const met = Math.max(0, ...idea.teach.map(c => seen[c.id] || 0));
      return met ? inDays(1, met) : Infinity; // taught, but the question was skipped
    };
    return [...this.ideas.values()].filter(idea => idea.questions.length && since(idea) <= now).sort((a, b) => since(a) - since(b));
  }
  /** The question about an idea that has not come up for the longest time, ready to be put into another lesson. */
  again(idea, store, topic, place) {
    const last = q => store.state.quiz[q.id]?.last || 0;
    const q = idea.questions.reduce((a, b) => (last(b) < last(a) ? b : a));
    const back = topic.round || idea.topic.course === topic.course ? idea.topic.title : idea.topic.course.title;
    return { ...q, id: `again-${q.id}`, of: q.id, back, place };
  }

  /** Where a visit starts, as a topic and a card: where somebody left, or with old questions once every lesson of that course is done. */
  start(store) {
    const { at: left, stickers } = store.state;
    const topic = left && this.topic(left.topic);
    if (!topic) return [this.topics[0].id, ''];
    const done = this.topics.every(t => t.course !== topic.course || stickers[t.id]);
    return done && this.due(store).length ? [this.round.id, ''] : [topic.id, left.card];
  }
  /** Where somebody goes on in one course. After the end of a lesson that is the next one. */
  resume(course, state) {
    const place = state.places[course.id] || state.at;
    const topic = place && this.topic(place.topic);
    if (topic?.course !== course) return null;
    const next = place.card === `end-${topic.id}` && state.stickers[topic.id] && this.nextTopic(topic.id, state);
    return next ? { topic: next } : { topic, card: place.card };
  }

  /** What lies behind an icon on the home page: a course, where somebody left off, or one lesson. Nothing yet: null. */
  behind(opens, state) {
    const topic = this.topics.find(t => t.id === opens);
    const course = topic?.course || this.courses.find(c => c.id === opens);
    if (!course) return null;
    const at = this.resume(course, state);
    return topic ? (at?.topic === topic ? at : { topic }) : at || { topic: this.topics.find(t => t.course === course) };
  }

  /** What a lesson asks for: a right answer about every idea, and its lab played. */
  steps(topic, state) {
    return [
      ...topic.ideas.map(i => this.ideas.get(i.id)).filter(i => i.questions.length).map(idea => {
        const known = state.ideas[idea.id];
        return { idea, done: !!known?.right, kept: !!known?.right && known.streak >= KEPT };
      }),
      ...topic.cards.filter(c => c.type === 'lab').map(lab => ({ lab, done: !!state.labs[lab.lab] })),
    ];
  }
  progress(topic, state) {
    const steps = this.steps(topic, state);
    const done = steps.filter(s => s.done).length;
    return { done, total: steps.length, part: steps.length ? done / steps.length : 0 };
  }
  /** The same for a whole course, or for all of them. An idea that two lessons teach counts once. */
  total(state, topics = this.topics) {
    const steps = topics.flatMap(t => this.steps(t, state));
    const ideas = [...new Map(steps.filter(s => s.idea).map(s => [s.idea.id, s])).values()];
    const labs = steps.filter(s => s.lab);
    const got = ideas.filter(s => s.done).length;
    const played = labs.filter(s => s.done).length;
    return { done: got + played, total: ideas.length + labs.length, ideas: ideas.length, got, kept: ideas.filter(s => s.kept).length, labs: labs.length, played };
  }

  /** What somebody meets the first time through. */
  minutes(topic) {
    const secs = c => ({ quiz: 15, read: 15, lab: 60 * LABS[c.lab]?.mins }[c.type] || (c.end ? c.end - (c.start || 0) : c.secs) || 0);
    return Math.max(1, Math.round(topic.cards.filter(c => !c.later && !c.extra).reduce((sum, c) => sum + secs(c), 0) / 60));
  }
}
