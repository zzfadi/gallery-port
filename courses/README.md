# Course phone

A course you scroll. On a computer a phone hovers over a silicon wafer and runs a vertical feed. On a real phone you fall into the screen and it is just the feed. Short clips teach one idea at a time, questions ask about it right away and again days later, and every lesson has a lab you play, a fun break and a small job to do for real.

Plain ES modules, no build step. three.js is the only library, and only the room uses it. Without WebGL, and with reduced motion, everything still works.

## See it

```sh
python3 -m http.server 4180
```

Then open <http://127.0.0.1:4180>. Your clips stream from the media bucket, which already allows this port. Python’s server can’t jump within a file, so a clip from `media/` starts again when you turn the phone here. On the real site it goes on.

## On zuabi.dev

This folder is `courses/` in the site's repository, so a merge to `main` puts it live at zuabi.dev/courses/. Your clips stream from the bucket, YouTube plays in its own player, and links people share start with `share` in `content/config.json`.

## How a course works

| | What it is |
| --- | --- |
| Course | 3 to 8 lessons that build on each other |
| Lesson | One promise that starts with "You can", 2 to 6 ideas, one lab that uses them. It earns a sticker |
| Idea | One thing worth knowing, in one sentence. 1 to 3 cards teach it, and two different questions ask about it |
| Card | One screen: a clip, a short text, a question, a lab, a break, a job |

- **Questions come back.** After a right answer an idea rests for 2 days, then 7, 30 and 120. After a wrong one the question comes back before the end of the lesson, and the idea again the next day. Old questions are mixed in between the ideas of whatever lesson somebody is in, and always ask the one they haven't seen for longest.
- **Stickers are earned.** A lesson gives its sticker once every idea in it was answered right and its lab was played. The sticker turns gold when every idea was right three times in a row, each time after its rest. Nothing is ever taken back.
- **Each course keeps its place,** and all of it stays in the visitor's browser.

## Getting around

Where you are is a path, such as `room`, `home`, `feed`. Every step on it is one press of the browser's Back button, and the arrow at the top left does the same.

- **Home** is the phone's home page, with one icon for every course. Every path goes through it, and the Home tab leads there from everywhere.
- **On a real phone** there is one step before home: the room, where you see the phone from far, with a link to zuabi.dev and a button back in.
- **On a computer** you are in the room already, so the path starts at home.

A first visit opens the feed right away, and home is one step back. An app opens out of its icon and shrinks back into it (`js/app/zoom.js`).

`js/app/shell.js` keeps the path and `js/app/trail.js` keeps the browser's history equal to it. A new screen only needs `app.show('its-name')`, then the way back works by itself. The arrow covers the top left 56 by 56 pixels, so keep text out of that corner.

## The home page

`home` in `content/config.json` lists its rows and icons:

```json
{ "title": "Tools", "icons": [
  { "name": "Kiro", "icon": "media/apps/kiro.webp", "color": "#723ACC", "by": "Amazon", "opens": "kiro", "line": "Describe an app, let Kiro build it, and stay in charge." },
  { "name": "Patterns", "icon": "crew", "color": "yellow", "line": "Run several agents at once and stay in charge of all of them." }
] }
```

- **`opens`** is the id of a course, or of one lesson. Without it the icon says "Soon", and a tap shows its `line`.
- **An icon can stand for anything:** a tool, a project, a way of working. To move one, move its line. A row of one or two icons takes half the width, so two short rows stand next to each other. A course without an icon gets one by itself, at the end.
- **`icon`** is a picture in `media/apps/`, one of our own drawings in `js/art.js` (`crew`), or any emoji. **`color`** is the ground under it: one of the lesson colors, `night`, or a hex color. A picture covers it, so there it only shows while the picture loads and while the app opens.
- **`by`** says who owns the name and the icon of an app. Settings shows it.
- **`follow`** names the links from `creator` in the course file that a "coming soon" icon offers.

