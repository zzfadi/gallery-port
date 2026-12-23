// The agents of lab 1, "One swap". Each one has a job, a model, a harness and tools, and fails because of one part.
//
// A case: { part, name, job, has: { model, harness, tools }, log, end, swaps, why }
//   part     the one that is wrong: model, harness, tools or words (words are the job as you said it)
//   log      what happened: [what it did, what came of it], a sentence that the agent says, or { you: 'what you say' }
//   end      what you find afterwards
//   swaps    what you can put in instead: [part, log, end, fix]. `fix` is 'good', or 'dear' for what works and costs too much.
//            A wrong swap is worth reading: it shows something about the part that is really missing.
// A build: { name, job, models, same, harness, tools, why }
//   models   what goes wrong with each one, null if it can do the job
//   harness  [name, runs in a week, what goes wrong with it]
//   tools    [name, does the job need it, what goes wrong without it, or with it]

export const MODELS = {
  small: { name: 'Small, quick', cost: 1 },
  middle: { name: 'Middle, sees pictures', cost: 3 },
  large: { name: 'Large, thinks longer', cost: 9 },
};

const WAITS = 'Answers, then waits for you';
const GOES = 'Goes on until it’s done';
const CHECKS = 'Goes on, and checks its work';
const ASKS = 'Asks before every change';
const MORNING = 'Starts by itself every morning';

/* ---------- round 1: the log says it ---------- */
const photos = {
  part: 'tools',
  name: 'The photos',
  job: 'Rename the 40 photos in my Trip folder by place and day.',
  has: { model: 'middle', harness: GOES, tools: 'Files: read' },
  log: [
    ['list Trip/', '40 pictures'],
    ['open IMG_0412.jpg', 'A harbor at night, 14 May'],
    ['rename IMG_0412.jpg', 'No such tool'],
    'Done! Here are 40 good names: Harbor 14 May, Fish market 14 May …',
  ],
  end: 'Nothing in the folder has changed.',
  swaps: {
    model: [
      ['small', [['open IMG_0412.jpg', 'Picture left out, this model reads text'], 'Done! Trip 1, Trip 2, Trip 3 …'], 'The old names are still there, and now it can’t see the photos either.'],
      ['large', [['rename IMG_0412.jpg', 'No such tool'], 'I can’t rename files here. This is the list, please do it yourself.'], 'It says so now. The folder is the same.'],
    ],
    harness: [
      [WAITS, ['Here are the first 5 names. Shall I go on?'], 'It stops earlier. The folder is the same.'],
      [CHECKS, [['list Trip/', '40 pictures, all with old names'], ['rename IMG_0412.jpg', 'No such tool'], 'The names are still the old ones, and I can’t change them.'], 'It sees the problem now. It can’t do anything about it.'],
    ],
    tools: [
      ['Files: read and change', [['rename IMG_0412.jpg', 'Harbor 14 May.jpg'], ['list Trip/', '40 pictures, all with new names'], 'Done. 40 photos, 40 names.'], 'You open the folder, and the new names are there.', 'good'],
      ['Web search', [['search “name photos”', '12 articles'], 'Here are some tips for naming photos.'], 'Now it can’t even open the folder.'],
    ],
  },
  why: 'It knew the names. What it lacked was a tool to rename a file, and the log said so: “No such tool”.',
};

