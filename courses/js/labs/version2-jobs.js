// What happens in lab 7, "Version 2". Each case is one small app that stays with you for all three rounds: the people who
// work with it, what stops two of them, the messages that repair it, and what it still needs after that.
//
// app      the spec for version2-app.js, as it is without a mistake
// people   three, one after the other. { name, who, job, did, undone, walk, proof, says, leaves } and
//          did     what the app has written down when somebody has done the whole job. If not, `undone` says what was left out, and
//                  the right answer was a guess
//          walk    the job once more, as steps for the robot in harness.js. After the repair `proof` holds, and before it doesn’t
//          says    four comments, and all of them are true. If something stops the job, the first one says it
//          leaves  what the job changes in the app’s data. The next person finds it there
//          fine    for whom version 1 is good enough: what comes of saying so, and of a comment
//          wrong   for the others: puts the mistake into the app. `harm` is what it leads to, `stops` the same in a few words
//          message what to write: three wordings for each part, the good one first, and `done`, what the good message leads to.
//                  The good one must not stand out: it is the longest in about every third of them, and no more
//                  [wording, what comes of it, what it does to the app]. If the first part is wrong, the mistake stays
// chat     the next day, in a new chat. { who, says, knows, notes }. A note is { text, from, need, with, without }:
//          what comes of it if you bring it, and if you don’t, each [line, change]
// looks    two things that are missing in the look: { says, ways }. The first way names what’s missing, the others leave it open
import { smallApp } from './version2-app.js';

export const REAL = {
  user: ['Anthropic saw this with its coding agent. Told to test “as a human user would”, it found mistakes “that weren’t obvious from the code alone”.', 'https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents'],
  saw: ['A guide from 1999 says it about messages to people: “always state the symptoms”. What you think is broken inside is an extra.', 'https://www.chiark.greenend.org.uk/~sgtatham/bugs.html'],
  chat: ['In Kiro a new chat gets what is in its memory, “but not the live context of other open tabs”.', 'https://kiro.dev/docs/crew/chat/sessions/'],
};

/* ---------- changes to an app ---------- */
export const all = (...changes) => app => changes.reduce((s, change) => (change ? change(s) : s), app);
const set = more => app => ({ ...app, ...more });
const bad = more => app => ({ ...app, bad: { ...app.bad, ...more } });
const look = (...names) => app => ({ ...app, look: [...app.look, ...names] });
const each = change => app => ({ ...app, things: app.things.map(change) });
const one = (name, more) => each(t => (t.name === name ? { ...t, ...more } : t));
const only = test => app => ({ ...app, things: app.things.filter(test) });
const act = (name, more) => app => ({ ...app, acts: app.acts.map(a => (a.name === name ? { ...a, ...more } : a)) });
const facts = change => app => ({ ...app, facts: change(app.facts) });
const without = key => facts(list => list.filter(f => f[0] !== key));
/** Every thing gets these facts, also the ones that somebody writes down later. */
const fill = (rows, says) => {
  const more = Object.fromEntries(rows.map(([key]) => [key, says]));
  return all(facts(list => [...list, ...rows]), each(t => ({ ...t, ...more })), app => ({ ...app, add: { ...app.add, set: { ...app.add.set, ...more } } }));
};
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const theme = vars => app => ({ ...app, title: app.name, look: [...app.look, 'real'], vars });
const PURPLE = theme({ '--bg': '#FAF7FF', '--ink': '#221A33', '--dim': '#6F6685', '--line': '#E3DAF6', '--bar': '#7C3AED', '--barink': '#FFFFFF', '--key': '#EADFFE', '--keyink': '#5B21B6', '--mark': '#7C3AED', '--markink': '#FFFFFF' });
const ASKS = set({ sure: true });
const BIG = look('tall');
const SMALL = look('tiny');
const NONE = { search: 'top', bad: {}, look: [], vars: {}, full: [] };

const drawing = inner => `<svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${inner}</svg>`;
const MAP = drawing(`<path fill="#CFE6C8" d="M0 0h300v150H0z"/><rect x="58" y="40" width="150" height="72" rx="34" fill="#58B7E8"/><rect x="226" y="16" width="56" height="44" fill="#E7D9BF"/><rect x="226" y="80" width="56" height="54" fill="#E7D9BF"/>
  <g fill="#D92D20">${[[84, 34], [150, 70], [236, 30], [250, 98], [30, 96], [120, 128], [196, 52]].map(([x, y]) => `<path d="M${x} ${y}c-7-9-7-17 0-17s7 8 0 17z"/>`).join('')}</g>`);
