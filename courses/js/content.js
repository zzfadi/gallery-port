// Loads the course file and turns it into the list of cards a feed shows.

const here = new URL('../', import.meta.url);
const at = path => new URL(path, here).href;

export async function loadContent() {
  const config = await (await fetch(at('content/config.json'))).json();
  const courses = [];
  for (const entry of config.courses) {
    const data = await (await fetch(at('content/' + entry.file))).json();
    const topics = data.topics.map(t => ({ ...t, cards: t.cards.filter(c => !c.soon) }));
    courses.push({ ...data.course, creator: data.creator, topics, id: entry.id });
  }
  return new Content(config, courses);
}

export class Content {
  constructor(config, courses) {
    this.config = config;
    this.courses = courses;
    this.course = courses[0];
    this.creator = this.course.creator;
    this.topics = courses.flatMap(c => c.topics.map(t => ({ ...t, course: c })));
    this.byCard = new Map();
    for (const topic of this.topics) for (const card of topic.cards) this.byCard.set(card.id, { card, topic });
  }

  topic(id) { return this.topics.find(t => t.id === id); }
  card(id) { return this.byCard.get(id)?.card; }
  nextTopic(id) { return this.topics[this.topics.findIndex(t => t.id === id) + 1]; }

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
   * The cards of one topic, in the order they are shown:
   * cover, the topic's own cards, clips you added, questions that are due again, the end.
   */
  feed(topicId, store) {
    const topic = this.topic(topicId);
    const { state } = store;
    let cards = topic.cards.filter(c => state.prefs.fun || c.type !== 'fun');

    for (const clip of state.mine.filter(m => m.topic === topicId)) {
      if (clip.type === 'fun' && !state.prefs.fun) continue;
      const i = cards.findIndex(c => c.id === clip.after);
      cards.splice(i < 0 ? cards.length : i + 1, 0, clip);
    }

    // Two questions from earlier topics come back once they are due, so things stick.
    const due = store.dueQuestions()
      .map(id => this.byCard.get(id))
      .filter(hit => hit && hit.topic.course === topic.course && hit.topic.n < topic.n)
      .slice(0, 2);
    due.forEach((hit, i) => {
      const quiet = n => cards[n]?.type !== 'quiz';
      let spot = 2 + i * 4;
      while (spot < cards.length - 2 && !(quiet(spot - 1) && quiet(spot) && cards[spot - 1].type === 'clip')) spot++;
      if (spot >= cards.length - 2) return; // no good gap in this topic, ask another day
      cards.splice(spot, 0, { ...hit.card, id: `again-${hit.card.id}`, of: hit.card.id, back: hit.topic.title });
    });

    return [
      { type: 'cover', id: `cover-${topicId}` },
      ...cards,
      { type: 'end', id: `end-${topicId}` },
    ].map(card => ({ ...card, topic }));
  }

  /** How far a topic is: only its own cards count, never the extras. */
  progress(topic, state) {
    const cards = topic.cards.filter(c => state.prefs.fun || c.type !== 'fun');
    const done = cards.filter(c => state.seen[c.id]).length;
    return { done, total: cards.length, part: cards.length ? done / cards.length : 0 };
  }
  total(state) {
    return this.topics.reduce((sum, t) => {
      const p = this.progress(t, state);
      return { done: sum.done + p.done, total: sum.total + p.total };
    }, { done: 0, total: 0 });
  }
  minutes(topic) {
    const clips = topic.cards.reduce((s, c) => s + (c.type === 'clip' || c.type === 'fun' ? c.secs || 0 : 0), 0);
    const doing = topic.cards.reduce((s, c) => s + ({ quiz: 15, lab: 150 }[c.type] || 0), 0);
    return Math.max(1, Math.round((clips + doing) / 60));
  }
}