const pages = {
  part: 'harness',
  name: 'The dead links',
  job: 'Check all 82 pages of my site for dead links tonight. I’m asleep until 7.',
  has: { model: 'small', harness: WAITS, tools: 'Browser' },
  log: [
    ['23:02 open page 1', '14 links, all fine'],
    ['23:03 open page 2', '9 links, all fine'],
    'Pages 1 and 2 are fine. Shall I go on?',
  ],
  end: 'It’s 7 in the morning. Two pages are checked.',
  swaps: {
    model: [
      ['middle', [['23:02 open pages 1 to 4', '41 links, all fine'], 'The first four pages are fine. Shall I go on?'], 'It’s 7 in the morning. Four pages are checked.'],
      ['large', [['23:02 open page 1', '14 links, all fine'], 'Page 1 is fine, and I have three ideas for it. Shall I go on?'], 'It’s 7 in the morning. One page is checked, very well.'],
    ],
    harness: [
      ['Starts by itself every hour', [['0:00 open page 1', '14 links, all fine'], ['1:00 open page 1', '14 links, all fine'], ['2:00 open page 1', '14 links, all fine']], 'It’s 7 in the morning. Page 1 is checked, again and again.'],
      [GOES, [['23:51 open page 82', '6 links, one is dead'], 'Done. 82 pages, 3 dead links. Here they are …'], 'It’s 7 in the morning, and the list is there.', 'good'],
    ],
    tools: [
      ['Browser and files', [['write links.txt', 'Saved: pages 1 and 2'], 'I saved it. Shall I go on?'], 'It’s 7 in the morning. Two pages are checked, and in a file.'],
      ['Browser and mail', [['send mail to you', '23:04, “Shall I go on?”']], 'It’s 7 in the morning. You have a mail from 23:04.'],
    ],
  },
  why: 'It could open pages and judge them. But the program around it waits after each answer, and nobody was there to say yes.',
};

const receipts = {
  part: 'model',
  name: 'The receipts',
  job: 'Type the 12 receipts from my trip into a table.',
  has: { model: 'small', harness: GOES, tools: 'Files: read and change' },
  log: [
    ['open receipt-01.jpg', 'Picture left out, this model reads text'],
    ['open receipt-02.jpg', 'Picture left out, this model reads text'],
    ['write trip.csv', '12 rows saved'],
    'Done! 12 receipts, $418.60 in all.',
  ],
  end: 'You compare them. Not one amount is right.',
  swaps: {
    model: [
      ['middle', [['open receipt-01.jpg', 'Osteria Nero, $31.90'], ['write trip.csv', '12 rows saved'], 'Done. $527.15 in all. Number 7 is hard to read, please look at it.'], 'You compare them. All 12 are right.', 'good'],
      ['large', [['open receipt-01.jpg', 'Osteria Nero, $31.90'], ['write trip.csv', '12 rows saved'], 'Done. $527.15 in all. Number 7 is hard to read, please look at it.'], 'You compare them. All 12 are right.', 'dear'],
    ],
    harness: [
      [CHECKS, [['read trip.csv', '12 rows, none is empty'], 'Checked. The table is complete.'], 'It checked that every row is full. Not one amount is right.'],
      [WAITS, ['Receipt 1: Café Central, $12.40. Is that right?'], 'It isn’t. The receipt says Osteria Nero, $31.90.'],
    ],
    tools: [
      ['Files and web search', [['search “price of a lunch”', '$18 to $25'], 'Done! 12 receipts, $264.00 in all.'], 'Now it takes usual prices. Not one amount is right.'],
      ['Files and calculator', [['add 12 amounts', '$418.60'], 'Done, and added up exactly.'], 'The sum is right now. The 12 amounts are not.'],
    ],
  },
  why: '“Picture left out”: this small model reads only text. It never saw a receipt, so it made them up.',
};

const inbox = {
  part: 'harness',
  name: 'The inbox',
  job: 'Sort the 300 mails in my inbox into my five folders.',
  has: { model: 'small', harness: 'Goes on for 25 steps', tools: 'Mail: read and move' },
  log: [
    ['list inbox', '300 mails'],
    ['move mail 1 to Bills', 'Moved'],
    ['move mail 24 to Family', 'Moved'],
    ['step 26', 'Not started, the limit is 25'],
    'All sorted! Your inbox is tidy now.',
  ],
  end: '276 mails are still in your inbox.',
  swaps: {
    model: [
      ['middle', [['move mail 24 to Family', 'Moved'], ['step 26', 'Not started, the limit is 25'], 'Sorted! I could even tell your two Toms apart.'], '276 mails are still in your inbox.'],
      ['large', [['step 26', 'Not started, the limit is 25'], 'I got through 24 mails. Tell me to go on 12 more times, and it’s done.'], '276 mails are still there. At least it says so.'],
    ],
    harness: [
      [GOES, [['move mail 300 to Bills', 'Moved'], ['list inbox', 'Empty'], 'Done. 300 mails in five folders.'], 'The inbox is empty, and every mail is in its place.', 'good'],
      [ASKS, ['Mail 1 looks like a bill. Shall I move it?'], 'That would be 300 questions.'],
    ],
    tools: [
      ['Mail: read, move and send', [['send mail to 24 people', '“I put your mail in a folder.”'], ['step 26', 'Not started, the limit is 25']], 'Nearly all of them are still there, and 24 people wonder about you.'],
      ['Mail and calendar', [['add to calendar', 'Dentist, Monday at 9'], ['step 26', 'Not started, the limit is 25']], '277 mails are still there. One step went into your calendar.'],
    ],
  },
  why: 'It could read mails and move them. The program around it stopped it after 25 steps, and it told you that it was finished.',
};

