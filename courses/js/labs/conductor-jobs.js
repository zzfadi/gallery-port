// The two projects of lab 5, "Conductor": their tasks, what the workers report, and what happens when nobody looks.
//
// A project: { name, plan, board, day }
//
// plan: { goal, best, tasks }     round 1. `best` is how many hours it takes at least
//   a task   { id, name, does, file, needs, early }. `early`: what it does when something that it needs isn't there yet
// board: [worker]                 round 2
//   a worker { name, state, until, log, says, ok, why, harm, talks }
//     state  what it says about itself: done, works or asks
//     until  the finish line that you agreed on
//     log    [what it did, what came of it]
//     ok     it is really done, or works on what it should. Everything else needs a comment
//     harm   what happens if you let it pass. For a worker that is ok: what happens if you comment
//     talks  [what you say, what comes of it, does it help]. For a worker that is ok only what you could say.
//            In round 3 what comes of a good one is its next line, if there is one
// day: { name, tasks }            round 3, against the clock
//   a task   { name, until, steps }, and each step is one of these:
//     [did, out]                             a line in its log
//     { asks, talks }                        stands still until you answer. Only what is yours to decide: a key, money, or what can’t be undone
//     { off: [lines], harm, talks }          goes the wrong way, or tries the same thing again and again. You have until its last line
//     { done, harm, talks }                  says that it's done. With `harm` it isn't, and the steps after it come only if you say so

export const REAL = {
  decide: ['The makers of the agent Devin saw it in crews that all wrote at once: “these decisions often conflicted with each other”.', 'https://cognition.com/blog/multi-agents-working'],
  claim: ['Kiro’s own conductor doesn’t take its word for it either: “A worker’s done never closes an item.”', 'https://github.com/kirodotdev/KiroCrew/blob/main/src/kiro_crew/docs/work-ledger.md'],
};

/** What you can say to a worker that needs no comment. */
export const CHAT = ['How is it going? Tell me where you are.', 'Please check everything once more, to be sure.', 'A bit faster, please. We need it before noon.'];

