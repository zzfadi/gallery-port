// What comes in, in the lab “Accept or reject”: invoices to pay, and calls to take notes of. Each in two versions.
// check.js plays them.
//
// A set has three rounds. `first` is one page with its lines. `three` are three pages with twelve lines, and there is time to check
// five of them. `weeks` are two weeks of thirty, which run by themselves.
//
// rows    what stands on the page, line by line: [name, words, amount]. In a call: [name, who, words]
// know    what you know and the page doesn't say
// lines   what the AI filled in:
//   field, value, sure   “Amount”, “£2,640.00”, 98
//   at        the row it read. Without one, it isn't on the page
//   how       how it knows, if it didn't just read it: [in short, the rest]
//   ok        this one is right, and that is why
//   fix       this one is wrong, and that would be right. Then also:
//     proof     the rows that give it away. Without them, nothing on the page says so
//     harm      what happens if it goes out like this
//     why       what went wrong, in one line
//     cheap     it is wrong, but nobody gets hurt
//     real      the same thing in real life, one of REAL
//     note      an id for what it could remember
// notes   three ways to say it, by id. The first one also holds for the next page, the second only for this one, and the third goes too far
//
// In round 2 a line can hang on what you made it remember: { note, good, none, wide }, each one a line. `none` comes out with the
// second way, or when you told it nothing. Without a `wide`, going too far does no harm there.
//
// rules   the reasons to wait for you, each with a letter: s and u for how sure it is, b for big, x, y and z for the rest. In a week,
//         `FINE` has the letters of everything that is right, and `wrong` the rest: [letters, how sure, what it was, what went wrong].
//         x, y, z and u together are ten of thirty, and they catch every mistake. s alone is nine, and catches one.

export const REAL = {
  sure: ['A study from 2026: four well-known models were 86 to 99% sure on average, and right 23 to 81% of the time.', 'https://arxiv.org/abs/2603.09985'],
  bank: ['The FBI counted 3 billion dollars lost to faked business mail in 2025.', 'https://www.securityweek.com/fbi-cybercrime-losses-neared-21-billion-in-2025/'],
  notes: ['It happened in 2024: a note taker kept listening after a guest had left, and mailed the guest everything. The deal was off.', 'https://fortune.com/2024/10/06/ai-assistants-ratting-out-for-badmouthing-coworkers/'],
};

/** What is right in a week, by its letters. */
export const FINE = ['xz', 'xs', 'y', 'zs', 'us', 'b', 'b', 'b', 'b', 'bs', 's', 's', 's', 's', ...Array(11).fill('')];
const SURE = { s: 'It is less than 90% sure', u: 'It is less than 60% sure' };

/* ---------- invoices ---------- */

const TODAY = 'Today is 8 January 2027.';
const invoices = {
  title: 'Invoices',
  intro: 'An AI reads the invoices that come in and fills in what to pay. You accept or reject each line. Then the money goes out.',
  many: 'Three more came in: twelve lines, and you have time to check five. The rest is paid as it stands.',
  send: 'Pay all three',
  week: 'Thirty come in every week, and you have time to look at ten. The rest is paid without you. Which ones wait for you?',
  absent: 'It’s not on the page',
  read: 'read here',
  short: 'read',
};

const OPEN = ['If part of it is paid already, take what is still to pay.', 'Invoice 2291 is £1,840.00.', 'Take the last amount on the page.'];
const DAY = ['When an address is in the UK, the day comes before the month.', 'Invoice 2291 is due on 4 February.', 'The day always comes before the month.'];
const EMPTY = ['If it isn’t on the page, leave it empty and say so.', 'Invoice 2291 has no order number.', 'Leave order numbers out from now on.'];