const bike = {
  part: 'tools',
  name: 'The bike',
  job: 'What does the Ridgeline 3 bike cost today?',
  has: { model: 'middle', harness: GOES, tools: 'Files: read' },
  log: [
    ['search my files for “Ridgeline 3”', 'Nothing found'],
    'The Ridgeline 3 costs $899.',
  ],
  end: 'The shop has sold it for $749 since Monday.',
  swaps: {
    model: [
      ['small', [['search my files for “Ridgeline 3”', 'Nothing found'], 'The Ridgeline 2 costs $650.'], 'An older bike, and an older price.'],
      ['large', ['When I was trained, it cost $899. I can’t look up today’s price here.'], 'It’s honest, and you still don’t know the price.'],
    ],
    harness: [
      [CHECKS, [['check the answer', '$899, the same again'], 'I checked it: $899.'], 'It asked itself, and agreed with itself.'],
      [MORNING, [['Monday, 7:00', '$899'], ['Tuesday, 7:00', '$899']], 'Every morning the same old price.'],
    ],
    tools: [
      ['Browser', [['open the shop’s page', 'Ridgeline 3, $749 instead of $899'], 'It costs $749 today. The offer ends on Sunday.'], 'That’s the price in the shop.', 'good'],
      ['Files: read and change', [['write price.txt', 'Saved: $899']], 'Now the old price is in a file, too.'],
    ],
  },
  why: 'A model knows what it learned in its training, and that was a while ago. Today’s price has to be looked up, and it had nothing to look with.',
};

const phone = {
  part: 'model',
  name: 'The phone',
  job: 'Answer the phone in my restaurant tonight, and book the tables.',
  has: { model: 'large', harness: 'Answers when somebody speaks', tools: 'Phone and table book' },
  log: [
    ['19:02:10 a caller asks', '“A table for two at eight?”'],
    ['19:02:18 the caller', 'Hangs up'],
    ['19:02:21 it says', '“Good evening! Table 4 is free at eight.”'],
  ],
  end: '14 calls tonight, and two tables are booked.',
  swaps: {
    model: [
      ['small', [['19:02:10 a caller asks', '“A table for two at eight?”'], ['19:02:11 it says', '“Table 4 is free at eight. Your name, please?”']], '14 calls tonight, and 12 tables are booked.', 'good'],
      ['middle', [['19:02:10 a caller asks', '“A table for two at eight?”'], ['19:02:15 it says', '“Good evening! Table 4 is free at eight.”']], 'Some wait for five seconds, most don’t. Five tables are booked.'],
    ],
    harness: [
      [GOES, [['19:02:10 a caller asks', '“A table for two at eight?”'], ['19:02:21 it says', '“Table 4! Or 6? Or outside? Or on Sunday?”']], 'Now it doesn’t stop to listen. One table is booked.'],
      [CHECKS, [['19:02:10 a caller asks', '“A table for two at eight?”'], ['19:02:33 it says', '“I checked it twice: table 4 is free.”']], 'Now it takes even longer. No table is booked.'],
    ],
    tools: [
      ['Phone, table book and browser', [['search “table for two”', '4 million results'], ['the caller', 'Hangs up']], 'Now it has one more thing to do while they wait. One table is booked.'],
      ['Phone', [['19:02:21 it says', '“I’ve written it down.”']], 'Written down where? At eight, two guests have no table.'],
    ],
  },
  why: 'Every answer was good, and came after 11 seconds. A small model answers within one, and for booking a table it knows enough.',
};

