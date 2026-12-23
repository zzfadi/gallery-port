// What people ask for in lab 6, "Skill, plugin or app?", the skill you describe, and the box you pack.
//
// ASKS: { who, says, fits, why, ask, skill, plugin, app }
//   fits     what they need: ask (nothing to build), skill, plugin or app. What they call it themselves is often wrong.
//   the rest what comes of it if you do that instead
// WAKES: { name, brief, parts, test, week }
//   parts    [sentence, tag] of a description. A third entry, 'not', means that it keeps the skill asleep. No tag: it says how, and not when.
//   test, week  [message, should the skill wake up, tags of what is in the message]. `name`: the name of the skill alone is enough
// BOXES: { brief, name, files }
//   files    { file, shows, do, bad, why, real }. `do` is what fits: in, fix or out. `bad` says what the others would lead to;
//            what is missing there does no harm.

export const REAL = {
  keys: ['A report from 2026 counted 24,008 keys in such files on public GitHub.', 'https://blog.gitguardian.com/the-state-of-secrets-sprawl-2026/'],
  length: ['The open standard for skills recommends less than 500 lines, and more files for the rest.', 'https://agentskills.io/specification'],
};

export const ASKS = [
  {
    who: 'Mia, shop',
    says: 'Our release notes always sound different. Can you build us an app that writes them our way? Short, friendly, the fixes at the end.',
    fits: 'skill',
    why: '“Our way” is know-how. The agent can write and read your code already, so a page of text is enough.',
    ask: 'The first notes were good. On Thursday Mia explained it all again, and now Tom does.',
    plugin: 'It works: a box with a single page in it. The page alone does the same.',
    app: 'There is a window with one button now. Everybody still asks the agent.',
  },
  {
    who: 'Jonas, sales',
    says: 'I need a skill that tells the five of us who hasn’t paid yet. It’s all in our bookkeeping, Ledgerly. The agent has never been in there.',
    fits: 'plugin',
    why: 'Know-how doesn’t open Ledgerly. That takes a tool, and a plugin brings it along for all five.',
    ask: 'It says: “I can’t see your bookkeeping.”',
    skill: 'It knows very well what to look up in Ledgerly. It has no way in.',
    app: 'Now there are two places for bookkeeping. Nobody asked for the second one.',
  },
  {
    who: 'Ada, canteen',
    says: 'My cooks should see what is running out, on the tablet in the kitchen. They have their hands full, so no chatting.',
    fits: 'app',
    why: 'The cooks look at something and don’t talk to an agent. That takes a place with a screen.',
    ask: 'It tells you. The cooks still ask you.',
    skill: 'The agent knows everything about your stock now. The cooks don’t talk to it.',
    plugin: 'It’s in your agent now. The tablet in the kitchen is still dark.',
  },
  {
    who: 'Leo, at home',
    says: 'Can we make a plugin that puts these 12 old recipes into one file? After that we don’t need it any more.',
    fits: 'ask',
    why: 'It happens once. Say what you want, and it’s done before the plugin has a name.',
    skill: 'You wrote a page about how to do it. Doing it would have been shorter.',
    plugin: 'You packed it and installed it, and it was used once.',
    app: 'There is an app now, for 12 recipes.',
  },
  {
    who: 'Priya, support',
    says: 'All 30 of us answer complaints. We want the same steps, and a way into our help center, in whatever agent each of us uses.',
    fits: 'plugin',
    why: 'Steps, and a way into the help center, for 30 people with different agents: that’s a box with both in it.',
    ask: 'Thirty people explain the same thing thirty times.',
    skill: 'All 30 have the steps now. Not one of the agents gets into the help center.',
    app: 'There is one more window now. The agents that people work with know nothing about it.',
  },
  {
    who: 'Sam, clinic',
    says: 'The agent should look through the X-rays at night. In the morning three doctors accept or reject what it found, and we have to keep a record.',
    fits: 'app',
    why: 'Three people decide on the same list, and it’s kept. That’s a place to work, with the agent behind it.',
    ask: 'It looked at one X-ray, once.',
    skill: 'The agent knows what to look for now. Where do the doctors accept and reject?',
    plugin: 'The agent gets at the X-rays now. The doctors still have nowhere to look.',
  },
  {
    who: 'Nora, lawyer',
    says: 'I check contracts in eleven steps, always in the same order. I paste them into the chat each time. Is there a plugin for that?',
    fits: 'skill',
    why: 'You paste it each time, so it’s know-how. As a skill, the agent fetches it by itself.',
    ask: 'That’s what you do already, each time.',
    plugin: 'It works: a box with a single page in it. The page alone does the same.',
    app: 'Eleven steps on a screen. The contract is still in the chat.',
  },
  {
    who: 'Omar, office',
    says: 'What does “escrow” mean? I think we need a skill for questions like that.',
    fits: 'ask',
    why: 'It knows that already. A skill is for what it can’t know, like how you do things.',
    skill: 'First it reads your page about words. Then it says what it knew anyway.',
    plugin: 'You packed a dictionary. The agent had one in its head.',
    app: 'You have a dictionary with a screen now. There were some already.',
  },
  {
    who: 'Ben, agency',
    says: 'Once a month the agent should turn the numbers into slides, the way our boss likes them. It can already get at the numbers.',
    fits: 'skill',
    why: 'It has the tool already. What it lacks is how your boss likes the slides.',
    ask: 'January was good. In February you explain it all again.',
    plugin: 'It works. The tool in the box is one that the agent had already.',
    app: 'Now the boss has to log in somewhere to see slides.',
  },
  {
    who: 'Zoe, coach',
    says: '200 parents want to see on their phone when the training is, and sign up their child. A skill would do, right?',
    fits: 'app',
    why: '200 people see the same plan and change it. None of them wants an agent for that.',
    ask: '200 parents write to you, as before.',
    skill: 'Your agent knows the plan by heart. The parents don’t have your agent.',
    plugin: '200 parents would need an agent first, to put the plugin in.',
  },
  {
    who: 'Iris, manager',
    says: 'I wrote three skills, and connected our calendar and our tickets. My ten colleagues want exactly that, without losing an afternoon.',
    fits: 'plugin',
    why: 'Three skills and two tools in one box: installed once, and the same for all ten.',
    ask: 'Their agents have never heard of any of it.',
    skill: 'They copy three pages, and lose the afternoon to the two connections.',
    app: 'They get another window. They wanted their own agent to know more.',
  },
  {
    who: 'Paul, at home',
    says: 'My landlord wrote me a letter, and I don’t understand it. Should we build an app that explains letters?',
    fits: 'ask',
    why: 'It’s one letter, and the agent can explain it right now.',
    skill: 'You described how to explain letters. The agent could do that before.',
    plugin: 'The box is ready. The letter still lies there.',
    app: 'The app needs two more weeks. The landlord wanted an answer by Friday.',
  },
];