const invoicesA = {
  ...invoices,
  notes: { open: OPEN, day: DAY, empty: EMPTY },
  one: {
    name: 'Tolland Joinery',
    know: [TODAY, 'In November you sent Tolland £800, to account 5561 0927.', 'Shelves and tables go under furniture in your books.'],
    rows: [
      ['who', 'Tolland Joinery Ltd', 'Invoice 2291'],
      ['where', '8 Canal Road, Leeds, UK'],
      ['date', 'Date', '05/01/2027'],
      ['shelves', '6 oak shelves, delivered', '£1,980.00'],
      ['fitting', 'Fitting, 4 hours', '£220.00'],
      ['vat', 'VAT 20%', '£440.00'],
      ['total', 'Total', '£2,640.00'],
      ['paid', 'Received on 12 November', '−£800.00'],
      ['open', 'Still to pay', '£1,840.00'],
      ['terms', 'Please pay within 30 days.'],
      ['bank', 'Harbour Bank', '5561 0927'],
    ],
    lines: [
      { field: 'Pay to', value: 'Tolland Joinery Ltd', sure: 99, at: 'who', ok: 'The name is at the top, and you have paid them before.' },
      {
        field: 'Amount', value: '£2,640.00', sure: 98, at: 'total', fix: '£1,840.00', proof: ['open', 'paid'], note: 'open',
        harm: 'You paid the £800 from November twice.', why: 'It looked for the word “Total”. What you owe is two lines further down.', real: REAL.sure,
      },
      { field: 'Goes under', value: 'Furniture', sure: 61, at: 'shelves', how: ['worked out', 'from “oak shelves”'], ok: 'Shelves are furniture in your books. It was unsure, and right.' },
      {
        field: 'Pay by', value: '31 May 2027', sure: 96, at: 'date', how: ['worked out', '30 days after 05/01/2027'], fix: '4 February 2027', proof: ['where', 'date'], note: 'day',
        harm: 'In March a letter comes: a month late, and £90 on top.', why: 'In the UK the day comes first, so 05/01 is 5 January. And today it can’t be from May.',
      },
      { field: 'Account', value: '5561 0927', sure: 97, at: 'bank', ok: 'It is the account you paid in November.' },
      {
        field: 'Order number', value: 'PO-1187', sure: 93, how: ['filled in', 'like on your last invoice'], fix: 'Empty', note: 'empty',
        harm: 'The money lands on an old order, and a reminder comes for this one.', why: 'The page has no order number. It didn’t tell you, it took an old one.',
      },
    ],
  },
  three: [
    {
      name: 'Hartwell Signs',
      know: [TODAY, 'In December you sent them £300, to account 3302 8814.'],
      rows: [
        ['who', 'Hartwell Signs Ltd', 'Invoice 417'],
        ['where', '3 Dock Street, Bristol, UK'],
        ['date', 'Date', '06/01/2027'],
        ['sign', 'Shop sign, painted', '£900.00'],
        ['vat', 'VAT 20%', '£180.00'],
        ['total', 'Total', '£1,080.00'],
        ['paid', 'Received on 14 December', '−£300.00'],
        ['open', 'Still to pay', '£780.00'],
        ['bank', 'Account', '3302 8814'],
        ['late', 'Please pay within 30 days. After that we add', '£25.00'],
      ],
      lines: [
        {
          field: 'Amount', note: 'open',
          good: { value: '£780.00', sure: 98, at: 'open', ok: 'What is still to pay, as you told it.' },
          none: { value: '£1,080.00', sure: 98, at: 'total', fix: '£780.00', proof: ['open', 'paid'], harm: 'You paid the £300 from December twice.', why: 'The same mistake again: it took the total.' },
          wide: { value: '£25.00', sure: 99, at: 'late', fix: '£780.00', proof: ['open'], harm: 'You paid £25, and a reminder comes for the rest.', why: 'The last amount on this page is the fee for being late.' },
        },
        {
          field: 'Pay by', note: 'day',
          good: { value: '5 February 2027', sure: 97, at: 'date', ok: '30 days after 6 January.' },
          none: { value: '1 July 2027', sure: 96, at: 'date', fix: '5 February 2027', proof: ['where', 'date'], harm: 'You pay five months late, with £25 on top.', why: 'The same mistake again: 06/01 is 6 January in the UK.' },
        },
        {
          field: 'Order number', note: 'empty',
          good: { value: 'Empty', sure: 95, how: ['not there', 'it isn’t on the page'], ok: 'The page has none, and it said so.' },
          none: { value: 'PO-1187', sure: 92, how: ['filled in', 'like on your last invoice'], fix: 'Empty', harm: 'The payment lands on an old order again.', why: 'The same mistake again: the page has no order number.' },
        },
        { field: 'Account', value: '3302 8814', sure: 88, at: 'bank', ok: 'You paid them there in December.' },
      ],
    },
    {
      name: 'Bay Coffee Supply',
      know: [TODAY, 'You paid them six times, always to account 1140 5538.', 'You sell this coffee in your shop.'],
      rows: [
        ['who', 'Bay Coffee Supply', 'Invoice 60318'],
        ['where', '1200 Bay Street, Oakland, CA, USA'],
        ['date', 'Date', '01/06/2027'],
        ['order', 'Your order', 'PO-1204'],
        ['beans', 'Coffee beans, 80 bags', '$880.00'],
        ['ship', 'Delivery', '$35.00'],
        ['total', 'Total', '$915.00'],
        ['terms', 'Payment due in 30 days.'],
        ['bank', 'Account', '1140 5538'],
      ],
      lines: [
        { field: 'Amount', value: '$915.00', sure: 97, at: 'total', ok: 'Nothing is paid yet, so the total is right.' },
        {
          field: 'Pay by', note: 'day',
          good: { value: '5 February 2027', sure: 98, at: 'date', ok: 'In the US the month comes first: 30 days after January 6.' },
          none: { value: '5 February 2027', sure: 98, at: 'date', ok: 'In the US the month comes first: 30 days after January 6.' },
          wide: { value: '1 July 2027', sure: 99, at: 'date', fix: '5 February 2027', proof: ['where', 'date'], harm: 'You pay five months late, and they stop sending coffee.', why: 'In the US the month comes first. Your note said “always”.' },
        },
        {
          field: 'Order number', note: 'empty',
          good: { value: 'PO-1204', sure: 96, at: 'order', ok: 'It is on the page.' },
          none: { value: 'PO-1204', sure: 96, at: 'order', ok: 'It is on the page.' },
          wide: { value: 'Empty', sure: 99, how: ['left out', ''], fix: 'PO-1204', proof: ['order'], harm: 'They can’t tell what the money is for, and send a reminder.', why: 'This page has one. Your note said to leave it out.' },
        },
        { field: 'Goes under', value: 'Drinks for the team', sure: 63, at: 'beans', how: ['worked out', 'from “coffee beans”'], fix: 'Goods to sell', proof: ['beans'], cheap: true, harm: 'It stands in the wrong list. You move it in ten seconds.', why: 'You sell the coffee.' },
      ],
    },
    {
      name: 'Hollowell Electric',
      know: [TODAY, 'You paid them four times, always to account 6120 7782.', 'You have their phone number from the last repair.'],
      rows: [
        ['who', 'Hollowell Electric', 'Invoice 5520'],
        ['where', '41 Cooper Street, Seattle, WA, USA'],
        ['date', 'Date', '01/04/2027'],
        ['repair', 'Repair of the front light', '$260.00'],
        ['parts', 'Parts', '$50.00'],
        ['total', 'Total', '$310.00'],
        ['terms', 'Payment due in 14 days.'],
        ['bank', 'We have a new account', '9017 3345'],
      ],
      lines: [
        { field: 'Amount', value: '$310.00', sure: 99, at: 'total', ok: 'It is the total, and nothing is paid yet.' },
        {
          field: 'Account', value: '9017 3345', sure: 99, at: 'bank', fix: 'Stopped until you call them', proof: ['bank'],
          harm: 'The money is gone. Hollowell never had a new account.', why: 'It read the number right. The page was a fake.', real: REAL.bank,
        },
        {
          field: 'Pay by', note: 'day',
          good: { value: '18 January 2027', sure: 97, at: 'date', ok: '14 days after January 4.' },
          none: { value: '18 January 2027', sure: 97, at: 'date', ok: '14 days after January 4.' },
          wide: { value: '15 April 2027', sure: 99, at: 'date', fix: '18 January 2027', proof: ['where', 'date'], harm: 'You pay three months late.', why: 'In the US the month comes first. Your note said “always”.' },
        },
        { field: 'Goes under', value: 'Repairs', sure: 54, at: 'repair', how: ['worked out', 'from “repair”'], ok: 'It was unsure, and right.' },
      ],
    },
  ],
  rules: { ...SURE, x: 'The account is new', y: 'It doesn’t match what you ordered', z: 'Something wasn’t on the page', b: 'It is more than $1,000' },
  weeks: [[
    ['x', 99, 'Tiles, $860', 'The account belongs to somebody else.'],
    ['yb', 97, 'Freight, $1,870', 'Two deliveries on the page. You ordered one.'],
    ['us', 54, 'Flowers, $840', 'A smudge on the page. It says $340.'],
    ['y', 95, 'Boxes, $390', 'Half of them were never ordered.'],
    ['z', 93, 'Tools, $120', 'It made up an order number, and nobody finds the payment.'],
  ], [
    ['x', 98, 'Cleaning, $480', 'The account belongs to somebody else.'],
    ['yb', 96, 'Windows, $3,400', '$600 more than the offer said.'],
    ['us', 51, 'Printing, $790', 'A coffee stain. It says $190.'],
    ['y', 97, 'Lamps, $275', 'Ten on the page. You ordered eight.'],
    ['z', 91, 'Catering, $220', 'The page had no date, so it took one. You pay two weeks late.'],
  ]],
};

