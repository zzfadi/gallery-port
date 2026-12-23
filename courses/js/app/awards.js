// Stickers. A lesson earns one when every idea in it was answered right and its lab was played, wherever that
// happened. It turns gold when all its ideas have stuck. Nobody loses a sticker again.

export function awards(app) {
  const { content, store } = app;
  store.on('change', what => {
    if (what !== 'quiz' && what !== 'labs') return;
    app.light();
    const { stickers, gold } = store.state;
    for (const topic of content.topics) {
      const steps = content.steps(topic, store.state);
      const here = app.page() === 'feed' && app.feed.topic === topic;
      // Inside its own lesson the end card hands the sticker over.
      if (!stickers[topic.id] && !here && steps.every(s => s.done)) {
        store.finishTopic(topic.id, topic.course.classicDone);
        show(`“${topic.title}” is done. The sticker is yours.`);
      }
      const ideas = steps.filter(s => s.idea);
      if (stickers[topic.id] && !gold[topic.id] && ideas.length && ideas.every(s => s.kept)) {
        store.gildTopic(topic.id);
        show(`Gold! Every idea in “${topic.title}” has stuck.`);
      }
    }
  });
  function show(text) {
    app.toast(text);
    app.view.pulse?.();
    app.view.stage?.stick(app.stickers());
  }
}