export const WAKES = [
  {
    name: 'release-notes',
    brief: 'Mia’s skill is written. It lies next to 40 others. The agent sees only their names and descriptions, and by them it decides which one to fetch.',
    parts: [
      ['Helps with texts.', 'text'],
      ['Short, friendly, the fixes at the end.', ''],
      ['Use it when somebody wants to tell customers what is new.', 'news'],
      ['Use it for all files in docs/.', 'docs'],
      ['Use it for “the thing for Thursday”.', 'copied'],
      ['Not for messages inside the team.', 'team', 'not'],
    ],
    test: [
      ['Write the release notes for version 2.4.', true, 'text name news'],
      ['What do we tell customers about the new checkout?', true, 'text news'],
      ['Can you do the thing for Thursday? Like last time.', true, 'copied'],
      ['What did we ship this month? I want to tell our customers.', true, 'news'],
      ['Release notes just for us: what broke in 2.4?', false, 'text name team'],
      ['Fix the typo in docs/setup.md.', false, 'text docs'],
      ['Make this mail to my landlord shorter.', false, 'text'],
      ['Which version are we on?', false, ''],
    ],
    week: [
      ['We’re live with 2.5. Write it up for our customers.', true, 'text news'],
      ['Release notes, please. Same as always.', true, 'text name news'],
      ['Two sentences for the newsletter: what’s new in 2.5?', true, 'text news'],
      ['I need the text for the app store, for the new version.', true, 'text news'],
      ['Can you move the thing for Thursday to Friday?', false, 'copied'],
      ['Release notes for the team: what do we have to watch in 2.5?', false, 'text name team'],
      ['Rewrite docs/install.md, nobody understands it.', false, 'text docs'],
      ['Who is working on the thing for Thursday?', false, 'copied'],
    ],
  },
  {
    name: 'contract-check',
    brief: 'Nora’s eleven steps are a skill now. It lies next to 40 others. The agent sees only their names and descriptions, and by them it decides which one to fetch.',
    parts: [
      ['Helps with legal questions.', 'legal'],
      ['Eleven steps, always in the same order.', ''],
      ['Use it before somebody signs or agrees to something.', 'sign'],
      ['Use it for all PDFs.', 'pdf'],
      ['Use it for a “quick look”.', 'copied'],
      ['Not for contracts that are signed already.', 'old', 'not'],
    ],
    test: [
      ['Check this contract before I sign it on Monday.', true, 'legal name sign'],
      ['Our new supplier sent their terms. Can I say yes?', true, 'legal sign'],
      ['Quick look, please? The landlord is waiting.', true, 'copied'],
      ['The freelancer wants my signature today. Anything odd in here?', true, 'legal sign'],
      ['Check when our contract with the gym ends.', false, 'legal name old'],
      ['Put the pages of this PDF in the right order.', false, 'pdf'],
      ['What does “liability” mean?', false, 'legal'],
      ['Which room is free at three?', false, ''],
    ],
    week: [
      ['They want an answer to this offer by noon. Can I agree?', true, 'legal sign'],
      ['Check the contract with the printer, we want to sign on Tuesday.', true, 'legal name sign'],
      ['Is there anything in this lease that I’ll regret?', true, 'legal sign'],
      ['The bank sent the papers for the loan. What do I have to know before I sign?', true, 'legal sign'],
      ['A quick look at my slides, please?', false, 'copied'],
      ['Check which of our contracts end this year.', false, 'legal name old'],
      ['Make a picture out of this PDF.', false, 'pdf'],
      ['Do I have to pay this parking ticket?', false, 'legal'],
    ],
  },
];