**The icons in `media/apps/` are the official ones** and belong to their makers. Show them as they are: no other colors, no dimming, nothing on top of the logo. They are square, the phone rounds the corners.

| Icon | Where it is from |
|---|---|
| Kiro | `assets/kiro-icon.png` in github.com/kirodotdev/Kiro |
| Claude | the app icon inside Anthropic's installer of Claude for Windows |
| Codex | the icon of OpenAI's Codex app for the Mac, from the copy in github.com/ilysenko/codex-desktop-linux |
| Antigravity | the logo on antigravity.google, on white like the app on a Mac |
| ESP32 | `media/espressif_icon.png` in github.com/espressif/vscode-esp-idf-extension, on white |

**A draft** has a `draft` line under `courses` in the same file. Its icon and its labs then say "Draft", and its lists of lessons and labs show the line. Delete it when the course is finished.

## Add things

A course is one file, like `content/feed.json`. After every change, run the checker:

```sh
node tools/check-course.mjs content/feed.json
```

It says what is missing or too long, in words, and which card it means. Before a change goes live, compare it with the live version too, so nobody loses progress:

```sh
git show origin/main:courses/content/feed.json > /tmp/live.json
node tools/check-course.mjs content/feed.json --before /tmp/live.json
```

**`course`** has a `title`, a `pitch`, what you `can` do after it, `by` (a first name, for the line about the voice), and three things that count for every card unless the card says otherwise: `credit` (`by`, `source`, `licence`), `filmed` (the month, like `2026-11`) and `checked` (the day somebody last made sure it is all still true, at most six months ago).

**`lessons`** are shown in the order of the file. Each has an `id`, a `title`, what you `can` do after it, a `color` (`violet`, `yellow`, `forest`, `paper`, `coral`, `blue`, `mint`), a `sticker` (see `js/art.js`), its `ideas` and its `cards`.

**`ideas`** have an `id`, the sentence they `say`, a `kind` (`fact`, `difference`, `step`, `judgement`) and `needs`, the ideas somebody should have met before. The last card of a lesson lists them, each in one short line: its `take`, or else the `take` of its first clip.

**`cards`** all have an `id` and a `type`. What teaches or asks also names its `idea`. All cards of one idea stand together, and only its lab or a job may come in between.

| Card | What it is |
| --- | --- |
| `clip` | Teaches one idea in up to 60 seconds: `src` (9:16 file), `secs`, `title`, `hook`. Optional: `poster` (a 9:16 still, shown until the clip plays), `wide` (the same cut in 16:9, used when the phone lies on its side), `frame` (see below), `more` (paragraphs behind "Read this"), `take` (one line to remember), `voice: "clone"` (the card then says that the voice is an AI copy), `since` (what has changed since it was filmed) |
| `read` | A short text: `title`, `text` (up to 40 words) and one of `rows` (a table of up to 5 lines), `code` or `picture` with `alt` |
| `quiz` | `q` (up to 110 letters), three `options` (up to 65 each), `right` (counting from 0), `why`. The page shuffles the options. `later: true` keeps a question for another day |
| `embed` | Somebody else's video: `site` (`youtube`, `tiktok`, `vimeo`), `video` (its id), `title`, `by`, `hook`, `credit`, and `start` and `end` in seconds for the part that counts, up to 2 minutes |
| `lab` | `lab`: the name of a lab, `uses`: the ideas it practices |
| `mission` | A job off the phone: `text`, `links`, `where` ("on your Mac") |
| `fun` | A break, between two ideas. The same fields as a clip. Marked "Just for fun", and people can turn these off |
| `full` | A long lesson in 16:9: `src`, `poster`, `secs`, and `steps` with `t` (second), `title`, `text` |