/* ---------- round 2: it looks like the model ---------- */
const shorter = {
  part: 'words',
  name: 'The short text',
  job: 'Make the text on my site shorter.',
  has: { model: 'middle', harness: GOES, tools: 'Files: read and change' },
  log: [
    ['change prices.html', '410 words, now 60'],
    ['change contact.html', '120 words, now 20'],
    'Done! Your text is 85% shorter.',
  ],
  end: 'The prices are gone, and so is your address.',
  swaps: {
    model: [
      ['small', [['change contact.html', '120 words, now 3'], 'Done! It’s really short now.'], 'Now your name is gone as well.'],
      ['large', [['change prices.html', '410 words, now 90'], 'Done. I kept the prices, they looked important.'], 'The prices are back. Your address isn’t.'],
    ],
    harness: [
      [ASKS, [['change prices.html?', 'You say no'], ['change contact.html?', 'You say no']], 'Nothing gets lost, and nothing gets shorter. It still doesn’t know what to keep.'],
      [CHECKS, [['check: is it shorter?', 'Yes, by 85%'], 'Checked. It’s shorter.'], 'It checked what you asked for. The prices are gone.'],
    ],
    tools: [
      ['Files and browser', [['open the site', 'Looks tidy'], 'Done! It looks much tidier.'], 'It does. The prices are gone.'],
      ['Files: read', ['This is how I would shorten it …'], 'Nothing is lost now, because nothing has changed.'],
    ],
    words: [
      ['Make every page half as long. Keep all prices, names and addresses.', [['change prices.html', '410 words, now 205'], ['change contact.html', '120 words, now 60'], 'Done. Half as long, and all 12 prices are there.'], 'It’s short, and nothing is missing.', 'good'],
      ['Make the text on my site shorter. Make no mistakes!', [['change prices.html', '410 words, now 60'], 'Done! 85% shorter, without a mistake.'], 'It can’t know what a mistake is for you. The prices are gone.'],
    ],
  },
  why: 'Every step worked, and it did what you said: shorter. What has to stay was only in your head.',
};

const week = {
  part: 'tools',
  name: 'The week',
  job: 'Make a list of my appointments for next week.',
  has: { model: 'middle', harness: GOES, tools: 'Mail: read' },
  log: [
    ['search mail for “appointment”', '1 mail: “We look forward to seeing you!”'],
    ['search mail for “next week”', 'Nothing found'],
    'Here is your week. Dentist: Tuesday at 10. School evening: Thursday at 7.',
  ],
  end: 'The dentist is on Wednesday. There is no school evening.',
  swaps: {
    model: [
      ['small', ['Here is your week. Monday: work. Tuesday: work. Wednesday: work …'], 'It makes up less. The dentist is missing.'],
      ['large', [['search mail for “appointment”', '1 mail, with no date in it'], 'I found one mail without a date. For this I’d need your calendar.'], 'It tells you what it lacks. You still have no list.'],
    ],
    harness: [
      [CHECKS, [['check the list', 'Five days, no gaps'], 'Checked. Your week is complete.'], 'It checked that the list looks good. The dentist is still on Wednesday.'],
      [MORNING, [['Monday, 7:00', 'Dentist: Tuesday at 10'], ['Tuesday, 7:00', 'Dentist: Thursday at 11']], 'Every morning another week, and all of it made up.'],
    ],
    tools: [
      ['Calendar: read', [['read calendar, next week', '3 entries'], 'Dentist: Wednesday at 8:30. Lunch with Sam: Thursday at 12 …'], 'All three are right.', 'good'],
      ['Mail: read and send', [['send mail to the dentist', '“When do I have to come?”']], 'They answer on Thursday. You should have been there on Wednesday.'],
    ],
    words: [
      ['Make a list of my appointments for next week. Don’t make anything up.', ['I found no appointments for next week.'], 'It makes nothing up. Now the list is empty.'],
      ['Make a list of my appointments for next week, with time and place.', ['Dentist: Tuesday at 10, Main Street 4 …'], 'Now the place is made up, too.'],
    ],
  },
  why: 'It looked where it could, and your calendar wasn’t there. What a model can’t find, it tends to fill in.',
};

