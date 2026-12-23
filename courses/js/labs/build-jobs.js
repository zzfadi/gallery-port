// What people want and what they get, for lab 2, "Build version 1".
//
// NOTES: round 1. { who, note, when, wishes }
//   note     a voice message, the way people talk
//   when     the day on which version 1 is used for the first time
//   wishes   [what they want, does version 1 need it, what comes of it]. Four of them make one job from start to end.
//            For those four the last text says what happens without them, for the others why they could have waited
// TRIES: round 2. One entry for each app in practice.js, whose version 1 has a real mistake in it.
//   words    what to ask practice.js for
//   should   what it is meant to do
//   says     [comment, what comes of it]. The first one describes the mistake that is really in there. The second and the third
//            describe something that doesn't happen, and the last one is too vague
//   harm     what happens if nobody notices

export const REAL = {
  time: ['The makers of Basecamp call this “fixed time, variable scope”: the day stays, and the list gets shorter.', 'https://basecamp.com/shapeup/1.2-chapter-03'],
  tested: ['Anthropic saw the same with its own model: a “tendency to mark a feature as complete without proper testing”.', 'https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents'],
};

export const NOTES = [
  {
    who: 'Tom, bakery',
    note: 'Saturdays are a mess. People order bread by phone, I write it on a piece of paper, and then the paper is gone. Best would be if they ordered themselves, on the internet! With a photo of each bread, that sells. And I’d like to know which bread sells best over the year. When they come, I have to find them quickly, by name, because the queue goes out to the street. Then a tick, paid and gone, or somebody gets theirs twice. The restaurant next door has other prices, that has to work, too. Oh, and at half past four I stand there and need to know how many of each to bake. That’s why I’m calling, actually.',
    when: 'Saturday',
    wishes: [
      ['Type in who wants what', true, 'There was nothing to type into. Tom wrote on paper again.'],
      ['People order by themselves, on the internet', false, 'Three people found the page. All the others called, as always.'],
      ['A photo of each bread', false, 'Only Tom opens it, and he knows what his bread looks like.'],
      ['Which bread sells best over the year', false, 'There is one Saturday in it. That’s not a year yet.'],
      ['Find an order by name', true, 'Tom scrolled through 43 orders. The queue went out to the street.'],
      ['Tick it off: paid and gone', true, 'Mrs. Berg’s bread was gone. Somebody had picked it up twice.'],
      ['Other prices for the restaurant', false, 'That is one customer, and Tom knows those prices by heart.'],
      ['How many of each to bake', true, 'At half past four Tom counted 43 orders by hand.'],
    ],
  },
  {
    who: 'Ayla, choir',
    note: 'Every summer party the same: five potato salads, and no bread. Everybody should see what’s still missing, and put their name down for it. Our chairman wants it in the choir’s colors, with the logo, that’s important to him. A reminder the day before would be good. And a vote on next year’s date, while they’re at it. We also have wonderful photos from the last years! Please nothing that you have to install, half of us are over seventy. Ah, and they should write down what’s in it. You remember the thing with the nuts.',
    when: 'the party',
    wishes: [
      ['A list of what is still missing', true, 'Nobody saw what was missing. This time there were six potato salads.'],
      ['Put your name down for something', true, 'Everybody read the list, and nobody knew who brings the bread.'],
      ['The choir’s colors and the logo', false, 'It looks lovely. Not one salad depended on it.'],
      ['A reminder the day before', false, 'Ayla writes to the whole group anyway. One more line would have done it.'],
      ['A vote on next year’s date', false, 'That has a year’s time.'],
      ['Photos of the last years', false, 'People looked at the photos, and closed the page.'],
      ['It opens with a link, nothing to install', true, 'Thirty people called Ayla: “Where do I install that?”'],
      ['Write down what is in it', true, 'Somebody asked about nuts, and nobody could say.'],
    ],
  },
  {
    who: 'Kim, neighbor',
    note: 'I lend my tools to the whole street, and then I never know who has the drill. I want to see it at a glance: what’s gone, and who has it. The app could write to them, every day, until they bring it back! My neighbor says it needs a login, because of data protection, although it’s only on my phone. And a shop, where the others offer their things, that would be something. With stars, for those who bring it back clean. I have 60 tools, I don’t want to type them all in, there’s a list on my computer. And when something comes back: one tap, and good.',
    when: 'the weekend',
    wishes: [
      ['What is gone, at a glance', true, 'Kim went through 60 tools, one by one, to find the four that are gone.'],
      ['Write down who has it', true, 'The drill is gone. It doesn’t say where.'],
      ['It writes to them every day', false, 'After three days nobody borrows anything any more.'],
      ['A login', false, 'It’s one person on one phone. The phone is locked already.'],
      ['A shop for the whole street', false, 'There is one offer in it: Kim’s ladder.'],
      ['Stars for bringing it back clean', false, 'Nobody has brought anything back yet.'],
      ['Take over the list with the 60 tools', true, 'Kim typed in eleven tools, and gave up.'],
      ['It’s back, with one tap', true, 'After two weeks everything was “lent”, and half of it lay in the shed.'],
    ],
  },
];