A `src` like `vv/m2-a1.mp4` is a file on the media bucket. One that starts with `media/` lies in this folder, and new clips go here: the 9:16 file in `media/vv/`, the 16:9 file in `media/v/` and the still in `media/p/`. Don’t put a new cut of a clip on the bucket under its old name, because zuabi.dev/kiro plays longer films from there, and some have the same names.

**More, for those who want it:** a card with `"extra": true` is an offer. Nobody needs it for the sticker, and it may be long.

**An id stays forever,** because progress is saved under it. Fix the words of a card as often as you like. When the right answer or the job itself changes, write a new card with a new id, and list the old id under `retired` with the reason.

**Out of date or not ready:** a card with `"soon": true` stays out of the feed. A clip with `"hold": "why"` does too, but if it also has a `text`, that is shown in its place until the new cut is there.

**Clips with their own title and captions** have a `frame`, so nothing of the feed lies on them. `clear` says where the clip's title starts and where its picture ends, from 0 at the top to 1 at the bottom. `back` is the clip's background color. `titled` leaves out the feed's own title, and `voiced` the line about the voice, for clips that show it themselves. Copy the `frame` of a clip that looks the same, and set the second number of `clear` to where its lowest picture ends.

**Clips that fit:** one idea, up to 60 seconds, with the result or the request in the first second. Export it tall (1080 by 1920) and wide (1280 by 720). Show the whole window with a close-up of it below, hold every zoom long enough to read it twice, and teach the way of working more than the button, because buttons move. Nothing private in any frame: no sign-ins, email addresses, account names or names of private repos.

**The quick way:** open **You, Studio** on the phone. Paste a link or pick a video, choose where it goes, and it is in your feed on that device. "Copy the lines for feed.json" gives you what to paste so everyone sees it.

**Another course:** write a second file like `feed.json` and list it under `courses` in `content/config.json`. Its lessons follow the first course's, and an idea that both courses teach is asked about only once. Then put its id in `opens` of an icon on the home page. If the course also has a normal page, put its address in `classic`, and in `classicDone` the name of the localStorage entry where that page keeps finished lessons, so a lesson finished here is ticked there too.

## Add a lab

1. Describe it in `js/labs/index.js`: `title`, `line`, `short`, `mins` (how long it takes), `wide`, `dense`, `art` (an SVG) and `load`. A lab with `wide: true` is always played sideways. Any other lab stays upright on a phone, and lies down on a computer, where that makes it much bigger. `dense: true` is for a lab that looks like a real tool: on a computer it gets more room, so its text is as small as it is there.
2. Write the module it loads. It exports one function that gets `ctx` and returns a function that stops it. `js/labs/tool.js` is the frame that all seven labs share, and it lays itself out both ways:

```js
import { h } from '../util.js';
import { tool, log } from './tool.js';

export default function (ctx) {
  const list = log(ctx, 'What it did');
  const t = tool(ctx, list.el); // a title, the list, and a card that asks
  const sum = { slips: 0, ...t.kept }; // plain data. Whoever left in the middle gets it back

  async function one() {
    await t.page('Start', [h('p.t-cap', 'Round 1 of 1'), h('h2', 'Is it done?'), h('p', 'What this round is about.')]);
    t.title('Round 1 of 1', 'The order page');
    t.facts(['What you need to know to decide.']);
    list.add(h('li', 'It sent a test order, and the order arrived.'));
    const yes = await t.ask('look', h('p', '“Done.” Is it?'), [['Accept', 'a', 'main', true], ['Comment', 'c', '', false]]);
    if (!yes) sum.slips++;
    await t.page('Finish', [h('h2', 'It was done'), h('p.t-learned', 'What this round has shown, in one line.')]);
  }

  t.rounds([one], sum, () => ctx.finish({ stars: sum.slips ? 2 : 3, title: 'Done', lines: ['What it showed'], note: 'No mistakes' }));
  return () => { t.stop(); list.stop(); };
}
```

3. Put `{ "type": "lab", "id": "lab-yours", "lab": "yours", "uses": ["an-idea"] }` in a lesson.