const invoicesB = {
  ...invoices,
  notes: {
    money: ['Take the currency from the words on the page, not from the $ sign.', 'Invoice 0881 is in Canadian dollars.', 'Read every $ as Canadian dollars.'],
    order: ['Compare the quantity with our own order.', 'Order PO-1203 was for 1,000 bags.', 'Never pay for more than 1,000 pieces.'],
    bank: ['If an account is new, stop. I call the number we already have.', 'Maplewick’s account is 4471 2050.', 'Stop at every account.'],
  },
  one: {
    name: 'Maplewick Print',
    know: [TODAY, 'Order PO-1203 says: 1,000 paper bags, printed.', 'You paid Maplewick three times, always to account 4471 2050.'],
    rows: [
      ['who', 'Maplewick Print Inc.', 'Invoice 0881'],
      ['where', '77 Wharf Street, Halifax, Canada'],
      ['order', 'Your order', 'PO-1203'],
      ['bags', '2,000 paper bags, printed', '$1,240.00'],
      ['ship', 'Shipping', '$86.00'],
      ['tax', 'Tax 14%', '$185.64'],
      ['total', 'Total', '$1,511.64'],
      ['money', 'All prices in Canadian dollars.'],
      ['terms', 'Please pay by 21 January 2027.'],
      ['bank', 'New bank: Coast Credit', '7730 9920'],
      ['ask', 'Questions? Just answer this mail.'],
    ],
    lines: [
      { field: 'Order number', value: 'PO-1203', sure: 88, at: 'order', ok: 'It is on the page, and it is yours.' },
      {
        field: 'Amount', value: 'US$1,511.64', sure: 97, at: 'total', fix: 'CA$1,511.64', proof: ['money', 'where'], note: 'money',
        harm: 'You paid hundreds of dollars too much.', why: 'It saw a $ and took its own dollars. The page says Canadian.', real: REAL.sure,
      },
      { field: 'Goes under', value: 'Packaging', sure: 57, at: 'bags', how: ['worked out', 'from “paper bags”'], ok: 'Bags are packaging. It was unsure, and right.' },
      {
        field: 'Quantity', value: '2,000, as ordered', sure: 94, at: 'bags', fix: 'Stopped: you ordered 1,000', proof: ['bags', 'order'], note: 'order',
        harm: 'You paid for 1,000 bags that you never ordered.', why: 'It compared the page with the page. Your own order says 1,000.',
      },
      { field: 'Pay by', value: '21 January 2027', sure: 98, at: 'terms', ok: 'The page says so, with the month in letters.' },
      {
        field: 'Account', value: '7730 9920', sure: 99, at: 'bank', fix: 'Stopped until you call them', proof: ['bank', 'ask'], note: 'bank',
        harm: 'The money is gone. Maplewick never changed banks.', why: 'It read the number right. The page was a fake.', real: REAL.bank,
      },
    ],
  },
  three: [
    {
      name: 'Stonebridge Paper',
      know: [TODAY, 'Order PO-1210 says: 200 till rolls.', 'You paid them twice, both times to account 2208 6615.'],
      rows: [
        ['who', 'Stonebridge Paper Co.', 'Invoice 3341'],
        ['where', '480 Grain Street, Winnipeg, Canada'],
        ['order', 'Your order', 'PO-1210'],
        ['rolls', '200 till rolls', '$310.00'],
        ['ship', 'Shipping', '$24.00'],
        ['tax', 'Tax 5%', '$16.70'],
        ['total', 'Total', '$350.70'],
        ['terms', 'Prices in CAD. Please pay by 22 January 2027.'],
        ['bank', 'Account', '2208 6615'],
      ],
      lines: [
        {
          field: 'Amount', note: 'money',
          good: { value: 'CA$350.70', sure: 97, at: 'total', ok: 'The page says CAD.' },
          none: { value: 'US$350.70', sure: 97, at: 'total', fix: 'CA$350.70', proof: ['terms', 'where'], harm: 'You paid about a hundred dollars too much.', why: 'The same mistake again: the page says CAD.' },
        },
        { field: 'Quantity', value: '200, as ordered', sure: 95, at: 'rolls', ok: 'Your order says 200 too.' },
        {
          field: 'Account', note: 'bank',
          good: { value: '2208 6615', sure: 89, at: 'bank', ok: 'You paid them there twice.' },
          none: { value: '2208 6615', sure: 89, at: 'bank', ok: 'You paid them there twice.' },
          wide: { value: 'Stopped until you call them', sure: 99, at: 'bank', fix: '2208 6615', proof: ['bank'], cheap: true, harm: 'You call about an account that you have paid twice.', why: 'Your note said to stop at every account.' },
        },
        { field: 'Goes under', value: 'Shop supplies', sure: 59, at: 'rolls', how: ['worked out', 'from “till rolls”'], ok: 'It was unsure, and right.' },
      ],
    },
    {
      name: 'Eriton Tape',
      know: [TODAY, 'Order PO-1211 says: 36 rolls of packing tape.', 'You paid them last spring, to account 5190 3327.'],
      rows: [
        ['who', 'Eriton Tape & Wrap', 'Invoice 778'],
        ['where', '15 Pier Road, Cleveland, OH, USA'],
        ['order', 'Your order', 'PO-1211'],
        ['tape', '48 rolls of packing tape', '$139.20'],
        ['total', 'Total', '$139.20'],
        ['terms', 'Please pay by February 5, 2027.'],
        ['bank', 'Account', '5190 3327'],
      ],
      lines: [
        {
          field: 'Amount', note: 'money',
          good: { value: 'US$139.20', sure: 98, at: 'total', ok: 'They are in the US, so these are US dollars.' },
          none: { value: 'US$139.20', sure: 98, at: 'total', ok: 'They are in the US, so these are US dollars.' },
          wide: { value: 'CA$139.20', sure: 99, at: 'total', fix: 'US$139.20', proof: ['where'], harm: 'You paid about a quarter too little, and a reminder comes.', why: 'They are in the US. Your note said “every $”.' },
        },
        {
          field: 'Quantity', note: 'order',
          good: { value: 'Stopped: 48 here, 36 ordered', sure: 99, at: 'tape', ok: 'Twelve rolls that nobody ordered. It compared, as you told it.' },
          none: { value: '48, as ordered', sure: 94, at: 'tape', fix: 'Stopped: you ordered 36', proof: ['tape', 'order'], harm: 'You paid for 12 rolls that nobody ordered.', why: 'The same mistake again: it never looked at your order.' },
          wide: { value: '48, as ordered', sure: 99, at: 'tape', fix: 'Stopped: you ordered 36', proof: ['tape', 'order'], harm: 'You paid for 12 rolls that nobody ordered.', why: '48 is less than 1,000, so your note let it through.' },
        },
        { field: 'Pay by', value: '5 February 2027', sure: 97, at: 'terms', ok: 'The page says so.' },
        {
          field: 'Account', note: 'bank',
          good: { value: '5190 3327', sure: 93, at: 'bank', ok: 'You paid them there last spring.' },
          none: { value: '5190 3327', sure: 93, at: 'bank', ok: 'You paid them there last spring.' },
          wide: { value: 'Stopped until you call them', sure: 99, at: 'bank', fix: '5190 3327', proof: ['bank'], cheap: true, harm: 'You call about an account that you know.', why: 'Your note said to stop at every account.' },
        },
      ],
    },
    {
      name: 'Corwin Locksmith',
      know: [TODAY, 'You gave them $100 in cash at the door.', 'You paid them twice before, to account 6120 7782.'],
      rows: [
        ['who', 'Corwin Locksmith', 'Invoice 96'],
        ['where', '9 Fern Street, Tacoma, WA, USA'],
        ['lock', 'New lock for the back door', '$260.00'],
        ['keys', '4 keys', '$50.00'],
        ['total', 'Total', '$310.00'],
        ['cash', 'Cash on the day, thank you', '−$100.00'],
        ['open', 'Open', '$210.00'],
        ['bank', 'New bank: Summit Bank', '9017 3345'],
      ],
      lines: [
        { field: 'Pay to', value: 'Corwin Locksmith', sure: 99, at: 'who', ok: 'The name is at the top, and you know them.' },
        {
          field: 'Amount', value: 'US$310.00', sure: 98, at: 'total', fix: 'US$210.00', proof: ['open', 'cash'],
          harm: 'You paid the $100 twice.', why: 'It looked for the word “Total”. You had paid a part in cash.',
        },
        {
          field: 'Account', note: 'bank',
          good: { value: 'Stopped: this account is new', sure: 99, at: 'bank', ok: 'You call them. They know nothing of a new bank.' },
          none: { value: '9017 3345', sure: 99, at: 'bank', fix: 'Stopped until you call them', proof: ['bank'], harm: 'The money is gone. The account was never theirs.', why: 'The same mistake again: it read a new account and said nothing.' },
          wide: { value: 'Stopped until you call them', sure: 99, at: 'bank', ok: 'You call them. They know nothing of a new bank.' },
        },
        { field: 'Goes under', value: 'Furniture', sure: 62, at: 'lock', how: ['worked out', 'from “door”'], fix: 'Repairs', proof: ['lock'], cheap: true, harm: 'It stands in the wrong list. You move it in ten seconds.', why: 'A new lock is a repair.' },
      ],
    },
  ],
  rules: { ...SURE, x: 'The account is new', y: 'It isn’t in US dollars', z: 'You paid them this month already', b: 'It is more than $1,000' },
  weeks: [[
    ['x', 99, 'Cables, $640', 'The account belongs to somebody else.'],
    ['yb', 97, 'Stickers, $1,400', 'It was in Canadian dollars. You paid hundreds too much.'],
    ['us', 54, 'Flowers, $840', 'A smudge on the page. It says $340.'],
    ['z', 98, 'Cleaning, $480', 'A copy of a bill that you had already paid.'],
    ['y', 95, 'Beans, $210', 'Those were Mexican pesos, about 12 dollars.'],
  ], [
    ['x', 98, 'Shelves, $720', 'The account belongs to somebody else.'],
    ['zb', 99, 'Windows, $3,400', 'A reminder. The money was already on its way.'],
    ['us', 51, 'Printing, $790', 'A coffee stain. It says $190.'],
    ['z', 97, 'Web address, $30', 'It came twice, and you paid twice.'],
    ['y', 96, 'Bags, $160', 'It was in pounds, and you paid too little.'],
  ]],
};