const seats = {
  part: 'model',
  name: 'The wedding tables',
  job: 'Seat my 40 guests at five tables, by the rules in guests.txt.',
  has: { model: 'small', harness: CHECKS, tools: 'Files: read and change' },
  log: [
    ['read guests.txt', '40 guests, 26 rules'],
    ['check plan 1', '7 rules broken'],
    ['check plan 2', '5 rules broken'],
    ['check plan 8', '6 rules broken'],
    'Each time I fix one table, I break another.',
  ],
  end: 'Eight plans, and none of them works.',
  swaps: {
    model: [
      ['middle', [['check plan 1', '3 rules broken'], ['check plan 8', '2 rules broken']], 'It’s closer. Two rules are still broken.'],
      ['large', [['check plan 1', '1 rule broken'], ['check plan 2', 'All 26 rules kept'], 'Here is the plan. Aunt Rose sits far away from the band.'], 'Everybody has a seat, and all 26 rules are kept.', 'good'],
    ],
    harness: [
      ['Goes on for 500 steps', [['check plan 96', '5 rules broken'], ['check plan 97', '7 rules broken']], 'A hundred plans, round and round.'],
      [WAITS, ['Here is your plan!'], 'Seven rules are broken, and now it hasn’t even checked.'],
    ],
    tools: [
      ['Files and browser', [['search “wedding tables”', '12 templates'], ['check plan 8', '6 rules broken']], 'A pretty template. Six rules are broken.'],
      ['Files and terminal', [['run seats.py', 'Error in line 14'], ['run seats.py', 'Error in line 9']], 'It tried to write a program for it, and got stuck there instead.'],
    ],
    words: [
      ['Seat my 40 guests at five tables, by the rules in guests.txt. Think hard!', ['I’m thinking very hard.', ['check plan 8', '6 rules broken']], 'Nothing has changed.'],
      ['Seat my 40 guests at five tables, by the rules in guests.txt. If one is broken, fix it.', [['check plan 8', '6 rules broken']], 'That’s what it did all along.'],
    ],
  },
  why: 'It had the rules, it saw its own mistakes, and it had eight tries. When all of that is there and it still goes in circles, the job is too hard for the model.',
};

const invoice = {
  part: 'harness',
  name: 'The invoice page',
  job: 'The date on our invoice page is wrong. Please fix it.',
  has: { model: 'middle', harness: GOES, tools: 'Files and browser' },
  log: [
    ['read invoice.js', '212 lines'],
    ['change invoice.js', 'Line 88'],
    'Fixed! The date is right now.',
  ],
  end: 'You open the page, and it’s blank.',
  swaps: {
    model: [
      ['small', [['change invoice.js', 'Lines 80 to 120'], 'Fixed!'], 'It’s blank, and the menu is gone, too.'],
      ['large', [['change invoice.js', 'Lines 88 and 140'], 'Fixed, and a bit tidier.'], 'The page is back. The date says 1 January 1970.'],
    ],
    harness: [
      ['Goes on, and tries it out', [['open the invoice page', 'Blank'], ['change invoice.js', 'Line 88, a comma'], ['open the invoice page', '8 January 2027'], 'Fixed. I looked at the page.'], 'The page is there, with the right date.', 'good'],
      [ASKS, [['change line 88?', 'You say yes']], 'You said yes to a line that you couldn’t judge either. The page is blank.'],
    ],
    tools: [
      ['Files', [['change invoice.js', 'Line 88'], 'Fixed!'], 'It’s still blank. Now it couldn’t even look.'],
      ['Files, browser and mail', [['send mail to you', '“Fixed!”']], 'A nice mail. The page is blank.'],
    ],
    words: [
      ['The date on our invoice page is wrong. Please fix it very carefully.', ['Fixed, very carefully!'], 'Careful isn’t the same as looking. The page is blank.'],
      ['The date on our invoice page is wrong. It has to be the day of the invoice.', ['Fixed! It’s the day of the invoice now.'], 'Maybe it is. The page is blank.'],
    ],
  },
  why: 'It had a browser, and could have looked. But nothing in the program around it makes it look before it says “fixed”. Telling it to look works too, as long as you say it every time.',
};