- **`page`** covers everything and has one button. **`ask`** puts a question into the card, and each button is a name, a key, a class and what it answers. **`choose`** lets people pick one of several answers.
- **`rounds`** plays one round after the other and remembers which are done. Whoever leaves in the middle goes on with the next one.
- **`ctx`** also has `w` and `h` (the size of the phone), `local(event)` (a pointer's place on it, whichever way it is turned), `key` and `resize` (set them to a function) and `straight` (somebody came for the last part only, like "Build one" on the home page). `finish` without `stars` doesn't count as played.
- **The name of a lab stays forever,** like the id of a card, because stars are saved under it.

`js/labs/sort.js` is the shortest one to copy from.

**What makes a lab good:**

1. It shows the real thing and asks for a real decision about it.
2. The wrong choice is tempting.
3. People try first. The explanation comes afterwards, in one line.
4. Every round is harder than the one before.
5. Being too careful costs something too, not only being careless.
6. Whoever plays again gets new cases.
7. A clock only where the real job has one.
8. It is as calm as a tool: small text, and nothing moves unless something happened.

**More cases for a lab:** each lab keeps its cases in a file of its own, such as `gate-jobs.js`, `swap-jobs.js` or `check-jobs.js`, and the first lines of that file explain how a case is written. Copy one and change its words. Everything that goes wrong in a case says so in one line, and if there is one, with a link to where it really happened.

## Real Claude in the lab “Build version 1”

In its last round the lab makes an app from what you say, runs checks on it, fixes what fails and puts it on the phone. Who writes the app depends on where the page runs:

- **Inside claude.ai:** Claude, on the account of the person who is looking.
- **On your site, as it is now:** practice mode. Ready-made parts with your words in them, and one real mistake to find. It costs nothing and says that it is practice.
- **On your site with the server in `_server/`:** Claude, on your API key.

To turn the server on:

```sh
cd _server
npm install
npx wrangler secret put ANTHROPIC_API_KEY
npx wrangler deploy
```

Put the address it prints into `claude.endpoint` in `content/config.json`. The limits are in `_server/wrangler.jsonc`: 5 dollars a day for everyone together and 40 calls a day for each visitor. At a limit the lab offers practice mode. Set a spend limit for the key in the Claude Console too.

It uses Claude Opus 5.6, which needs 30-day data retention on your API account. For a cheaper model change `MODEL`, `PRICE_IN` and `PRICE_OUT` together. If the model declines a request, the API tries another one by itself (`fallbacks` in `_server/src/index.js`).

Apps run in a sealed frame: no network, no access to the page, and what they save stays in the browser.

## Where things live

```
content/     config.json (settings, the icons on the home page) and feed.json (the course)
js/main.js   start here: loads the course, brings the phone in, keys and wheel
js/view.js   the phone's size and which way it lies
js/content.js  what comes next: lessons, ideas, old questions (the code calls a lesson a topic)
js/store.js  what the phone remembers about one learner
js/app/      the phone's software: home page, feed, cards, video, the other pages, stickers (awards.js), studio, and trail.js for the Back button
js/labs/     the labs. tool.js is the frame they share, and x-jobs.js holds the cases that x.js plays. The app in “Build version 1” is own-app.js: claude.js or practice.js writes it, harness.js is the robot, sandbox.js the sealed frame
js/stage/    the room: phone body, physics, wafer
tools/       check-course.mjs, the checker
media/       vv/ and v/ hold clips (9:16 and 16:9), p/ the stills, fun/ three original fun clips, apps/ the icons of the apps, share.jpg the picture in link previews
_server/     the optional server for the lab “Build version 1”
vendor/      three.js, with its license
fonts/       the site's fonts, with their licenses
```

Progress is kept in the browser under `zd-courses.v1`. A finished lesson is also ticked on the rebuilt course page at zuabi.dev/kiro, once that version is live.