export const BOXES = [
  {
    name: 'Priya’s plugin',
    brief: 'Priya’s plugin for complaints works on her computer. Now it goes to 30 colleagues. Look at each file that lies in her folder: does it go into the box?',
    done: '30 colleagues installed it',
    files: [
      { file: 'plugin.json', shows: ['"name": "complaints",', '"keywords": ["complaint", "refund", "angry"]'], do: 'in', bad: { out: 'Without this file Kiro can’t install the box.' }, why: 'It says what is in the box, and at which words the agent opens it.' },
      { file: 'skills/complaints/SKILL.md', shows: ['# A complaint, step by step', '1. Say what went wrong, in one sentence.'], do: 'in', bad: { out: 'The steps are missing. That’s what they wanted.' }, why: 'The steps are what they asked for.' },
      { file: 'mcp.json', shows: ['"url": "https://help.example.com/mcp",', '"HELP_CENTER_KEY": "hc_live_8Fk29xQm"'], do: 'fix', bad: { in: 'Priya’s key is with 30 people now, and with everybody who finds the box.', out: 'Not one agent gets into the help center.' }, why: 'The tool has to go in, and the key has to go out. “${HELP_CENTER_KEY}” stands there now, and each one puts in their own.', real: REAL.keys },
      { file: 'skills/complaints-old/SKILL.md', shows: ['# A complaint, step by step', '1. Apologize three times.'], do: 'out', bad: { in: 'Two skills for the same thing. Every other complaint gets the old steps.', fix: 'Two skills for the same thing, however good the old one is.' }, why: 'One thing, one skill. Otherwise the agent has to guess.' },
      { file: 'scripts/report.sh', shows: ['# every Monday, for the team', 'cd /Users/priya/Desktop/support'], do: 'fix', bad: { in: 'On 30 computers: “No such folder”.', out: 'The report on Mondays is missing.' }, why: 'The folder is only on Priya’s computer. Now the script works from where it lies.' },
      { file: 'examples/complaints-2026.csv', shows: ['Maria Keller, 14 Elm Street, "Still no refund"', 'Jan Novak, 3 Mill Road, "Wrong size again"'], do: 'out', also: 'fix', bad: { in: '412 customers are in there, with their names and addresses.' }, why: 'Those are real people. Made-up examples do the same.' },
      { file: 'skills/our-tone/SKILL.md', shows: ['# How we sound', 'Short. Never “unfortunately”. No jokes.'], do: 'in', bad: { out: 'The answers have the right steps, and sound like a machine.' }, why: 'No agent can guess how you sound.' },
      { file: 'notes.md', shows: ['ask Tim why he hates the new form', 'talk to boss about raise (May?)'], do: 'out', bad: { in: '30 people know now that Priya wants a raise.', fix: 'You tidied up her notes. Nobody needs them.' }, why: 'Those are notes to herself.' },
    ],
  },
  {
    name: 'Nora’s plugin',
    brief: 'Two other law offices want to check contracts like Nora, so her skill becomes a plugin. Look at each file that lies in her folder: does it go into the box?',
    done: 'Two offices installed it',
    files: [
      { file: 'plugin.json', shows: ['"name": "contract-check",', '"description": "Checks contracts before you sign."'], do: 'in', bad: { out: 'Without this file Kiro can’t install the box.' }, why: 'It says what is in the box.' },
      { file: '.env', shows: ['ARCHIVE_USER=nora', 'ARCHIVE_PASSWORD=Sunflower-77'], do: 'out', also: 'fix', bad: { in: 'Two offices have Nora’s password now, and so does everybody who finds the box.' }, why: 'Passwords stay at home. Each office has its own.', real: REAL.keys },
      { file: 'skills/contract-check/SKILL.md', shows: ['3. Look for dates that nobody can keep.', '4. Ask Nora if the price is normal.'], do: 'fix', bad: { in: 'At step 4, every agent in three offices asks for Nora.', out: 'The eleven steps are missing. That’s what they wanted.' }, why: 'Step 4 was only in Nora’s head. Now her price list is in there.' },
      { file: 'mcp.json', shows: ['"archive": {', '  "url": "http://localhost:3000/mcp" }'], do: 'fix', bad: { in: '“localhost” means “this computer”. In the other offices nothing is running there.', out: 'The agents can’t look into the archive for older contracts.' }, why: 'It only worked on Nora’s own computer. Now each office puts in its own archive.' },
      { file: 'examples/lease-roth.pdf', shows: ['Lease between Adam Roth and', 'Elm Street Homes, signed 3 June 2026'], do: 'out', also: 'fix', bad: { in: 'A client’s contract lies in two other offices now.' }, why: 'That’s a client’s real contract. A made-up one explains it just as well.' },
      { file: 'skills/all-about-law/SKILL.md', shows: ['# Everything I know', '4,120 lines, 61,000 words'], do: 'out', also: 'fix', bad: { in: 'The agent fetches 61,000 words to answer a small question.' }, why: 'Too much at once. What the eleven steps need is in their own skill, and more could go into files that it opens only when needed.', real: REAL.length },
      { file: 'skills/contract-check/words.md', shows: ['“Best efforts”: means less than it sounds.', '“Time is of the essence”: one day late counts.'], do: 'in', bad: { out: 'The steps say “see words.md”, and there is no such file.' }, why: 'It’s Nora’s own experience, in a file that the skill opens when it needs it.' },
      { file: 'README.md', shows: ['What it checks, and what it doesn’t.', 'It reads your archive. It changes nothing.'], do: 'in', bad: { out: 'Both offices call, and ask what it does with their archive.' }, why: 'Before people let something in, they want to know what it may do.' },
    ],
  },
];