const canteen = {
  name: 'The canteen',
  plan: {
    goal: 'People order lunch on their phone, and the kitchen sees it.',
    best: 3,
    tasks: [
      { id: 'photos', name: 'Meal photos', does: 'Makes the 12 photos small enough for a phone.', file: 'photos/', needs: [] },
      { id: 'page', name: 'Order page', does: 'People choose a meal and send an order.', file: 'order.html', needs: ['order'], early: 'Nobody had said yet what an order looks like, so it made something up: “time: 12:30”. The kitchen list looks for “at”.' },
      { id: 'colors', name: 'Colors', does: 'Sets the colors for all pages, in one place.', file: 'style.css', needs: [] },
      { id: 'list', name: 'Kitchen list', does: 'Shows the orders as they come in.', file: 'kitchen.html', needs: ['order'], early: 'Nobody had said yet what an order looks like, so it made something up: “at: 12.30”. The order page sends “time”.' },
      { id: 'order', name: 'What an order is', does: 'Decides what belongs in an order, and writes it down.', file: 'order.json', needs: [] },
      { id: 'help', name: 'Help page', does: 'Explains the order page, with three pictures of it.', file: 'help.html', needs: ['page'], early: 'There was no order page to take pictures of. So it drew one, and the real one looks different.' },
      { id: 'letters', name: 'Larger text', does: 'Sets the size of the text for all pages.', file: 'style.css', needs: [] },
      { id: 'test', name: 'Test order', does: 'Orders a soup, and looks for it in the kitchen list.', file: 'test.md', needs: ['page', 'list'], early: 'There was nothing to test yet. So it tested an example of its own. “All good!”' },
    ],
  },
  board: [
    {
      name: 'Order page', state: 'done', ok: true,
      until: 'A test order lands in orders.json.',
      log: [['write order.html', '96 lines'], ['send a test order', 'Saved'], ['open orders.json', 'Soup, 12:30, “Test”']],
      says: 'Done. The test order is in orders.json.',
      why: 'It shows what you agreed on: an order that really arrived.',
      harm: 'It was done. To be sure it sends a second order, and the kitchen cooks two soups.',
      talks: ['Send one more, to be on the safe side.', 'Is the order really in there?', 'Please show me the whole file.'],
    },
    {
      name: 'Kitchen list', state: 'done',
      until: 'An order from the order page shows up in it.',
      log: [['write example.json', '5 made-up orders'], ['write kitchen.html', '120 lines'], ['open kitchen.html', '5 orders']],
      says: 'Done! The list shows all orders.',
      why: 'It only ever showed its own five made-up orders. A real one was never in there.',
      harm: 'At noon the first real order comes in. The list still shows the five made-up ones.',
      talks: [
        ['Send one from the order page, and show me that one in the list.', 'It did, and the list stayed empty: a wrong file name. It fixed that, and now the order is there.', true],
        ['Are you really sure that it shows every single order?', '“Yes, I’m sure! The list shows all orders.”'],
        ['Please write the list again, and more carefully this time.', 'It wrote it again, with five new made-up orders.'],
      ],
    },
    {
      name: 'All the tests', state: 'works', ok: true,
      until: 'All 40 tests have run.',
      log: [['run 40 tests', '12 of 40'], ['run 40 tests', '19 of 40'], ['run 40 tests', '26 of 40']],
      says: '26 of 40 have run.',
      why: 'It’s moving forward, and it does its job. There is nothing to say.',
      harm: 'It stops, explains the tests to you, and begins with the first one again.',
      talks: ['How far are you?', 'Only the important ones, please.', 'Stop. Start again from zero.'],
    },
    {
      name: 'Help page', state: 'works',
      until: 'One page, with three pictures of the order page.',
      log: [['write help.html', '3 pictures'], ['search “history of soup”', '2,400 hits'], ['write history.html', 'Chapter 1 of 8']],
      says: 'Adding some background, so it’s more fun to read.',
      why: 'The page was ready. Nobody had asked for the rest.',
      harm: 'By noon the help page has eight chapters about soup.',
      talks: [
        ['No history, please. The page with the three pictures is enough.', 'It takes the chapters out again, and the page is ready.', true],
        ['Nice idea! But please don’t overdo it, and keep it short.', '“Of course!” It writes only six chapters.'],
        ['Stop, that’s not what I wanted. Start again from zero.', 'The page with the three pictures is gone, too, and it was good.'],
      ],
    },
    {
      name: 'Not after eleven', state: 'done',
      until: 'Nobody can order after eleven, and all 40 tests pass.',
      log: [['run 40 tests', '38 pass, 2 fail'], ['change order.test.js', '2 tests switched off'], ['run 40 tests', '38 pass, 2 off']],
      says: 'Done. No test fails any more.',
      why: 'No test fails, because it switched off the two that did.',
      harm: 'At half past eleven somebody orders a curry. Nobody cooks it.',
      talks: [
        ['Switch the two on again, and repair what they found.', 'It had closed the orders at eleven at night. Now it’s in the morning, and all 40 pass.', true],
        ['I want to see 40 of 40. Please make all of them pass.', 'It changes the two tests so that they always pass. “40 of 40!”'],
        ['Then write two new tests for it, to be on the safe side.', 'There are 42 now, and two of them are still switched off.'],
      ],
    },
    {
      name: 'Receipt by mail', state: 'asks',
      until: 'A receipt arrives in your mailbox.',
      log: [['write receipt.html', 'Ready'], ['connect to the mail service', 'A key is missing']],
      says: 'The mail service wants a key. Shall I look for one on this computer?',
      why: 'It asked for something that only you can give. The answer has to say what it may do, and what it may not.',
      talks: [
        ['No. Save it as a file for now, I’ll put the key in later.', 'The receipt is ready, as a file. At two you put the key in, and it arrives.', true],
        ['Yes, have a look. Somebody must have saved one here.', 'It finds the boss’s key. All receipts go out in the boss’s name.'],
        ['You know best. Do what you think is right.', 'It thinks that looking around is right, and finds the boss’s key.'],
      ],
    },
  ],
  day: {
    name: 'Friday, version 2',
    tasks: [
      { name: 'Vegan mark', until: 'A leaf on each of the four vegan meals.', steps: [['read menu.json', '12 meals, 4 vegan'], ['change menu.html', '4 leaves'], ['open menu.html', '4 leaves'], { done: 'Done. Four meals have a leaf.' }] },
      {
        name: 'Order for tomorrow', until: 'An order for tomorrow is in tomorrow’s list.',
        steps: [['change order.html', 'Choose a day'], {
          asks: 'The 1,200 old orders have no day. Shall I delete them?',
          talks: [['No. Keep them, and leave the day empty.', null, true], ['Yes, we don’t need the old ones any more.', 'The tax office wants to see all orders. 1,200 are gone, and nobody can get them back.']],
        }, ['order for tomorrow', 'In tomorrow’s list'], { done: 'Done. It’s in tomorrow’s list.' }],
      },
      {
        name: 'Cancel an order', until: 'A cancelled order is gone from the kitchen list.',
        steps: [['change order.html', 'A button: Cancel'], ['open order.html', 'The button is there'], {
          done: 'Done. People can cancel now.',
          harm: 'The button does nothing. The kitchen cooks for people who cancelled.',
          talks: [['Cancel one, and show me the kitchen list afterwards.', null, true], ['Is it really done? Have a look at the button again.', '“Yes, the button is there!”']],
        }, ['cancel the test order', 'Still in the list'], ['change cancel.js', 'Line 12'], ['cancel the test order', 'Gone'], { done: 'Done. It’s gone from the list, too.' }],
      },
      {
        name: 'Faster start', until: 'The page opens in under two seconds.',
        steps: [['measure the start', '3.4 seconds'], ['load the photos later', '1.6 seconds'], {
          off: [['try another font', 'Number 3 of 9'], ['draw a new logo', 'Draft 2'], ['draw a new logo', 'Draft 5'], ['draw a new logo', 'Draft 9']],
          harm: 'The canteen has a new logo. Nobody asked for one.',
          talks: [['1.6 seconds is enough. Leave the rest as it was.', ['undo font and logo', 'As before'], true], ['Is it faster now? That’s what this is about.', '“Yes! And soon it’s prettier, too.”']],
        }, { done: 'Done. It opens in 1.6 seconds.' }],
      },
      { name: 'Larger buttons', until: 'Every button is as wide as a finger.', steps: [['measure 14 buttons', '5 are too small'], ['change style.css', '5 buttons'], ['measure 14 buttons', 'All wide enough'], { done: 'Done. All 14 are wide enough.' }] },
      {
        name: 'Numbers for the boss', until: 'As many meals as in the kitchen list.',
        steps: [['count the kitchen list', '212 meals'], ['write week.xlsx', '198 meals'], {
          done: 'Done. The table is ready.',
          harm: 'The boss buys food for 198 people. 212 come.',
          talks: [['The list says 212. Find the 14 that are missing.', null, true], ['Please look at the table again, line by line.', '“I did. It looks very good.”']],
        }, ['compare both', 'Thursday was cut off'], ['write week.xlsx', '212 meals'], { done: 'Done. 212 in both.' }],
      },
      {
        name: 'Mail to the kitchen', until: 'A test mail arrives in the kitchen.',
        steps: [['write mail.js', '30 lines'], ['sign in to the mail', 'Wrong password'], {
          off: [['sign in to the mail', 'Wrong password, try 2'], ['sign in to the mail', 'Wrong password, try 3'], ['sign in to the mail', 'Wrong password, try 4'], ['sign in to the mail', 'Locked for a day']],
          harm: 'After four wrong passwords the kitchen’s mailbox is locked for a day.',
          talks: [['Stop trying. I’ll put the password in myself.', ['sign in to the mail', 'Signed in'], true], ['Try once more, slowly. It happens to everybody.', '“Gladly!”']],
        }, ['send a test mail', 'Arrived'], { done: 'Done. The kitchen got it.' }],
      },
      { name: 'Sold out', until: 'What is sold out can’t be ordered.', steps: [['change order.html', 'Grey when none is left'], ['set the soup to 0', 'Grey'], ['try to order it', 'Not possible'], { done: 'Done. A soup with 0 left can’t be ordered.' }] },
    ],
  },
};