const CALENDAR = drawing(`<path fill="#F4F1E6" d="M0 0h300v150H0z"/>${Array.from({ length: 28 }, (_, i) => `<rect x="${12 + (i % 7) * 40}" y="${12 + Math.floor(i / 7) * 33}" width="34" height="27" rx="4" fill="${[3, 9, 10, 17, 22].includes(i) ? '#12924A' : '#DDD8C6'}"/>`).join('')}`);
const FACES = drawing(`<path fill="#2B2436" d="M0 0h300v150H0z"/>${Array.from({ length: 10 }, (_, i) => `<g transform="translate(${12 + (i % 5) * 56} ${9 + Math.floor(i / 5) * 68})"><rect width="50" height="62" rx="5" fill="${['#B45309', '#2563EB', '#DB2777', '#16A34A', '#7C3AED'][i % 5]}"/><circle cx="25" cy="24" r="11" fill="#F2D3B3"/><path d="M7 62c0-14 8-22 18-22s18 8 18 22z" fill="#F4F1E6"/></g>`).join('')}`);
const BIKE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="5.6" cy="15.5" r="3.9"/><circle cx="18.4" cy="15.5" r="3.9"/><path d="m5.6 15.5 4-7.6h6.2l2.6 7.6M9.6 7.9l3 7.6h-7M12.6 15.5l3.2-7.6-.9-2.6h2.6M8 5.6h3"/></svg>';

const found = (name, pic, tint, day, where, state = 0) => ({ name, pic, tint, day, where, state });
const bike = (name, tint, due, who, phone, price, todo, done = [], state = 0) => ({ name, pic: BIKE, tint, due, who, phone, price, todo, done, state });
const costume = (name, pic, tint, rail, size, more) => ({ name, pic, tint, rail: `Rail ${rail}`, size, ...more });