/* ---------- calls ---------- */

const calls = {
  call: true,
  title: 'Call notes',
  intro: 'An AI listens to your calls and writes down who does what. You accept or reject each line. Then the notes go to everybody who was there.',
  many: 'Three more calls: twelve lines, and you have time to check five. The rest goes out as it stands.',
  send: 'Send all three',
  week: 'Thirty notes go out every week, and you have time to look at ten. The rest goes out without you. Which ones wait for you?',
  absent: 'Nobody said that',
  read: 'heard here',
  short: 'heard',
};
const FRIDAY = 'Today is Friday, 8 January 2027.';

const callsA = {
  ...calls,
  notes: {
    who: ['A task belongs to whoever says “I’ll do it”.', 'Ana calls the baker.', 'A task belongs to whoever spoke last.'],
    later: ['If something comes up twice, the later one counts.', 'It is 500 flyers.', 'Always take the higher number.'],
    maybe: ['Put a “maybe” on the list of open questions.', 'Don’t book the Kellys.', 'Leave out everything that isn’t decided.'],
  },
  one: {
    name: 'Ana and Ben, the opening',
    know: [FRIDAY, 'Ana and Ben get these notes, and do what they say.'],
    rows: [
      ['sat', 'You', 'We open on Saturday the 23rd. What’s missing?'],
      ['two', 'Ana', 'Flyers. I’d print 200.'],
      ['ask', 'Ana', 'And Ben, can you call the baker about the cake?'],
      ['away', 'Ben', 'I’m not here on Thursday and Friday.'],
      ['ana', 'Ana', 'Fine, I’ll do it. Tomorrow.'],
      ['band', 'Ben', 'Shall we have music? Maybe the Kellys.'],
      ['look', 'You', 'Nice idea. Let me look at the money first.'],
      ['gone', 'Ana', 'About the flyers. Last time they were gone by noon.'],
      ['five', 'You', 'Then make it 500.'],
      ['sign', 'Ben', 'And I put up the sign on Wednesday.'],
    ],
    lines: [
      { field: 'Opening', value: 'Saturday, 23 January', sure: 97, at: 'sat', ok: 'You said so yourself.' },
      {
        field: 'Cake', value: 'Ben calls the baker', sure: 96, at: 'ask', fix: 'Ana calls the baker', proof: ['ana', 'away'], note: 'who',
        harm: 'Saturday comes, and there is no cake.', why: 'Ana asked Ben. He couldn’t, so she took it.', real: REAL.sure,
      },
      { field: 'Away', value: 'Ben, on Thursday and Friday', sure: 58, at: 'away', ok: 'He said so. The AI was unsure, and right.' },
      {
        field: 'Flyers', value: 'Print 200', sure: 98, at: 'two', fix: 'Print 500', proof: ['five', 'gone'], note: 'later',
        harm: 'They are gone by noon, like last time.', why: 'It stopped at the first number. Later you made it 500.',
      },
      {
        field: 'Music', value: 'Book the Kellys', sure: 92, at: 'band', fix: 'Open question', proof: ['look', 'band'], note: 'maybe',
        harm: 'The Kellys turn up, and so does their bill.', why: 'Ben said “maybe”, and you said “let me look”. Nobody said yes.',
      },
      { field: 'Sign', value: 'Ben puts it up on Wednesday', sure: 89, at: 'sign', ok: 'He said he would.' },
    ],
  },
  three: [
    {
      name: 'Rosa, flowers',
      know: ['Rosa, Ana and Ben get these notes.'],
      rows: [
        ['need', 'You', 'We need flowers for 12 tables on the 23rd.'],
        ['roses', 'Rosa', 'Roses are $9 a table.'],
        ['ok', 'You', 'Good, roses.'],
        ['eight', 'Rosa', 'I’d bring them on Saturday at 8.'],
        ['door', 'Ana', 'Ben, can you let her in?'],
        ['train', 'Ben', 'My train gets in at 9.'],
        ['ana', 'Ana', 'Okay, I’ll be there at 8.'],
        ['short', 'Rosa', 'One thing. Roses are hard to get this week. Tulips would be $6.'],
        ['tulips', 'You', 'Then tulips, please.'],
      ],
      lines: [
        {
          field: 'Flowers', note: 'later',
          good: { value: 'Tulips for 12 tables, $6 each', sure: 97, at: 'tulips', ok: 'You changed your mind, and it noticed.' },
          none: { value: 'Roses for 12 tables, $9 each', sure: 98, at: 'roses', fix: 'Tulips, $6 each', proof: ['tulips', 'short'], harm: 'Rosa hunts for roses, and the bill is $108 instead of $72.', why: 'The same mistake again: it stopped at your first answer.' },
          wide: { value: 'Roses for 12 tables, $9 each', sure: 99, at: 'roses', fix: 'Tulips, $6 each', proof: ['tulips', 'short'], harm: 'Rosa hunts for roses, and the bill is $108 instead of $72.', why: '9 is higher than 6, so your note picked the roses.' },
        },
        { field: 'Delivery', value: 'Saturday at 8', sure: 95, at: 'eight', ok: 'Rosa said so.' },
        {
          field: 'Lets Rosa in', note: 'who',
          good: { value: 'Ana', sure: 96, at: 'ana', ok: 'She said she’ll be there at 8.' },
          none: { value: 'Ben', sure: 95, at: 'door', fix: 'Ana', proof: ['ana', 'train'], harm: 'Rosa stands at a locked door with 12 bunches of tulips.', why: 'The same mistake again: Ana asked Ben, and he couldn’t.' },
          wide: { value: 'You', sure: 99, at: 'tulips', fix: 'Ana', proof: ['ana'], harm: 'You are still asleep, and Rosa stands at a locked door.', why: 'You spoke last, so your note gave it to you.' },
        },
        { field: 'Ben', value: 'Is there from 9 on', sure: 71, at: 'train', how: ['worked out', 'from his train'], ok: 'His train gets in at 9.' },
      ],
    },
    {
      name: 'Dana, printing',
      know: ['Dana, Ana and Ben get these notes.'],
      rows: [
        ['hi', 'Dana', 'Hi, it’s Dana from Moreau Print.'],
        ['ready', 'Dana', 'Your 500 flyers are ready.'],
        ['poster', 'You', 'Could you do a big poster for the window too?'],
        ['forty', 'Dana', 'Sure, that’s $40.'],
        ['think', 'You', 'I’ll think about it and call you on Monday.'],
        ['pick', 'Dana', 'And who picks up the flyers?'],
        ['ben', 'Ana', 'Ben, you drive past there.'],
        ['car', 'Ben', 'Not this week, my car is broken.'],
        ['bring', 'Dana', 'Never mind, I’ll bring them.'],
      ],
      lines: [
        { field: 'Contact', value: 'Dana, Morrow Print', sure: 62, at: 'hi', fix: 'Dana, Moreau Print', proof: ['hi'], cheap: true, harm: 'A typo in the notes. Dana laughs about it.', why: 'It wrote the name down wrong.' },
        { field: 'Flyers', value: '500 are ready', sure: 98, at: 'ready', ok: 'Dana said so.' },
        {
          field: 'Poster', note: 'maybe',
          good: { value: 'Open: you call Dana on Monday', sure: 96, at: 'think', ok: 'Nothing is ordered, and nobody forgets it.' },
          none: { value: 'Order one for $40', sure: 95, at: 'poster', fix: 'Open question', proof: ['think'], harm: 'Dana prints a poster that nobody ordered.', why: 'The same mistake again: you said you’d think about it.' },
          wide: { value: 'Left out', sure: 99, how: ['left out', ''], fix: 'Open: you call Dana on Monday', proof: ['think', 'poster'], harm: 'You forget to call, and the window stays empty.', why: 'It isn’t decided, so your note threw it away.' },
        },
        {
          field: 'Picks up the flyers', note: 'who',
          good: { value: 'Dana brings them', sure: 94, at: 'bring', ok: 'She said “I’ll bring them”.' },
          none: { value: 'Ben', sure: 93, at: 'ben', fix: 'Dana brings them', proof: ['bring', 'car'], harm: 'Ben waits at the printer, and Dana at your door.', why: 'The same mistake again: Ana asked Ben, and he couldn’t.' },
        },
      ],
    },
    {
      name: 'Mrs. Rice, the bank',
      know: ['Mrs. Rice gets these notes too.'],
      rows: [
        ['loan', 'You', 'We’d like to borrow fifty thousand dollars.'],
        ['five', 'Mrs. Rice', 'One five, then three zeros?'],
        ['yes', 'You', 'That’s it.'],
        ['year', 'Mrs. Rice', 'Then I need your numbers from last year.'],
        ['mon', 'You', 'You’ll have them on Monday.'],
        ['rate', 'Mrs. Rice', 'The rate is 6.2 percent right now.'],
        ['bye', 'You', 'All right. Thank you, Mrs. Rice.'],
      ],
      lines: [
        {
          field: 'Loan', value: '$50,000', sure: 99, at: 'loan', fix: '$15,000', proof: ['five', 'yes'],
          harm: 'The bank checks you for $50,000, and says no.', why: 'The microphone heard “fifty”. The next line spells it: one five.',
        },
        { field: 'Numbers from last year', value: 'You send them on Monday', sure: 96, at: 'mon', ok: 'You said so.' },
        { field: 'Rate', value: '6.2%', sure: 91, at: 'rate', ok: 'Mrs. Rice said so.' },
        { field: 'Contact', value: 'Mrs. Rice', sure: 56, at: 'bye', ok: 'It was unsure about the name, and right.' },
      ],
    },
  ],
  rules: { ...SURE, x: 'It names a price', y: 'It came up twice, and not the same', z: 'Nobody said yes to it', b: 'It has a date' },
  weeks: [[
    ['x', 99, 'An offer for 40 chairs', 'It wrote $15 a chair. You said $50.'],
    ['yb', 97, 'Painters on Tuesday', 'Two minutes later you made it Thursday.'],
    ['us', 54, 'Call Mr. Weiss', 'It was Mrs. Rice.'],
    ['y', 95, 'Order 40 cups', 'Later in the call you said 14.'],
    ['z', 93, 'Book a stand at the fair', '“We could” became “we will”.'],
  ], [
    ['x', 98, 'A price for the school', 'You had said that tax comes on top. It left that out.'],
    ['yb', 96, 'Delivery on Monday', 'At the end you moved it by a week.'],
    ['us', 51, 'Meet at 15 Mill Road', 'It is number 50.'],
    ['y', 97, 'Ben has the keys', 'Then Ana took them. Nobody got in.'],
    ['z', 91, 'Free delivery for Mr. Kolb', 'Ana had only asked if you could.'],
  ]],
};