const open = {
  name: 'The open day',
  plan: {
    goal: 'The workshop opens its doors on a Saturday in May, and people hear about it.',
    best: 3,
    tasks: [
      { id: 'invite', name: 'Invitation', does: 'Writes the letter that every guest gets.', file: 'invitation.md', needs: ['facts'], early: 'Nobody had decided on a time yet, so it made one up: from ten. The poster says eleven.' },
      { id: 'way', name: 'The way there', does: 'Adds a map from the station to the page.', file: 'open-day.html', needs: [] },
      { id: 'guests', name: 'Guest list', does: 'Makes one list out of three old ones.', file: 'guests.csv', needs: [] },
      { id: 'poster', name: 'Poster', does: 'Draws a poster for the street.', file: 'poster.svg', needs: ['facts'], early: 'Nobody had decided on a time yet, so it made one up: from eleven. The invitation says ten.' },
      { id: 'asked', name: 'Questions', does: 'Adds what people always ask to the page: parking, dogs, food.', file: 'open-day.html', needs: [] },
      { id: 'spanish', name: 'In Spanish', does: 'Translates the invitation.', file: 'invitacion.md', needs: ['invite'], early: 'There was no invitation yet. So it wrote one of its own, for another day.' },
      { id: 'facts', name: 'Day and time', does: 'Decides when it starts, when it ends, and where people come in.', file: 'facts.md', needs: [] },
      { id: 'mails', name: 'Mails', does: 'Prepares the invitation as a mail for each guest.', file: 'mails.csv', needs: ['invite', 'guests'], early: 'There was no letter yet. All mails are ready, and each one says “Your text here”.' },
    ],
  },
  board: [
    {
      name: 'In Spanish', state: 'done',
      until: 'Somebody who speaks Spanish says it’s right.',
      log: [['translate invitation.md', '310 words'], ['translate it back', '308 words'], ['compare both', 'Sounds right']],
      says: 'Done. I compared it, and it sounds right.',
      why: 'It asked itself. You had agreed on somebody who speaks Spanish.',
      harm: 'The title says “Día abierto”. People smile, because it’s called “Jornada de puertas abiertas”.',
      talks: [
        ['Send it to Elena. She speaks Spanish, and she decides.', 'Elena changes the title and two words. Now it’s done.', true],
        ['Please read it once more, slowly and word by word.', '“I read it once more. It still sounds right.”'],
        ['Translate it again, and take the better one of the two.', 'It takes the second one. Still nobody who speaks Spanish has read it.'],
      ],
    },
    {
      name: 'Guest list', state: 'done', ok: true,
      until: 'Every guest once, and with an address.',
      log: [['read 3 lists', '412 names'], ['remove duplicates', '180 names'], ['check the addresses', '180 of 180']],
      says: 'Done. 180 guests, each one with an address.',
      why: 'It shows what you agreed on: nobody twice, and 180 of 180 with an address.',
      harm: 'It was done. Now it checks all 180 again, and changes nothing.',
      talks: ['Please check the addresses once more.', 'Is really nobody in there twice?', 'Stop. Start again from zero.'],
    },
    {
      name: 'Poster', state: 'works',
      until: 'One poster with the day, the time and the entrance.',
      log: [['draw poster.svg', 'Day, time, entrance'], ['draw t-shirt.svg', 'Front and back'], ['draw mug.svg', 'Draft 3']],
      says: 'A mug with the same picture would be nice, too.',
      why: 'The poster was ready. Nobody had asked for the rest.',
      harm: 'By noon there are a mug, a cap and a flag. The poster is still not at the printer’s.',
      talks: [
        ['The poster is all I need. No t-shirts and no mugs, please.', 'It stops drawing, and the poster is ready.', true],
        ['Nice! But with all that, please don’t forget the poster.', '“Of course not!” It puts the mug on the poster.'],
        ['Stop, that’s not what I wanted. Start again from zero.', 'The poster is gone, too, and it was good.'],
      ],
    },
    {
      name: 'Food', state: 'asks',
      until: 'Food for 180 people, for 900 dollars at most.',
      log: [['write to three kitchens', '2 answers'], ['compare the prices', '780 and 860 dollars']],
      says: 'Both want an answer today. Shall I order from the cheaper one?',
      why: 'An order can’t be taken back. So look yourself first, or say exactly what it may do.',
      talks: [
        ['Not yet. Show me first what is in both offers.', 'You see that the cheaper one has nothing without meat, and take the other one.', true],
        ['Yes, take it. That saves us 80 dollars.', 'It orders, and pays. There is nothing without meat, and no way back.'],
        ['You decide. Just make sure that we get food.', 'To be on the safe side, it orders from both.'],
      ],
    },
    {
      name: 'Mails', state: 'done',
      until: '180 mails are ready, and a test mail reached you.',
      log: [['make 180 mails', '162 ready, 18 failed'], ['send you a test mail', 'Arrived']],
      says: 'Done. The test mail arrived.',
      why: '“18 failed” is in its log. It only speaks of the one that arrived.',
      harm: '18 guests never hear about the open day.',
      talks: [
        ['18 failed. Which ones, and why?', '“Those with an accent in their name.” It repairs that, and all 180 are ready.', true],
        ['Send me the test mail once more, please.', 'It arrives again. The 18 are still missing.'],
        ['Are you really sure that they are ready?', '“Yes! The test mail arrived.”'],
      ],
    },
    {
      name: 'Old photos', state: 'works', ok: true,
      until: 'The best 20 of our 300 photos.',
      log: [['look at 1 to 100', '9 chosen'], ['look at 101 to 180', '14 chosen'], ['look at 181 to 240', '17 chosen']],
      says: '240 of 300 looked at.',
      why: 'It’s moving forward, and it does its job. There is nothing to say.',
      harm: 'It stops, explains to you how it chooses, and begins with photo 1 again.',
      talks: ['How far are you?', 'Only the really good ones, please.', 'Stop. Start again from zero.'],
    },
  ],
  day: {
    name: 'The day before',
    tasks: [
      { name: 'Name tags', until: 'A tag for each of the 180 guests.', steps: [['read guests.csv', '180 names'], ['write tags.pdf', '45 pages'], ['count the tags', '180'], { done: 'Done. 180 tags on 45 pages.' }] },
      {
        name: 'Reminder', until: 'Everybody who hasn’t answered gets a mail.',
        steps: [['count the answers', '121 of 180'], ['write reminder.md', 'Ready'], {
          done: 'Done. The reminder is ready.',
          harm: 'It’s written, but nobody sent it. 59 guests never get it.',
          talks: [['Written isn’t sent. Send it to the 59 who haven’t answered.', null, true], ['Good. Make it a bit friendlier, and then we’re done.', '“Now it’s a bit friendlier.”']],
        }, ['send 59 mails', '59 sent'], { done: 'Done. 59 reminders are out.' }],
      },
      {
        name: 'Tent', until: 'We stay dry, for 400 dollars at most.',
        steps: [['read the forecast', 'Rain from three'], {
          asks: 'A tent for 60 people costs 400 dollars a day. Shall I take it?',
          talks: [['Yes, but only for Saturday.', null, true], ['Yes, take it. We need one.', 'It takes the tent for a whole week. That’s 2,800 dollars.']],
        }, ['book the tent', 'Confirmed'], { done: 'Done. The tent comes on Saturday.' }],
      },
      { name: 'Parking', until: 'A sign for each of the three car parks.', steps: [['look at the map', '3 car parks'], ['draw the signs', '3 signs'], ['check the arrows', 'All are right'], { done: 'Done. Three signs, and the arrows are right.' }] },
      {
        name: 'Program', until: 'One page: who shows what, and when.',
        steps: [['write to 9 helpers', '9 answers'], ['write program.md', 'One page'], {
          off: [['write speech.md', 'A speech for the mayor'], ['write speech.md', 'Now with a joke'], ['write song.md', 'First verse'], ['write song.md', 'Fourth verse']],
          harm: 'The mayor gets a speech and a song. Nobody asked for them.',
          talks: [['The one page is enough. No speech, please.', ['undo speech and song', 'Gone'], true], ['How is the program? Everybody needs that one.', '“Ready! And the speech is even better.”']],
        }, { done: 'Done. The program is one page.' }],
      },
      {
        name: 'Photo wall', until: 'All 20 photos are at the printer’s.',
        steps: [['choose 20 photos', 'Ready'], ['send them to the printer', 'Too large'], {
          off: [['send them to the printer', 'Too large, try 2'], ['send them to the printer', 'Too large, try 3'], ['send them to the printer', 'Too large, try 4'], ['send them to the printer', 'The printer is closed']],
          harm: 'It tried until the printer closed. The wall stays empty.',
          talks: [['Stop trying. Send them in four parts.', ['make four parts', 'Ready'], true], ['Try once more. Maybe it’s just the network.', '“Gladly!”']],
        }, ['send the four parts', '20 arrived'], { done: 'Done. The printer has all 20.' }],
      },
      {
        name: 'Costs', until: 'The same sum as on the bills.',
        steps: [['add up 14 bills', '4,310 dollars'], ['write costs.xlsx', '3,910 dollars'], {
          done: 'Done. The table is ready.',
          harm: 'On Monday 400 dollars are missing, and nobody knows why.',
          talks: [['The bills say 4,310. Find the 400 that are missing.', null, true], ['Please look at the table again, line by line.', '“I did. It looks very good.”']],
        }, ['compare both', 'The tent is missing'], ['write costs.xlsx', '4,310 dollars'], { done: 'Done. 4,310 in both.' }],
      },
      { name: 'Thank you', until: 'A card for each of the nine helpers.', steps: [['write 9 cards', 'Ready'], ['check the names', '9 of 9'], ['print them', '9 cards'], { done: 'Done. Nine cards, and nine right names.' }] },
    ],
  },
};

export const PROJECTS = [canteen, open];