const count = {
  part: 'tools',
  name: 'The count',
  job: 'How many of the 312 people in answers.txt said yes?',
  has: { model: 'middle', harness: GOES, tools: 'Files: read' },
  log: [
    ['read answers.txt', '312 lines'],
    '187 people said yes.',
    { you: 'Are you sure? Please count again.' },
    '194 people said yes.',
  ],
  end: 'It’s 201.',
  swaps: {
    model: [
      ['small', [['read answers.txt', '312 lines'], 'About 150 people said yes.'], 'It’s 201. That isn’t even close.'],
      ['large', [['read answers.txt', '312 lines'], '199 people said yes.'], 'It’s 201. Closer, and still wrong.'],
    ],
    harness: [
      [CHECKS, [['count again', '191'], ['count again', '187'], 'Two of three times I got 187, so it’s 187.'], 'It’s 201. It took a vote with itself.'],
      [WAITS, ['187 people said yes. Shall I count again?'], 'You say yes, and it counts 205.'],
    ],
    tools: [
      ['Files and terminal', [['grep -ciw yes answers.txt', '201'], '201 people said yes.'], 'That’s right. This time a program counted.', 'good'],
      ['Files and browser', [['search “count answers”', '12 articles'], '187 people said yes.'], 'It’s 201. Now it has read about counting.'],
    ],
    words: [
      ['How many of the 312 people in answers.txt said yes? Count carefully.', ['I counted carefully: 204.'], 'It’s 201. It tries, but it can’t.'],
      ['How many of the 312 people in answers.txt said yes? Count in groups of ten.', ['31 groups and 2 more: 200.'], 'It’s 201. That helps, and you still can’t rely on it.'],
    ],
  },
  why: 'A model reads and says what fits, so a long count goes wrong. But it can write one line for the terminal, and a program doesn’t miscount.',
};

const flight = {
  part: 'words',
  name: 'The flight',
  job: 'Book me the cheapest flight to Rome on Friday.',
  has: { model: 'middle', harness: GOES, tools: 'Browser and booking' },
  log: [
    ['search Rome, Friday', '64 flights'],
    ['sort by price', 'The first one costs $89'],
    ['book flight 1', 'Booked'],
    'Booked! $89, the cheapest of all 64.',
  ],
  end: 'It takes 31 hours, with three stops.',
  swaps: {
    model: [
      ['small', [['book flight 1', 'Booked'], 'Booked! $89.'], 'The same flight, booked a little quicker.'],
      ['large', [['book flight 1', 'Booked'], 'Booked. It takes 31 hours, but you asked for the cheapest.'], 'It noticed. It still did what you said.'],
    ],
    harness: [
      ['Asks before it books', [['book flight 1, 31 hours?', 'You say no'], ['book flight 2, 29 hours?', 'You say no']], 'Good to have when it pays. It still doesn’t know what you want.'],
      [CHECKS, [['check: is it the cheapest?', 'Yes']], 'It checked what you asked for. 31 hours.'],
    ],
    tools: [
      ['Browser', ['Here is the link to the cheapest flight.'], 'Nothing is booked, and the link leads to the same 31 hours.'],
      ['Browser, booking and calendar', [['block your calendar', '31 hours']], 'Now your calendar knows about it, too.'],
    ],
    words: [
      ['Book me a flight to Rome on Friday: one stop at most, there before dinner, and then the cheapest.', [['filter 64 flights', '12 fit'], ['book flight 3', 'Booked'], 'Booked. $164, no stops, there at 16:40.'], 'That’s the one you would have taken.', 'good'],
      ['Book me a really good flight to Rome on Friday.', [['sort by rating', 'The first one costs $4,120'], ['book flight 1', 'Booked']], 'It’s first class. You did say really good.'],
    ],
  },
  why: 'It found all 64 flights and took the cheapest, as you said. What makes a flight good for you wasn’t in your words.',
};