export const CASES = [
  /* ---------- a lost and found ---------- */
  {
    about: 'a lost and found for a swimming pool',
    app: {
      ...NONE,
      name: 'Lost & Found',
      title: 'Lost & Found at the Riverside Public Swimming Pool',
      states: ['here', 'picked up'],
      lead: 'day',
      facts: [['day', 'Found'], ['where', 'Where'], ['who', 'For']],
      add: { title: 'Something new', fields: [['name', 'What is it?'], ['where', 'Where was it?', ['Pool', 'Lawn', 'Café', 'Showers', 'Changing room 1', 'Changing room 2']]], set: { day: 'today' } },
      acts: [
        { name: 'Put a name on it', fields: [['who', 'Whose is it?']], at: 0 },
        { name: 'Picked up', to: 1, at: 0 },
        { name: 'It’s still here', to: 0, at: 1 },
      ],
      things: [
        found('Child’s goggles', '🥽', '#F59E0B', 'Thursday', 'Showers'),
        found('Umbrella', '🌂', '#7C3AED', 'Thursday', 'Café', 1),
        found('Bunch of keys', '🔑', '#D4A017', 'Friday', 'Changing room 1'),
        found('Wristwatch', '⌚', '#475569', 'Friday', 'Pool'),
        found('One sneaker', '👟', '#64748B', 'Friday', 'Lawn'),
        found('Red backpack', '🎒', '#DC2626', 'Saturday', 'Lawn'),
        found('Sun hat', '👒', '#EAB308', 'Saturday', 'Café', 1),
        found('Reading glasses', '👓', '#334155', 'Saturday', 'Changing room 2'),
        found('Headphones', '🎧', '#0EA5E9', 'Saturday', 'Pool', 1),
        found('Small purse', '👛', '#DB2777', 'Sunday', 'Café'),
        found('Teddy bear', '🧸', '#B45309', 'Sunday', 'Lawn'),
        found('Blue goggles', '🥽', '#2563EB', 'Sunday', 'Pool'),
        found('Phone charger', '🔌', '#16A34A', 'Sunday', 'Café'),
      ],
    },
    people: [
      {
        name: 'Nora',
        who: 'Nora, in the morning',
        job: 'Somebody calls: blue goggles, lost on Sunday. Find them, and put the name on them: Lena.',
        did: /page Blue goggles\|(form\|)?did Put a name on it/,
        undone: 'You never put the name on the goggles, so you couldn’t know.',
        walk: [{ tap: 'Blue goggles' }, { tap: 'Put a name on it' }, { type: 'Lena', into: 'Whose is it?' }, { tap: 'Save' }],
        proof: { see: 'For Lena' },
        says: [
          'The heading is cut off in the middle.',
          'The newest things are at the bottom of the list.',
          'It looks like a form from the tax office.',
          'After saving I have to go back to the list by myself.',
        ],
        fine: ['After half a minute Lena’s name was on the goggles. What’s ugly goes on the list.', 'It goes on the list. Nora can do the whole job with version 1, but now a day passes first, and until then it’s all on paper.'],
        leaves: one('Blue goggles', { who: 'Lena' }),
      },
      {
        name: 'Ben',
        who: 'Ben, in the evening',
        job: 'Somebody brings a wet jacket from changing room 2. Write it down. Then the owner calls and asks where it was found, so look it up on its page.',
        did: /new\|.*page new/,
        undone: 'You haven’t opened the page of the jacket.',
        walk: [{ tap: 'New' }, { type: 'Wet jacket', into: 'What is it?' }, { tap: 'Changing room 2' }, { tap: 'Save' }, { tap: 'Wet jacket' }],
        proof: { see: 'Where Changing room 2' },
        says: [
          'The page of the jacket doesn’t say where it was found.',
          'The jacket is at the very bottom of the list, although it’s new.',
          'There is no photo of the jacket, only a gray box.',
          'All the buttons in the form have the same gray color.',
        ],
        stops: 'The page of something new doesn’t say where it was found.',
        harm: 'The owner calls, and nobody can say where the jacket was found. Ben had put it in, but its page doesn’t show it.',
        wrong: bad({ unseen: 'where' }),
        leaves: app => ({ ...app, things: [...app.things, { name: 'Wet jacket', tint: '#94A3B8', day: 'today', where: 'Changing room 2' }] }),
        message: {
          tested: [
            ['As Ben I wrote down a new jacket with its place, saved it, and opened its page.'],
            ['As Ben I opened the pages of a few things and compared them.', 'It opened the backpack and the keys. Their pages say where they were found, so it saw no mistake.'],
            ['I went through the whole app as Ben, every page and every button, from the first screen to the last.', 'It went through the app too, with the things that were there. All of it was fine, so it saw no mistake.'],
          ],
          broke: [
            ['The page says “today”, but not where the jacket was found.'],
            ['The app doesn’t save where something was found.', 'That was a guess, and it had been saved all the time. The agent built saving from scratch, and everything from last week is gone.', only(t => t.day === 'today')],
            ['The page of the jacket isn’t complete.', 'So it filled the page up, with size, brand and material. Nobody knows them.', fill([['size', 'Size'], ['brand', 'Brand'], ['stuff', 'Material']], 'unknown')],
          ],
          next: [
            ['Show the place there, like with the other things. Leave the rest as it is.'],
            ['Show the place there, and tidy up what you see on the way.', 'On the way it saw the search, and tidied it away.', set({ search: '' })],
            ['Show the place everywhere it could help. Leave the rest as it is.', 'Now it’s also in the list, for every single thing. Far fewer of them fit on the screen.', set({ full: [['day', 'Found'], ['where', 'Where']] })],
          ],
          done: 'The page says it now: changing room 2. Nothing else has changed.',
        },
      },
      {
        name: 'Ida',
        who: 'Ida, after lunch',
        job: 'Somebody comes for the red backpack. Hand it over. After that nobody should look for it on the shelf any more.',
        did: /page Red backpack\|did Picked up\|.*list/,
        undone: 'You haven’t handed the backpack over and gone back to the list.',
        walk: [{ tap: 'Red backpack' }, { tap: 'Picked up' }, { tap: 'Back to the list' }],
        proof: { see: 'Red backpack picked up' },
        says: [
          'The backpack is gone, and the list still says “here”.',
          '“Picked up” looks just like every other button.',
          'The backpack is in the middle of the list, so I had to look for it.',
          'It could say thank you when something finds its owner.',
        ],
        stops: 'What has been picked up is still “here” in the list.',
        harm: 'The list still says “here”. In the evening two people look for the backpack on the shelf, and it’s long gone.',
        wrong: bad({ stale: true }),
        leaves: one('Red backpack', { state: 1 }),
        message: {
          tested: [
            ['As Ida I opened the red backpack, tapped “Picked up”, and went back to the list.'],
            ['As Ida I opened the red backpack and tapped “Picked up”.', 'It did just that. The page said “picked up”, so all was fine. It didn’t go back to the list.'],
            ['As Ida I opened the app and looked for what has been picked up.', 'It opened the app too. After a new start the list is right, so it saw no mistake.'],
          ],
          broke: [
            ['There the backpack is still “here”.'],
            ['The button “Picked up” doesn’t work.', 'That was a guess, and the button had worked. The new one deletes the backpack, so nobody can see that it was ever here.', act('Picked up', { drops: true })],
            ['The list can’t be trusted.', 'So it checked the whole list, and put it in order from A to Z. The days are all mixed up now.', set({ sort: 'name' })],
          ],
          next: [
            ['After “Picked up” the list should say so too.'],
            ['The list should always be up to date. Leave the rest as it is.', 'It loads the list again every three seconds, and each time it jumps back to the top.', set({ jump: true })],
            ['Make sure that nothing like this can happen again.', 'Now it asks “Are you sure?” each time somebody changes something.', ASKS],
          ],
          done: 'The list says “picked up” now, right after the tap. Nothing else has changed.',
        },
      },
    ],
    chat: {
      who: 'Nora',
      says: 'It works. But when there’s a line at the desk, I’m too slow with it.',
      knows: ['The app is called Lost & Found. It belongs to a swimming pool.', 'Nora, Ben and Ida work with it, on the tablet at the desk.', 'There is a list, a page for each thing, and a form.'],
      notes: [
        { text: 'Nora reads the list standing, one step away from the tablet.', from: 'Nora, this morning', need: true, with: ['The text is bigger, because Nora stands one step away.', BIG], without: ['It couldn’t know how far away Nora stands. It made the text smaller, so that more fits.', SMALL] },
        { text: 'All signs at the pool are white on dark green. The app should match.', from: 'yesterday’s chat', need: true, with: ['The colors are the ones from the signs.', theme({ '--bg': '#F5F9F6', '--ink': '#13231C', '--dim': '#5B6B63', '--line': '#D3DFD8', '--bar': '#14493A', '--barink': '#FFFFFF', '--key': '#DCE9E1', '--keyink': '#14493A', '--mark': '#14493A', '--markink': '#FFFFFF' })], without: ['Nobody told it about the signs, so it took purple.', PURPLE] },
        { text: 'The search stays on top. Ben can’t work without it.', from: 'yesterday’s chat', need: true, with: ['The search is where Ben needs it.'], without: ['It wanted more room for the list, and put the search into a menu.', set({ search: 'menu' })] },
        { text: 'How we repaired the page of the jacket, all 14 messages.', from: 'yesterday’s chat', with: ['It read all 14 messages and repaired the page once more. Now the place is on it twice.', facts(list => [...list, ['where', 'Place']])] },
        { text: 'The app is called Lost & Found, and it’s for a swimming pool.', from: 'your first message', known: true, with: ['It knew that already.'] },
        { text: 'An idea: a map of the pool, with a pin for each thing.', from: 'last week, before you dropped it', with: ['You had dropped the map, and it built it. The list begins below it now.', set({ idea: ['Map of the pool', MAP] })] },
      ],
    },
    looks: [
      {
        says: 'I read the day first, every time. But what I’m looking for is the thing.',
        ways: [
          ['In each row the thing is the biggest text. The day stands below it, small and gray.', 'The thing comes first now, and the day is still there for those who need it.', look('names')],
          ['The day isn’t so important. Make the rows clearer, so that the list looks like a good app.', 'You left the how open, so it took the day out. “Lost on Sunday?” Nobody can tell any more.', set({ lead: '' })],
          ['Make everything bigger, so that I can read it from here.', 'You said how, but not what’s missing. Everything is bigger, the day is still in front, and only a few rows fit on the screen.', look('huge')],
        ],
      },
      {
        says: 'And twice I’ve walked to the shelf for something that had been picked up.',
        ways: [
          ['What has been picked up goes to the end of the list, in gray.', 'What’s here is on top now. The rest is still there if somebody asks.', set({ last: 1 })],
          ['Show more clearly what has been picked up, so that nobody can overlook it any more.', 'You left the how open. Now it’s the loudest thing in the list, and it still stands between the others.', look('shout')],
          ['What has been picked up doesn’t have to be there any more.', 'It deleted all of it. An hour later somebody asks who came for the red backpack.', only(t => t.state !== 1)],
        ],
      },
    ],
  },

  /* ---------- a bike shop ---------- */
  {
    about: 'a list of repairs for a bike shop',
    app: {
      ...NONE,
      name: 'Repairs',
      title: 'Repairs at the Bicycle Shop on Old Station Street',
      states: ['waiting', 'ready', 'picked up'],
      lead: 'due',
      facts: [['due', 'Due'], ['who', 'Owner'], ['phone', 'Phone'], ['price', 'Price']],
      add: { title: 'A new repair', fields: [['name', 'What kind of bike?'], ['who', 'Whose is it?'], ['phone', 'Phone number'], ['due', 'When is it due?', ['today', 'Saturday', 'Monday', 'Tuesday']]], set: { price: '$0', todo: ['Have a look'], tint: '#94A3B8', pic: BIKE } },
      acts: [
        { name: 'It’s ready', to: 1, at: 0 },
        { name: 'Picked up', to: 2, at: 1 },
        { name: 'Not ready yet', to: 0, at: 1 },
      ],
      things: [
        bike('Folding bike', '#64748B', 'Thursday', 'Mr. Kim', '555 0181', '$35', ['Tire'], [0], 2),
        bike('Black mountain bike', '#1F2937', 'Monday', 'Ms. Silva', '555 0117', '$120', ['Gears', 'Chain']),
        bike('Red city bike', '#DC2626', 'today', 'Mr. Brandt', '555 0142', '$45', ['Light'], [0], 1),
        bike('Blue city bike', '#2563EB', 'Saturday', 'Mr. Okafor', '+44 20 7946 0958', '$80', ['Front wheel', 'Bell'], [1]),
        bike('White e-bike', '#CBD5E1', 'Tuesday', 'Ms. Haddad', '555 0128', '$150', ['Battery', 'Lock']),
        bike('Kid’s bike', '#F59E0B', 'today', 'Ms. Chen', '555 0163', '$20', ['Training wheels'], [0], 1),
        bike('Red racing bike', '#DC2626', 'Monday', 'Ms. Novak', '555 0136', '$95', ['Handlebar', 'Gears'], [0]),
        bike('Yellow tandem', '#EAB308', 'Thursday', 'Mr. Rossi', '555 0109', '$70', ['Chain'], [0], 2),
        bike('Green bike', '#16A34A', 'today', 'Mr. Costa', '555 0175', '$60', ['Brakes', 'Chain', 'Light']),
        bike('Cargo bike', '#92400E', 'Saturday', 'Ms. Moreau', '555 0159', '$140', ['Brakes', 'Kickstand']),
        bike('Purple BMX', '#7C3AED', 'Tuesday', 'Mr. Diaz', '555 0194', '$30', ['Pedals']),
        bike('Gray city bike', '#94A3B8', 'today', 'Ms. Berg', '555 0151', '$25', ['Bell']),
      ],
    },
    people: [
      {
        name: 'Mara',
        who: 'Mara, at the counter',
        job: 'The front wheel of the blue bike costs more than we said. Call the owner before anybody goes on with it.',
        did: /page Blue city bike/,
        undone: 'You haven’t opened the page of the blue bike.',
        walk: [{ tap: 'Blue city bike' }],
        proof: { see: '+44 20 7946 0958' },
        says: [
          'The phone number on the page is cut off.',
          'The heading above the list is cut off.',
          'All the bikes have the same picture.',
          'The blue bike is somewhere in the list, so I had to look for it.',
        ],
        stops: 'A long phone number is cut off.',
        harm: 'Half a phone number is no phone number. Nobody calls Mr. Okafor, and on Saturday the bill is higher than expected.',
        wrong: bad({ cut: 'phone' }),
        message: {
          tested: [
            ['As Mara I opened the blue bike, because I had to call the owner.'],
            ['As Mara I opened a bike, because I had to call the owner.', 'It opened the red one. That number is short, and all of it was there. So it saw no mistake.'],
            ['As Mara I clicked through the pages for a while, and looked closely at each one.', 'It clicked through a few pages too. All the numbers there were short, so it saw no mistake.'],
          ],
          broke: [
            ['The number stops after “+44 20 79”.'],
            ['The number was saved wrong.', 'That was a guess, and the number was right. The agent deleted all the numbers, so that you can type them in again.', each(t => ({ ...t, phone: 'missing' }))],
            ['I can’t call anybody.', 'So it built a button that calls. The computer at the counter can’t call anybody.', app => ({ ...app, acts: [...app.acts, { name: 'Call', says: 'This computer can’t make calls.' }] })],
          ],
          next: [
            ['Show the whole number, on two lines if it has to be.'],
            ['Make more room for the number.', 'It made room for it: the price is gone.', without('price')],
            ['Show the whole number where everybody sees it. Leave the rest as it is.', 'Now all the phone numbers are in the list, for everybody who stands at the counter.', set({ full: [['who', 'Owner'], ['phone', 'Phone']] })],
          ],
          done: 'The whole number is there: +44 20 7946 0958. Nothing else has changed.',
        },
      },
      {
        name: 'Jo',
        who: 'Jo, on a busy day',
        job: 'Somebody comes for the red city bike. Is it ready, and what does it cost? Then hand it over, so that it’s off the list of bikes in the shop.',
        did: /page Red city bike\|did Picked up/,
        undone: 'You never handed the bike over, so you couldn’t know.',
        walk: [{ tap: 'Red city bike' }, { tap: 'Picked up' }, { tap: 'Back to the list' }],
        proof: { see: 'Red city bike picked up' },
        says: [
          '“Ready” looks just like “waiting”.',
          'The heading is cut off in the middle of the street.',
          'There are two red bikes, so I had to read both lines.',
          'It’s all gray. Our shop is black and yellow.',
        ],
        fine: ['The bike was ready, it cost $45, and it’s gone. What’s ugly goes on the list.', 'It goes on the list. Jo can do the whole job with version 1, but now a day passes first, and until then it’s all on paper.'],
        leaves: one('Red city bike', { state: 2 }),
      },
      {
        name: 'Pit',
        who: 'Pit, in the workshop',
        job: 'The brakes of the green bike are done, so tick them off. Then you look at another bike, and after that you open the green one again: what’s left to do?',
        did: /page Green bike\|tick\|.*list\|.*page Green bike/,
        undone: 'You haven’t left the green bike and come back to it.',
        walk: [{ tap: 'Green bike' }, { tap: 'Brakes' }, { tap: 'Back to the list' }, { tap: 'Green bike' }],
        proof: { see: '✓ Brakes' },
        says: [
          'I had ticked off the brakes, and now the tick is gone.',
          'The boxes are small, and my gloves are oily.',
          'The bikes for today are mixed up with all the others.',
          'It doesn’t say how long something takes.',
        ],
        stops: 'A tick is gone when you come back.',
        harm: 'After the break the brakes aren’t ticked any more. Pit does them a second time.',
        wrong: bad({ forget: true }),
        leaves: one('Green bike', { done: [0] }),
        message: {
          tested: [
            ['As Pit I ticked off the brakes of the green bike, went to the list, and opened it again.'],
            ['As Pit I opened the green bike and ticked off the brakes.', 'It did just that. The tick was there, so it saw no mistake. It never left the page.'],
            ['As Pit I worked with the green bike all morning, in the workshop, with my gloves on and no break.', 'It couldn’t do that, so it opened the green bike and looked at it. All was in its place.'],
          ],
          broke: [
            ['The tick was gone.'],
            ['Ticks don’t work.', 'That was a guess, and ticking had worked. With the new ticks you can’t take one back any more.', set({ stuck: true })],
            ['The app forgets everything.', 'So now it writes down everything that anybody does, and shows it under each page.', set({ log: true })],
          ],
          next: [
            ['A tick stays until somebody takes it away. Leave the rest as it is.'],
            ['Ticks should stay, and what’s done should be out of the way.', 'What’s ticked off disappears. When the bike gets picked up, nobody can say what was done to it.', set({ hides: true })],
            ['Make sure that no tick ever gets lost. Leave the rest as it is.', 'Now it asks “Are you sure?” at every single tick.', ASKS],
          ],
          done: 'The tick is still there when Pit comes back. Nothing else has changed.',
        },
      },
    ],
    chat: {
      who: 'Jo',
      says: 'It works. But today ten people stood at the counter, and I was too slow with it.',
      knows: ['The app is called Repairs. It belongs to a bike shop.', 'Mara, Jo and Pit work with it, on the computer at the counter.', 'There is a list, a page for each bike, and a form.'],
      notes: [
        { text: 'Jo turns the screen around, so people read it across the counter.', from: 'Jo, this morning', need: true, with: ['The text is bigger, because people read it across the counter.', BIG], without: ['It couldn’t know who else reads it. It made the text smaller, so that more fits.', SMALL] },
        { text: 'The shop is black and yellow, from the door to the bill.', from: 'yesterday’s chat', need: true, with: ['It has the colors of the shop.', theme({ '--bg': '#FFFFFF', '--ink': '#151515', '--dim': '#66635A', '--line': '#E2DFD2', '--bar': '#151515', '--barink': '#FFD400', '--key': '#FFE457', '--keyink': '#151515', '--mark': '#151515', '--markink': '#FFD400' })], without: ['Nobody told it about the shop, so it took purple.', PURPLE] },
        { text: 'The oldest repair stays on top. Pit works down the list.', from: 'yesterday’s chat', need: true, with: ['The oldest repair is still on top.'], without: ['It put the list in order from A to Z. Pit starts with the wrong bike now.', set({ sort: 'name' })] },
        { text: 'How we got the whole phone number onto the page, all 11 messages.', from: 'yesterday’s chat', with: ['It read all 11 messages and repaired the page once more. Now the number is on it twice.', facts(list => [...list, ['phone', 'Number']])] },
        { text: 'It’s a list of repairs, with a page for each bike.', from: 'your first message', known: true, with: ['It knew that already.'] },
        { text: 'An idea: people book a time for their bike by themselves.', from: 'last week, before you dropped it', with: ['You had dropped the booking, and it built it. The list begins below it now.', set({ idea: ['Book a time', CALENDAR] })] },
      ],
    },
    looks: [
      {
        says: 'Everybody asks me: is it ready? I have to search each row for that word.',
        ways: [
          ['“Ready” is the strongest thing in the row, black on yellow. The rest stays as it is.', 'Jo looks up once and sees which ones are ready.', look('strong')],
          ['Give every state a color of its own, so that people see the difference.', 'You said how, but not what’s missing. Now everything shines, and “ready” is one color of three.', look('colors')],
          ['Make the list clearer and more modern, so that it looks good when people see it.', 'You left open what’s missing. It put a frame around each row, and “ready” is as small as before.', look('boxes')],
        ],
      },
      {
        says: 'And the bikes for today are somewhere between all the others.',
        ways: [
          ['First the bikes for today, under the heading “Today”. Below them all the others.', 'Today’s bikes are on top now, and Pit still finds the rest below.', set({ group: ['due', 'today', 'Today', 'All the others'] })],
          ['Sort the list better, so that it makes sense for everybody who works with it.', 'You left the how open. It sorted the bikes by price.', set({ sort: 'price' })],
          ['Show only what I need today.', 'The others are gone from the list. At noon somebody asks about the cargo bike, and Jo can’t find it.', only(t => t.due === 'today')],
        ],
      },
    ],
  },

  /* ---------- a theater ---------- */
  {
    about: 'the wardrobe of a theater group',
    app: {
      ...NONE,
      name: 'Wardrobe',
      title: 'Wardrobe of the Amateur Theater Group at the Old Mill',
      states: ['free', 'lent'],
      lead: 'rail',
      facts: [['rail', 'Where'], ['size', 'Size'], ['who', 'With'], ['until', 'Until'], ['note', 'Note']],
      add: { title: 'A new costume', fields: [['name', 'What is it?'], ['size', 'Which size?', ['S', 'M', 'L', 'one size']], ['rail', 'Where does it hang?', ['Rail 1', 'Rail 2', 'Rail 3', 'Rail 4', 'Rail 5']]], set: {} },
      acts: [
        { name: 'Lend it', fields: [['who', 'Who gets it?'], ['until', 'Until when?', ['Friday', 'Saturday', 'Sunday', 'Monday']]], at: 0, to: 1 },
        { name: 'It’s back', at: 1, to: 0, clear: ['who', 'until'] },
        { name: 'Write a note', fields: [['note', 'What should the next one know?']] },
      ],
      things: [
        costume('Black mask', '🎭', '#334155', 1, 'one size'),
        costume('Straw hat', '👒', '#EAB308', 4, 'M'),
        costume('Crown', '👑', '#D4A017', 1, 'M', { note: 'One stone is missing' }),
        costume('Top hat', '🎩', '#1F2937', 4, 'L', { state: 1, who: 'Mila', until: 'Sunday' }),
        costume('Sailor shirt', '👕', '#2563EB', 2, 'M', { state: 1, who: 'Carla', until: 'Monday' }),
        costume('King’s robe', '👘', '#7C3AED', 3, 'L', { state: 1, who: 'Paul', until: 'Friday' }),
        costume('Red scarf', '🧣', '#DC2626', 2, 'one size'),
        costume('Long boots', '👢', '#78350F', 5, 'M', { note: 'The left heel is loose' }),
        costume('Ball gown', '👗', '#DB2777', 3, 'S'),
        costume('Bowler hat', '🎩', '#57534E', 4, 'L'),
        costume('Fairy wings', '🦋', '#06B6D4', 5, 'one size', { state: 1, who: 'Noor', until: 'Sunday' }),
        costume('Pirate coat', '🧥', '#92400E', 3, 'L'),
      ],
    },
    people: [
      {
        name: 'Vera',
        who: 'Vera, before the show',
        job: 'Jonas borrows the red scarf until Saturday. Write it down, and then tell Jonas the day that its page says.',
        did: /page Red scarf\|(form\|)?did Lend it/,
        undone: 'You haven’t lent the scarf to Jonas.',
        walk: [{ tap: 'Red scarf' }, { tap: 'Lend it' }, { type: 'Jonas', into: 'Who gets it?' }, { tap: 'Saturday' }, { tap: 'Save' }],
        proof: { see: 'Until Saturday' },
        says: [
          'I chose Saturday, and the page says Friday.',
          'There are only four days to choose from.',
          'There is no photo of the scarf, only a symbol.',
          'The heading is cut off in the middle.',
        ],
        stops: 'The page says one day before the one that was chosen.',
        harm: 'The page says Friday. Jonas brings the scarf back a day early, and goes on stage without it.',
        wrong: bad({ early: 'until' }),
        leaves: one('Red scarf', { state: 1, who: 'Jonas', until: 'Saturday' }),
        message: {
          tested: [
            ['As Vera I lent the red scarf to Jonas until Saturday, and read its page.'],
            ['As Vera I read the pages of what is lent already.', 'It read them too. The top hat said “until Sunday”, as it should, so it saw no mistake.'],
            ['As Vera I lent something to somebody, and read its page.', 'It did the same. The page said who has it, so all was fine. It didn’t look at the day.'],
          ],
          broke: [
            ['I had chosen Saturday. The page says Friday.'],
            ['The app’s calendar is wrong.', 'That was a guess, and the calendar was right. The agent moved it by one day, and now all the other days are wrong.', each(t => (t.until ? { ...t, until: DAYS[(DAYS.indexOf(t.until) + 1) % 7] } : t))],
            ['The day isn’t right.', 'It couldn’t tell which day would be right, so it took the day off the page.', without('until')],
          ],
          next: [
            ['The page should say the day that I choose. Leave the rest as it is.'],
            ['Nobody should be able to miss the right day. Leave the rest as it is.', 'Nobody can miss it now. It’s bigger than everything else on the page, even the name of the scarf.', look('giant')],
            ['The page should say the right day, and remind people in time.', 'So it built reminders. Everybody who has a costume got three of them at once.', all(facts(list => [...list, ['sent', 'Reminders']]), each(t => (t.state ? { ...t, sent: '3 sent today' } : t)), act('Lend it', { set: { sent: '3 sent today' } }))],
          ],
          done: 'The page says Saturday now, like Vera did. Nothing else has changed.',
        },
      },
      {
        name: 'Ugo',
        who: 'Ugo, after the show',
        job: 'The king’s robe comes back with a torn sleeve. Write that on it first, and then tap “It’s back”. Whoever wants it next has to know about the sleeve.',
        did: /did Write a note\|.*did It’s back/,
        undone: 'You haven’t written the note and then taken the robe back.',
        walk: [{ tap: 'King’s robe' }, { tap: 'Write a note' }, { type: 'Torn sleeve', into: 'What should the next one know?' }, { tap: 'Save' }, { tap: 'It’s back' }],
        proof: { see: 'Torn sleeve' },
        says: [
          'After “It’s back” the note about the sleeve is gone.',
          'The robe is in the middle of the list, so I had to look for it.',
          'The buttons on the page all look the same.',
          'It’s all gray. A theater should have more color.',
        ],
        stops: 'When something comes back, its note is gone.',
        harm: 'The note is gone. On Sunday the king puts his arm through the hole, in front of 200 people.',
        wrong: act('It’s back', { clear: ['who', 'until', 'note'] }),
        leaves: one('King’s robe', { state: 0, who: '', until: '', note: 'Torn sleeve' }),
        message: {
          tested: [
            ['As Ugo I wrote “torn sleeve” on the robe, tapped “It’s back”, and read its page.'],
            ['As Ugo I opened the robe, wrote “torn sleeve” on it, saved that, and read its page once more.', 'It did just that, and the note was there. It never tapped “It’s back”.'],
            ['As Ugo I tapped “It’s back” on the robe, and read its page.', 'It did just that. The robe was free, as it should be. It hadn’t written a note before.'],
          ],
          broke: [
            ['The note was gone.'],
            ['The app doesn’t save notes.', 'That was a guess, and notes had been saved. The agent built them from scratch, and all the old ones are gone.', each(t => ({ ...t, note: '' }))],
            ['“It’s back” deletes too much.', 'So now it deletes nothing. The robe is back, and its page still says: with Paul, until Friday.', act('It’s back', { clear: [] })],
          ],
          next: [
            ['When something comes back, its note stays.'],
            ['Notes should stay, and everybody should see them right away.', 'All the notes are in the list now, with everything else that’s on the pages. Far fewer costumes fit on the screen.', set({ full: [['size', 'Size'], ['who', 'With'], ['until', 'Until'], ['note', 'Note']] })],
            ['Notes should stay, whatever happens. Leave the rest as it is.', 'Now nobody can change a note. “Torn sleeve” will still be there when the sleeve has long been mended.', act('Write a note', { unless: 'note' })],
          ],
          done: 'The robe is back, and its page still says “Torn sleeve”. Nothing else has changed.',
        },
      },
      {
        name: 'Luis',
        who: 'Luis, during the show',
        job: 'Act two needs a hat in size L that’s free. Find one, and write “act two” on it, so that nobody takes it.',
        did: /page Bowler hat\|(form\|)?did Write a note/,
        undone: 'You never wrote on the bowler hat, so you couldn’t know.',
        walk: [{ type: 'hat', into: 'Search' }, { tap: 'Bowler hat' }, { tap: 'Write a note' }, { type: 'Act two', into: 'What should the next one know?' }, { tap: 'Save' }],
        proof: { see: 'Note Act two' },
        says: [
          'The size isn’t in the list, so I had to open several pages.',
          'Free and lent are all mixed up in the list.',
          'The pictures in the list are tiny.',
          'The heading is cut off in the middle.',
        ],
        fine: ['It was the bowler hat, and the note is on it. What’s slow goes on the list.', 'It goes on the list. Luis can do the whole job with version 1, but now a day passes first, and until then it’s all on paper.'],
        leaves: one('Bowler hat', { note: 'Act two' }),
      },
    ],
    chat: {
      who: 'Luis',
      says: 'It works. But during the show I stand behind the stage, and I’m too slow with it.',
      knows: ['The app is called Wardrobe. It belongs to a theater group.', 'Vera, Ugo and Luis work with it, on their phones.', 'There is a list, a page for each costume, and notes.'],
      notes: [
        { text: 'Behind the stage it’s dark. People in the hall can see a bright screen.', from: 'Luis, this morning', need: true, with: ['It’s dark now, like the place where Luis stands.', theme({ '--bg': '#14111A', '--ink': '#EFE9F4', '--dim': '#A59DB1', '--line': '#2F2939', '--bar': '#241D2F', '--barink': '#EFE9F4', '--key': '#3A3148', '--keyink': '#EFE9F4', '--mark': '#EFE9F4', '--markink': '#14111A' })], without: ['It couldn’t know about the dark. It made everything bright and purple, and the hall sees Luis’s face in act one.', PURPLE] },
        { text: 'Luis has one hand free, and only a second to look.', from: 'Luis, this morning', need: true, with: ['Everything is bigger, because Luis has only a second to look.', BIG], without: ['It couldn’t know about the one hand. It made the text smaller, so that more fits.', SMALL] },
        { text: 'The rail stays in every row. That’s where Luis has to run.', from: 'yesterday’s chat', need: true, with: ['Every row still says which rail it is.'], without: ['It took the rail out of the list. It thought that the page is enough.', set({ lead: '' })] },
        { text: 'How we got the right day onto the page, all 9 messages.', from: 'yesterday’s chat', with: ['It read all 9 messages and repaired the page once more. Now the day is on it twice.', facts(list => [...list, ['until', 'Back on']])] },
        { text: 'Vera, Ugo and Luis use the app on their phones.', from: 'your first message', known: true, with: ['It knew that already.'] },
        { text: 'An idea: a wall with photos of everybody in costume.', from: 'last week, before you dropped it', with: ['You had dropped the photos, and it built them. The list begins below them now.', set({ idea: ['Photo wall', FACES] })] },
      ],
    },
    looks: [
      {
        says: 'I need what’s free, and I have to read each row to its very end.',
        ways: [
          ['What’s free comes first. What’s lent stands below it, in gray.', 'Luis looks at the top of the list, and that’s it. The rest is still there if somebody asks.', set({ last: 1 })],
          ['Make it easier to see what’s free, for me and for everybody else.', 'You left the how open. It put a small green dot behind it. The rows are where they were.', look('dots')],
          ['What’s lent doesn’t have to be in the list.', 'It deleted all of it. After the show Vera asks who has the top hat, and nobody can tell.', only(t => t.state !== 1)],
        ],
      },
      {
        says: 'And then I run back with a hat, and it’s too small.',
        ways: [
          ['Each row shows the size, right behind the name and just as big.', 'Luis sees the size before running.', all(set({ tail: 'size' }), look('sizes'))],
          ['Put everything into the list that’s on the page.', 'You said how, but not what’s missing. Each row has up to five lines now, and the size is one of them.', set({ full: [['rail', 'Where'], ['size', 'Size'], ['who', 'With'], ['until', 'Until'], ['note', 'Note']] })],
          ['Make everything bigger, so that I can read it while I run.', 'You said how, but not what’s missing. Everything is bigger, and the size still isn’t there.', look('huge')],
        ],
      },
    ],
  },
];

/** The app with the mistakes of these people in it, and with what everybody before `n` has left behind. */
export const appFor = (it, n, broken = it.people) => all(...it.people.slice(0, n).map(p => p.leaves), ...broken.map(p => p.wrong))(it.app);
export { smallApp };