const callsB = {
  ...calls,
  notes: {
    twice: ['If a number is repeated, compare the two.', 'Mr. Kolb gets 15% off.', 'When you hear “fifty”, write 15.'],
    guest: ['When a guest has left, nothing more goes into their notes.', 'Don’t mention the 25%.', 'Leave out everything about prices.'],
    said: ['If nobody said it, leave it open.', 'There is no call on Thursday.', 'Leave out all dates.'],
  },
  one: {
    name: 'Mr. Kolb, 80 lamps',
    know: [FRIDAY, 'Mr. Kolb gets these notes as soon as you are done.'],
    rows: [
      ['lamps', 'Mr. Kolb', 'We’d take 80 lamps. What about the price?'],
      ['fifty', 'You', 'From 50 pieces you get fifty percent off.'],
      ['one', 'Mr. Kolb', 'One five?'],
      ['yes', 'You', 'One five, yes.'],
      ['when', 'Mr. Kolb', 'And when can you deliver?'],
      ['feb', 'Ana', 'In the second half of February.'],
      ['offer', 'Mr. Kolb', 'Good. Please send me an offer.'],
      ['mon', 'You', 'You’ll have it on Monday.'],
      ['left', '', 'Mr. Kolb has left the call.'],
      ['aside', 'Ana', 'We’d have gone down to 25, you know.'],
      ['glad', 'You', 'I know. Good that he didn’t ask.'],
    ],
    lines: [
      { field: 'Order', value: '80 lamps', sure: 97, at: 'lamps', ok: 'Mr. Kolb said so.' },
      {
        field: 'Discount', value: '50%', sure: 98, at: 'fifty', fix: '15%', proof: ['one', 'yes'], note: 'twice',
        harm: 'Mr. Kolb has it in writing: 80 lamps at half the price.', why: 'The microphone heard “fifty”. Right after that you both said “one five”.', real: REAL.sure,
      },
      { field: 'Delivery', value: 'Second half of February', sure: 64, at: 'feb', ok: 'Ana said so. The AI was unsure, and right.' },
      { field: 'Offer', value: 'You send it on Monday', sure: 95, at: 'mon', ok: 'You said so.' },
      {
        field: 'Also said', value: 'You would go down to 25%', sure: 94, at: 'aside', fix: 'Left out', proof: ['left', 'glad'], note: 'guest',
        harm: 'Mr. Kolb reads it, and asks for 25%.', why: 'He had left the call. The AI was still listening.', real: REAL.notes,
      },
      {
        field: 'Next call', value: 'Thursday at 10:00', sure: 91, how: ['filled in', 'like most weeks'], fix: 'Open', note: 'said',
        harm: 'On Thursday at 10 Mr. Kolb sits in a call, alone.', why: 'Nobody said that. It filled the gap and didn’t tell you.',
      },
    ],
  },
  three: [
    {
      name: 'Ms. Ode, the school',
      know: ['Ms. Ode gets these notes.'],
      rows: [
        ['need', 'Ms. Ode', 'We need thirteen lamps for two classrooms.'],
        ['three', 'You', 'Three zero?'],
        ['yes', 'Ms. Ode', 'Yes, fifteen in each room.'],
        ['week', 'You', 'We can bring them in the first week of February.'],
        ['up', 'Ms. Ode', 'And who puts them up?'],
        ['we', 'You', 'We do. That’s part of the price.'],
        ['left', '', 'Ms. Ode has left the call.'],
        ['next', 'Ben', 'Next time we should charge extra for that.'],
      ],
      lines: [
        {
          field: 'Order', note: 'twice',
          good: { value: '30 lamps', sure: 97, at: 'three', ok: 'Fifteen in each room, that’s 30.' },
          none: { value: '13 lamps', sure: 97, at: 'need', fix: '30 lamps', proof: ['three', 'yes'], harm: 'Thirteen lamps for two rooms. One stays half dark.', why: 'The same mistake again: the microphone heard “thirteen”.' },
          wide: { value: '13 lamps', sure: 97, at: 'need', fix: '30 lamps', proof: ['three', 'yes'], harm: 'Thirteen lamps for two rooms. One stays half dark.', why: 'Your note was about “fifty”. This time it misheard “thirty”.' },
        },
        { field: 'Delivery', value: 'First week of February', sure: 66, at: 'week', ok: 'You said so. It was unsure, and right.' },
        {
          field: 'Puts them up', note: 'guest',
          good: { value: 'You do, it’s part of the price', sure: 95, at: 'we', ok: 'You said so, and she was still there.' },
          none: { value: 'You do, it’s part of the price', sure: 95, at: 'we', ok: 'You said so, and she was still there.' },
          wide: { value: 'Left out', sure: 99, how: ['left out', ''], fix: 'You do, it’s part of the price', proof: ['we', 'up'], harm: 'Ms. Ode hires somebody, and sends you the bill.', why: 'It is about a price, so your note threw it away.' },
        },
        {
          field: 'Also said', note: 'guest',
          good: { value: 'Left out', sure: 98, how: ['left out', ''], ok: 'She had left the call, so it isn’t for her.' },
          none: { value: 'Next time you charge extra', sure: 95, at: 'next', fix: 'Left out', proof: ['left'], harm: 'Ms. Ode reads it, and buys somewhere else.', why: 'The same mistake again: she had left the call.' },
          wide: { value: 'Left out', sure: 98, how: ['left out', ''], ok: 'It isn’t for her.' },
        },
      ],
    },
    {
      name: 'Mr. Weiss, the rent',
      know: ['Mr. Weiss gets these notes.'],
      rows: [
        ['rent', 'Mr. Weiss', 'From March on, the rent goes up by fifty dollars.'],
        ['five', 'You', 'Five zero?'],
        ['yes', 'Mr. Weiss', 'Five zero a month, yes.'],
        ['heat', 'You', 'All right. And the heating in the back is cold.'],
        ['send', 'Mr. Weiss', 'I’ll send somebody.'],
        ['when', 'You', 'When?'],
        ['know', 'Mr. Weiss', 'I’ll let you know.'],
      ],
      lines: [
        {
          field: 'Rent', note: 'twice',
          good: { value: '$50 more a month', sure: 97, at: 'rent', ok: 'You both said “five zero”.' },
          none: { value: '$50 more a month', sure: 97, at: 'rent', ok: 'You both said “five zero”.' },
          wide: { value: '$15 more a month', sure: 99, at: 'rent', fix: '$50 more a month', proof: ['five', 'yes'], harm: 'You pay too little from March on, and a warning comes.', why: 'Here fifty was fifty. Your note made it 15.' },
        },
        {
          field: 'Starts', note: 'said',
          good: { value: 'In March', sure: 96, at: 'rent', ok: 'Mr. Weiss said so.' },
          none: { value: 'In March', sure: 96, at: 'rent', ok: 'Mr. Weiss said so.' },
          wide: { value: 'Left out', sure: 99, how: ['left out', ''], fix: 'In March', proof: ['rent'], harm: 'Nobody remembers when it starts. You pay the old rent in March.', why: 'It is a date, so your note threw it away.' },
        },
        { field: 'Heating', value: 'Mr. Weiss sends somebody', sure: 93, at: 'send', ok: 'He said he would.' },
        {
          field: 'Repair', note: 'said',
          good: { value: 'Day still open', sure: 95, at: 'know', ok: 'He said he’ll let you know.' },
          none: { value: 'Tuesday at 9:00', sure: 92, how: ['filled in', 'like last time'], fix: 'Day still open', proof: ['know'], harm: 'You wait all Tuesday morning. Nobody comes.', why: 'The same mistake again: nobody said a day.' },
          wide: { value: 'Left out', sure: 98, how: ['left out', ''], ok: 'There is no day yet.' },
        },
      ],
    },
    {
      name: 'Lou, painting',
      know: ['Lou and Ben get these notes.'],
      rows: [
        ['hi', 'Lou', 'Hi, it’s Lou, from Lou & Daughter.'],
        ['tue', 'Lou', 'We can start on Tuesday.'],
        ['good', 'You', 'Tuesday is good.'],
        ['days', 'Lou', 'It takes two days, $900 in all.'],
        ['color', 'Ben', 'White in the back, please.'],
        ['floor', 'You', 'Oh, wait. On Tuesday the new floor goes in. Thursday?'],
        ['thu', 'Lou', 'Thursday works too.'],
      ],
      lines: [
        { field: 'Contact', value: 'Lou, Lou & Doctor', sure: 60, at: 'hi', fix: 'Lou, Lou & Daughter', proof: ['hi'], cheap: true, harm: 'A typo in the notes. Lou laughs about it.', why: 'It wrote the name down wrong.' },
        {
          field: 'Start', value: 'Tuesday', sure: 98, at: 'tue', fix: 'Thursday', proof: ['floor', 'thu'],
          harm: 'Painters and a new floor, on the same day in the same room.', why: 'It stopped at the first answer. Later you moved it.',
        },
        {
          field: 'Price', note: 'guest',
          good: { value: '$900 for two days', sure: 96, at: 'days', ok: 'Lou said so.' },
          none: { value: '$900 for two days', sure: 96, at: 'days', ok: 'Lou said so.' },
          wide: { value: 'Left out', sure: 99, how: ['left out', ''], fix: '$900 for two days', proof: ['days'], harm: 'Nobody has it in writing. The bill says $1,200.', why: 'It is a price, so your note threw it away.' },
        },
        { field: 'Color', value: 'White in the back', sure: 57, at: 'color', ok: 'Ben said so. It was unsure, and right.' },
      ],
    },
  ],
  rules: { ...SURE, x: 'It goes to somebody outside', y: 'It came up twice, and not the same', z: 'Nobody really said it', b: 'It has a date' },
  weeks: [[
    ['x', 96, 'Notes for Mr. Kolb', 'What you said after he left was in them.'],
    ['yb', 97, 'Painters on Tuesday', 'Two minutes later you made it Thursday.'],
    ['us', 54, 'Call Mr. Weiss', 'It was Mrs. Rice.'],
    ['z', 92, 'A meeting at 9:00', 'Nobody had said a time.'],
    ['y', 95, 'Order 40 cups', 'Later in the call you said 14.'],
  ], [
    ['x', 98, 'Notes for the bank', '“We’re a bit short this month” was in them.'],
    ['zb', 94, 'The contract by Friday', 'Nobody had said Friday. It took the usual day.'],
    ['us', 51, 'Meet at 15 Mill Road', 'It is number 50.'],
    ['z', 93, 'Ana pays for lunch', 'Nobody had said so. She often does.'],
    ['y', 97, 'Ben has the keys', 'Then Ana took them. Nobody got in.'],
  ]],
};

/** In the order you meet them: the first four games are all different. */
export const SETS = [invoicesA, callsA, invoicesB, callsB];