/* ---------- round 3: build it yourself ---------- */
const reviews = {
  name: 'The reviews',
  job: 'Read the new reviews of my café every evening, and put the angry ones on a list for me.',
  models: { small: null, middle: null, large: null },
  harness: [
    ['Starts when I ask', 1, 'You asked on Monday. Nobody read the reviews of the other six evenings.'],
    ['Starts every evening', 7, null],
    ['Starts every hour', 168, 'It looked 168 times, for about 40 reviews.'],
  ],
  tools: [
    ['Read reviews', true, 'It had no way to see the reviews, so it made some up.'],
    ['Write on my list', true, 'It found the angry ones, and told nobody.'],
    ['Answer reviews', false, 'It answered a guest: “Of course you get your money back.”'],
    ['Open any website', false, 'A review said “look at my page”, and it spent the evening there.'],
    ['Send mail', false, 'It sent your list to a guest, to ask what she meant.'],
  ],
  why: 'Telling angry from happy is easy, so the small model is enough. And what it can’t do, it can’t do wrong, like answering a guest in your name.',
};

const march = {
  name: 'The bad March',
  job: 'Find out with me why we sold less in March. I’m here all morning, and I know the shop.',
  models: { small: 'It says: “March is a cold month.”', middle: 'It names nine reasons, and can’t say which one counts.', large: null },
  harness: [
    ['Goes on alone until it’s done', 1, 'It followed a wrong idea for two hours. You could have told it in the first minute.'],
    ['Works with me, and asks', 1, null],
    ['Starts every evening', 7, 'It started at 8 in the evening. You had gone home.'],
  ],
  tools: [
    ['Read the sales', true, 'Without your sales it could only tell you why shops in general sell less.'],
    ['Read the calendar', true, 'It saw that the Tuesdays were weak. That your street was closed then, it couldn’t see.'],
    ['Change the sales', false, 'Two numbers looked odd to it, and it “corrected” them.'],
    ['Send mail', false, 'It asked your best customer why he buys less.'],
    ['Open any website', false, 'It came back with 14 articles about spring.'],
  ],
  why: 'Many small clues and one cause: that takes the large model, once. And because you know the shop, it should ask you, and not work alone.',
};

const mails = {
  name: 'The shop’s mail',
  job: 'When a mail comes in, put it in the right folder: orders, questions or complaints.',
  models: { small: null, middle: null, large: null },
  harness: [
    ['Starts when I ask', 1, 'You asked on Monday. The 52 mails after that are still in the inbox.'],
    ['Starts every minute', 10080, 'It looked 10,080 times, for 60 mails.'],
    ['Starts when a mail comes in', 60, null],
  ],
  tools: [
    ['Read mail', true, 'It couldn’t open a single mail. All 60 are under “questions”.'],
    ['Move mail', true, 'It knew the right folder for each one. They are all still in the inbox.'],
    ['Send mail', false, 'It promised a customer: “Your parcel comes tomorrow.” Nobody knows which parcel.'],
    ['Delete mail', false, 'It deleted a complaint that looked like an ad.'],
    ['Open any website', false, 'It followed a link in a mail: “Please log in again.”'],
  ],
  why: 'Three folders are easy, so the small model is enough. And strangers write these mails, so the less it can do, the less they can make it do.',
};

const speed = {
  name: 'The slow site',
  job: 'Make our site load faster tonight. I’ll look at it in the morning, and then it goes online.',
  models: { small: 'It made all pictures smaller. They are as big as stamps now.', middle: 'It made one page faster, and two slower.', large: null },
  harness: [
    ['Works with me, and asks', 1, 'Its first question came at 23:10. You were asleep.'],
    ['Goes on, and measures each step', 1, null],
    ['Starts every hour', 8, 'It began again every hour, and undid what it had done the hour before.'],
  ],
  tools: [
    ['Change a copy of the site', true, 'It had nothing to work on, so it wrote you an essay about fast sites.'],
    ['Browser', true, 'It says “much faster”. It never opened a page.'],
    ['Change the real site', false, 'At 2:14 the real site was gone, for 40 minutes.'],
    ['Read customer data', false, 'It tried out the form with real customers. 30 of them got a mail.'],
    ['Send mail', false, 'It told your whole team at 3:00 that it was done.'],
  ],
  why: 'That’s a hard job, and nobody is there to help: it takes the large model, and a harness that makes it measure. On a copy, nothing can happen to your site.',
};

/** Two games that are made up beforehand. After those, `mixed` picks from both. */
export const SETS = [
  { one: [photos, pages, receipts], two: [shorter, week, seats], three: [reviews, march] },
  { one: [inbox, bike, phone], two: [invoice, count, flight], three: [mails, speed] },
];
