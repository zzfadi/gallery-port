#!/usr/bin/env node
// Checks a course file against the scroll course standard. Run it before a course goes live.
//
//   node tools/check-course.mjs content/feed.json
//   node tools/check-course.mjs content/feed.json --before the-live-version.json   also: is anybody's progress lost?
//   node tools/check-course.mjs content/feed.json --all                            every problem, not the first few
//
// It also reads the first format, where "topics" were lessons and the "lesson" on a clip was its idea.
// A person still has to judge whether a question is fair and whether the lab fits.
import { existsSync, realpathSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const LIMIT = { lessons: [3, 8], ideas: [2, 6], teach: [1, 3], questions: 2, options: 3, question: 110, option: 65, inARow: 3, clip: 60, video: 120, words: 40, rows: 5, months: 6 };
const TEACH = ['clip', 'embed', 'read'];
const ACT = ['quiz', 'lab', 'mission'];
const MONTH = 30.44 * 864e5;

export const CHECKS = [
  'One “You can” sentence, 2 to 6 ideas, and one lab that uses them',
  'Every idea is taught, then asked, and has two different questions',
  'Three options, a reason, and a right answer that nothing gives away',
  'Never more than three cards in a row without something to do',
  'Nothing interrupts an idea, and fun clips come between ideas',
  'Own clips up to 60 seconds, outside video up to 2 minutes, 40 words to read',
  'One permanent id for every idea and card',
  'Creator, source, licence and a fresh “checked” date on every card, and the month a clip was filmed',
];

const lessonsOf = data => data.lessons || data.topics || [];
const ideaOf = card => card.idea || (card.type === 'clip' ? card.lesson : undefined);
/** What people see. A clip on hold is shown as text, or not at all if it has none. */
const shown = lesson => lesson.cards.filter(c => !c.soon && !(c.hold && !c.text)).map(c => (c.hold ? { ...c, type: 'read' } : c));
const words = text => (text || '').split(/\s+/).filter(Boolean).length;
const many = (n, thing) => `${n} ${thing}${n === 1 ? '' : 's'}`;
const most = list => Math.max(0, ...list.map(x => list.filter(y => y === x).length));

/** The ideas of a lesson: its own list, or in the first format the names its clips carry. */
function ideasOf(lesson) {
  if (lesson.ideas) return lesson.ideas;
  return [...new Set(shown(lesson).map(ideaOf).filter(Boolean))].map(id => ({ id }));
}

/** Returns one list of problems for each of the eight checks. An empty list is a pass. */
export function check(data, { before, today = new Date() } = {}) {
  const found = CHECKS.map(() => []);
  const say = (n, where, what) => found[n - 1].push(`${where}: ${what}`);
  const course = data.course || {};
  const retired = data.retired || {};
  const met = new Map(); // idea id -> the lesson that lists it
  const cardIds = new Set();
  const questions = [];

  lessonsOf(data).forEach((lesson, i) => {
    const at = `lesson ${i + 1}`;
    const cards = shown(lesson);
    const ideas = ideasOf(lesson);
    const own = new Set(ideas.map(idea => idea.id));
    const labs = cards.filter(c => c.type === 'lab');
    const first = cards.filter(c => !c.later); // what somebody sees the first time

    // 1. promise, size, lab
    if (!/^You can /.test(lesson.can || '')) say(1, at, 'the promise does not start with “You can”');
    if (ideas.length < LIMIT.ideas[0] || ideas.length > LIMIT.ideas[1]) say(1, at, many(ideas.length, 'idea'));
    if (labs.length !== 1) say(1, at, many(labs.length, 'lab'));
    for (const lab of labs) {
      if (!lab.uses?.some(id => own.has(id))) say(1, at, `${lab.id} does not say which ideas of this lesson it uses`);
      for (const id of lab.uses || []) if (!own.has(id) && !met.has(id)) say(1, at, `${lab.id} uses “${id}”, which nobody has been taught by then`);
    }

    // 2. teaching cards and questions for each idea
    for (const idea of ideas) {
      const mine = cards.filter(c => ideaOf(c) === idea.id && !c.extra);
      const teach = mine.filter(c => TEACH.includes(c.type));
      const asked = mine.filter(c => c.type === 'quiz');
      const gaps = [];
      if (!idea.say) gaps.push('no sentence');
      if (teach.length < LIMIT.teach[0] || teach.length > LIMIT.teach[1]) gaps.push(many(teach.length, 'teaching card'));
      if (new Set(asked.map(c => c.q)).size < LIMIT.questions) gaps.push(`${new Set(asked.map(c => c.q)).size} of ${LIMIT.questions} questions`);
      if (asked.length && asked.every(c => c.later)) gaps.push('no question for the first visit, so its sticker is out of reach');
      if (asked.length && teach.length && cards.indexOf(asked[0]) < cards.indexOf(teach[0])) gaps.push('a question before it is taught');
      if (gaps.length) say(2, at, `“${idea.id}” has ${gaps.join(', ')}`);
      for (const id of idea.needs || []) if (!met.has(id) && !own.has(id)) say(2, at, `“${idea.id}” needs “${id}”, which no earlier lesson teaches`);
    }
    for (const c of cards) {
      if ([...TEACH, 'quiz'].includes(c.type) && !c.extra && !own.has(ideaOf(c))) say(2, at, `${c.id} belongs to no idea of this lesson`);
    }

    // 3. questions
    for (const c of cards.filter(c => c.type === 'quiz')) {
      questions.push(c);
      const options = c.options || [];
      if (options.length !== LIMIT.options || new Set(options).size !== LIMIT.options) say(3, at, `${c.id} needs three different options`);
      if (!(c.right >= 0 && c.right < options.length)) say(3, at, `${c.id} has no right answer`);
      if (!c.why) say(3, at, `${c.id} gives no reason`);
      if ((c.q || '').length > LIMIT.question) say(3, at, `${c.id} asks in ${c.q.length} letters. ${LIMIT.question} fit on a phone`);
      for (const o of options) if (o.length > LIMIT.option) say(3, at, `${c.id} has an option of ${o.length} letters. ${LIMIT.option} fit on a phone`);
    }

    // 4. something to do. A question kept for later is not on screen the first time.
    let run = 0;
    for (const c of first) {
      run = ACT.includes(c.type) ? 0 : run + 1;
      if (run === LIMIT.inARow + 1) say(4, at, `more than ${LIMIT.inARow} cards in a row before ${c.id}`);
    }

    // 5. from its first card to its last, an idea has the screen to itself. Its lab may come in between.
    for (const idea of ideas) {
      const spots = cards.flatMap((c, n) => (ideaOf(c) === idea.id && !c.extra ? [n] : []));
      for (const c of spots.length ? cards.slice(spots[0], spots.at(-1)) : []) {
        if (ideaOf(c) !== idea.id && !['lab', 'mission'].includes(c.type)) say(5, at, `${c.id} interrupts “${idea.id}”`);
      }
    }

    // 6. length
    for (const c of cards) {
      if (c.type === 'clip' && !(Math.round(c.secs) <= LIMIT.clip)) say(6, at, `${c.id} runs ${c.secs} seconds`);
      if (c.type === 'embed' && !c.extra && !(c.end > (c.start || 0) && c.end - (c.start || 0) <= LIMIT.video)) say(6, at, `${c.id} has no part of up to 2 minutes picked out (start, end)`);
      if (c.type === 'read') {
        if (words(c.text) > LIMIT.words) say(6, at, `${c.id} has ${words(c.text)} words`);
        if (['rows', 'code', 'picture'].filter(k => c[k]).length > 1) say(6, at, `${c.id} shows more than one thing beside its text`);
        if (c.rows?.length > LIMIT.rows) say(6, at, `${c.id} has ${c.rows.length} rows`);
      }
    }

    // 7. ids. An idea may appear in several courses, but only once in a course.
    for (const idea of ideas) {
      if (met.has(idea.id)) say(7, at, `idea “${idea.id}” is already in ${met.get(idea.id)}`);
      met.set(idea.id, at);
    }
    for (const c of lesson.cards) {
      if (!c.id) say(7, at, `a ${c.type} card has no id`);
      else if (cardIds.has(c.id)) say(7, at, `card id “${c.id}” is used twice`);
      else if (retired[c.id]) say(7, at, `card id “${c.id}” is retired. A new card needs a new id`);
      cardIds.add(c.id);
    }

    // 8. credit, taken from the lesson or the course when a card has none of its own
    const lacks = new Map(); // what is missing -> how many cards miss it
    for (const c of cards) {
      const has = { ...course.credit, ...lesson.credit, ...c.credit, checked: c.checked ?? lesson.checked ?? course.checked, filmed: c.filmed ?? lesson.filmed ?? course.filmed };
      const missing = ['by', 'source', 'licence', 'checked', ...(c.type === 'clip' ? ['filmed'] : [])].filter(k => !has[k]).join(', ');
      if (missing) lacks.set(missing, (lacks.get(missing) || 0) + 1);
      else if (!((today - new Date(has.checked)) / MONTH <= LIMIT.months)) say(8, at, `${c.id} was last checked on ${has.checked}`);
    }
    for (const [missing, n] of lacks) say(8, at, `${many(n, 'card')} without ${missing}`);
  });

  // 3, for the whole course: neither its place nor its length should give the right answer away
  if (questions.length >= 6) {
    const n = most(questions.map(c => c.right));
    const longest = questions.filter(c => c.options?.[c.right]?.length > Math.max(...c.options.filter((_, i) => i !== c.right).map(o => o.length))).length;
    if (n > questions.length * .6) say(3, 'whole course', `the right answer sits in the same place in ${n} of ${questions.length} questions`);
    if (longest > questions.length * .6) say(3, 'whole course', `the right answer is the longest option in ${longest} of ${questions.length} questions`);
  }

  // 7, against the version people already have progress in. What went on purpose is listed under "retired", with the reason.
  if (before) {
    for (const lesson of lessonsOf(before)) {
      for (const idea of lesson.ideas || []) if (!met.has(idea.id) && !retired[idea.id]) say(7, 'since the live version', `idea “${idea.id}” is gone, and people’s progress with it`);
      for (const c of shown(lesson)) if (!cardIds.has(c.id) && !retired[c.id]) say(7, 'since the live version', `card “${c.id}” is gone`);
      if (!lessonsOf(data).some(l => l.id === lesson.id) && !retired[lesson.id]) say(7, 'since the live version', `lesson “${lesson.id}” is gone, and its sticker with it`);
    }
  }
  return found;
}

export function report(data, found, limit = 4) {
  const lessons = lessonsOf(data);
  const lines = [`${data.course?.title || 'Untitled course'}: ${many(lessons.length, 'lesson')}, ${many(lessons.flatMap(ideasOf).length, 'idea')}, ${many(lessons.flatMap(shown).length, 'card')}`];
  if (lessons.length < LIMIT.lessons[0] || lessons.length > LIMIT.lessons[1]) lines.push(`  Note: a course has ${LIMIT.lessons.join(' to ')} lessons.`);
  found.forEach((problems, i) => {
    lines.push(`${problems.length ? '✗' : '✓'} ${i + 1}. ${CHECKS[i]}${problems.length ? ` (${problems.length} to fix)` : ''}`);
    for (const p of problems.slice(0, limit)) lines.push(`     ${p}`);
    if (problems.length > limit) lines.push(`     and ${problems.length - limit} more`);
  });
  lines.push(`${found.filter(p => !p.length).length} of ${CHECKS.length} checks pass.`);
  return lines.join('\n');
}

/** Names that point at nothing: a picture that is not in this folder, a lab or a sticker nobody made. Only beside the page itself. */
async function loose(data) {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
  if (!existsSync(resolve(root, 'js/labs/index.js'))) return [];
  const { LABS: labs } = await import(pathToFileURL(resolve(root, 'js/labs/index.js')));
  const { STICKERS: stickers } = await import(pathToFileURL(resolve(root, 'js/art.js')));
  const notes = [];
  for (const lesson of lessonsOf(data)) {
    if (!stickers[lesson.sticker]) notes.push(`${lesson.id}: there is no sticker “${lesson.sticker}” in js/art.js`);
    for (const c of shown(lesson)) {
      if (c.type === 'lab' && !labs[c.lab]) notes.push(`${c.id}: there is no lab “${c.lab}” in js/labs/index.js`);
      for (const path of [c.src, c.poster, c.wide, c.picture]) if (path?.startsWith('media/') && !existsSync(resolve(root, path))) notes.push(`${c.id}: ${path} is missing`);
    }
  }
  return notes;
}

if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) {
  const args = process.argv.slice(2);
  const b = args.indexOf('--before');
  const older = b < 0 ? undefined : args.splice(b, 2)[1];
  const all = args.includes('--all') && args.splice(args.indexOf('--all'), 1);
  if (!args[0]) {
    console.log('Use: node check-course.mjs <course file> [--before <the live version>] [--all]');
    process.exit(2);
  }
  const read = async file => JSON.parse(await readFile(file, 'utf8'));
  const data = await read(args[0]);
  const found = check(data, { before: older && await read(older) });
  const notes = await loose(data);
  console.log(report(data, found, all ? Infinity : 4));
  for (const note of notes) console.log(`! ${note}`);
  process.exit(found.some(p => p.length) || notes.length ? 1 : 0);
}