export const TRIES = {
  count: {
    words: 'water',
    should: ['Each tap counts one glass.', 'Undo takes the last one back.', 'At eight it says that the goal is reached, and you can go on.'],
    says: [
      ['At zero I tapped Undo, and it said −1. It should stay at zero.'],
      ['I tapped twice, quickly, and it counted one. It should count both.', 'It has counted both all the time.'],
      ['After eight glasses it began at zero again. It should go on.', 'It has gone on counting all the time.'],
      ['Undo doesn’t work properly. Please have a look at it.', 'It had a look: one tap, one Undo, zero. “Undo works!”'],
    ],
    harm: 'On Monday it says that you drank minus two glasses.',
  },
  list: {
    words: 'trip',
    should: ['A tap ticks something off, the next one takes the tick back.', 'What you add comes at the end.', 'An empty box adds nothing.'],
    says: [
      ['I ticked two things and added a third. The two ticks were gone. They should stay.'],
      ['I tapped Add with an empty box, and an empty line came. Nothing should come.', 'Nothing has come all the time.'],
      ['I ticked the wrong thing and couldn’t undo it. A second tap should do that.', 'A second tap has done that all the time.'],
      ['Something is wrong with the ticks. Please check them.', 'It checked: five taps, five ticks. “The ticks are fine!”'],
    ],
    harm: 'You remember the umbrella, add it, and your half-packed bag is at zero again.',
  },
  split: {
    words: 'bill',
    should: ['It says what each one pays, with the tip.', 'If it doesn’t come out even, it rounds up to the next cent.', 'Plus and minus change how many you are.'],
    says: [
      ['I typed 60 and took away people until nobody was left. It said “Infinity”. One should be the least.'],
      ['I chose 10%, and the sum stayed the same. The tip should be added.', 'The tip has been added all the time.'],
      ['10 for 3 people came to 3.33, and a cent is missing. It should round up.', 'It has said 3.34 all the time.'],
      ['The sums look strange. Please calculate everything again.', 'It calculated: 60, two people, 30 each. “All correct!”'],
    ],
    harm: 'In the restaurant somebody taps minus once too often. Everybody pays Infinity.',
  },
  pick: {
    words: 'dinner',
    should: ['One tap, and it says what you eat.', 'It’s never the same twice in a row.', 'What you take off the list doesn’t come any more.'],
    says: [
      ['I tapped Add with an empty box. Now there’s one more, and it has no name. Nothing should come.'],
      ['It said the same dish twice in a row. It should be another one each time.', 'It has been another one each time.'],
      ['I took a dish off the list, and it still came. It should be gone.', 'It has been gone all the time.'],
      ['There’s something odd in the list. Please clean it up.', 'It sorted the list from A to Z. The one without a name is on top now.'],
    ],
    harm: 'On Thursday it says: “It is”. And nothing more.',
  },
  timer: {
    words: 'focus',
    should: ['It counts down, and Pause holds it.', 'If you choose another time, it begins there.', 'Reset goes back to the full time.'],
    says: [
      ['While it was running I tapped 15 min. A moment later it was back at 24 minutes. It should stay at 15.'],
      ['I tapped Pause, and it went on counting. It should stop there.', 'It has stopped all the time.'],
      ['I tapped Reset, and it said 0:00. It should say 25:00.', 'It has said 25:00 all the time.'],
      ['The time jumps around now and then. Please repair the clock.', 'It let the clock run for a minute. “Nothing jumped!”'],
    ],
    harm: 'You tap 15, and it rings after 25.',
  },
  cards: {
    words: 'spanish',
    should: ['A tap turns the card.', 'Got it takes a card out, Again brings it back later.', 'After the last card it says that you’re done.'],
    says: [
      ['After the last card it said “0 to go”, and the card was still there. It should say that I’m done.'],
      ['I tapped Again, and the card never came back. It should come back.', 'It has come back all the time.'],
      ['I turned a card twice, and the word was gone. It should turn back.', 'It has turned back all the time.'],
      ['It hangs sometimes. Please make it more stable.', 'It turned three cards. “Nothing hangs!”'],
    ],
    harm: 'Every evening it stops at “0 to go”, and you wait for something.',
  },
};

/** Which apps come in which game, and which one of them is fine as it is. Later games mix them. */
export const GAMES = [
  { apps: ['pick', 'split', 'list'], fine: 'split' },
  { apps: ['timer', 'count', 'cards'], fine: 'timer' },
];
