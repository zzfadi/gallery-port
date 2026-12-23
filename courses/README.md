# Course phone

A course you scroll. On a computer a phone hovers over a silicon wafer and runs a vertical feed. On a real phone you fall into the screen and it is just the feed. Each topic mixes short clips, questions, recommended videos, fun breaks, one lab you play, the full lesson and a small job to do for real.

Plain ES modules, no build step. three.js is the only library, and only the room uses it. Without WebGL, and with reduced motion, everything still works.

## See it

```sh
python3 -m http.server 4180
```

Then open <http://127.0.0.1:4180>. Your clips stream from the media bucket, which already allows this port.

## On zuabi.dev

This folder is `courses/` in the site's repository, so a merge to `main` puts it live at zuabi.dev/courses/. Your clips stream from the bucket, YouTube plays in its own player, and links people share start with `share` in `content/config.json`.

## Getting around

Where you are is a path, such as `room`, `feed`, `you`, `prefs`. Every step on it is one press of the browser's Back button.

- **On a real phone** the path starts in the room: the phone seen from far, with a link to zuabi.dev and a button back in. The arrow at the top left of every main screen goes there, and so does Back from the feed.
- **On a computer** you are in the room already, so the path starts at the feed.
- Settings, Studio and About have the arrow everywhere. It goes one step back.

`js/app/shell.js` keeps the path and `js/app/trail.js` keeps the browser's history equal to it. A new screen only needs `app.show('its-name')`, then the way back works by itself. On a real phone the arrow covers the top left 56 by 56 pixels, so keep text out of that corner.

## Add things

Everything the feed shows is in `content/feed.json`. A topic has an `id`, a number `n`, a `title`, what you `can` do after it, a `color` (`violet`, `yellow`, `forest`, `paper`, `coral`, `blue`), a `sticker` (see `js/art.js`) and its `cards`, in the order they are shown.

| Card | What it is |
| --- | --- |
| `clip` | A short lesson: `src` (9:16 file), `secs`, `title`, `hook`. Optional: `poster` (a 9:16 still, shown until the clip plays), `wide` (the same cut in 16:9, used when the phone lies on its side), `frame` (see below), `more` (paragraphs behind "Read this"), `take` (one line to remember) |
| `fun` | The same fields. Marked "Just for fun", and people can turn these off |
| `quiz` | `q`, `options`, `right` (counting from 0), `why`. A wrong answer comes back later in the topic, a right one after two days |
| `embed` | Somebody else's video: `site` (`youtube`, `tiktok`, `vimeo`), `video` (its id), `title`, `by`, `hook` |
| `lab` | `lab`: the name of a lab |
| `full` | The whole lesson: `src`, `poster`, `secs`, and `steps` with `t` (second), `title`, `text` |
| `mission` | Something to do off the phone: `text`, `links` |

A `src` like `vv/m2-a1.mp4` is a file on the media bucket. One that starts with `media/` lies in this folder.

**Clips with their own title and captions** have a `frame`, so nothing of the feed lies on them. `clear` says where the clip's title starts and where its picture ends, from 0 at the top to 1 at the bottom. `back` is the clip's background color. `titled` leaves out the feed's own title. The clips here come from two templates: copy the `frame` of one that looks the same.

**Not ready yet:** a card with `"soon": true` stays out of the feed. The six full lessons have it, because their videos are not on the bucket. Upload `v/lesson-1.mp4` to `v/lesson-6.mp4` and `p/lesson-1.jpg` to `p/lesson-6.jpg`, then delete those six lines.

**The quick way:** open **You, Studio** on the phone. Paste a link or pick a video, choose where it goes, and it is in your feed on that device. "Copy the lines for feed.json" gives you what to paste so everyone sees it.

**Another course:** write a second file like `feed.json` and list it under `courses` in `content/config.json`. Its topics follow the first course's. The `course` block at the top holds its `title` and `pitch`. If the course also has a normal page, put its address in `classic`, and in `classicDone` the name of the localStorage entry where that page keeps finished lessons, so a topic finished here is ticked there too.

## Add a lab

1. Describe it in `js/labs/index.js`: `title`, `line`, `short`, `wide`, `art` (an SVG) and `load`. A lab with `wide: true` is always played sideways. Any other lab stays upright on a phone, and lies down on a computer, where that makes it much bigger. So lay it out both ways: the phone has the class `land` when it lies on its side.
2. Write the module it loads. It exports one function that gets `ctx` and returns a function that stops it:

```js
export default function (ctx) {
  ctx.root.dataset.color = 'coral';
  // draw into ctx.root, which is ctx.w by ctx.h pixels
  // ctx.local(event) gives a pointer's place on the phone, whichever way the phone is turned
  // ctx.key = event => true when you used the key; ctx.resize = () => {} when the size changed
  // ctx.finish({ stars: 3, title: 'Done', lines: ['What it showed'], note: 'No mistakes' })
  return () => { /* stop timers */ };
}
```

3. Put `{ "type": "lab", "id": "lab-yours", "lab": "yours" }` in a topic.

`js/labs/sort.js` is the shortest one to copy from.

## Real Claude in the last lab

"Build version 1" makes an app from what you say, runs checks on it, fixes what fails and puts it on the phone. Who writes the app depends on where the page runs:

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
content/     config.json (settings) and feed.json (the course)
js/main.js   start here: loads the course, brings the phone in, keys and wheel
js/view.js   the phone's size and which way it lies
js/app/      the phone's software: feed, cards, video, pages, studio, and trail.js for the Back button
js/labs/     the labs. build.js uses harness.js (the robot), sandbox.js (the sealed frame) and claude.js
js/stage/    the room: phone body, physics, wafer
media/       fun/ holds three original fun clips, p/ the stills, share.jpg the picture in link previews
_server/     the optional server for the last lab
vendor/      three.js, with its license
fonts/       the site's fonts, with their licenses
```

Progress is kept in the browser under `zd-courses.v1`. A finished topic is also ticked on the rebuilt course page at zuabi.dev/kiro, once that version is live.
