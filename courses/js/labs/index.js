// The labs: what each one is called, how the phone is held, and where its code lives.
// `mins`: how long it takes. `wide`: always played sideways. `dense`: on a computer its text is as small as in the tool it shows.
// A lab's module exports one function: (ctx) => stop. See README, "Add a lab".

const wrap = (inner, box = '0 0 360 280') => `<svg viewBox="${box}" preserveAspectRatio="xMidYMid meet">${inner}</svg>`;

export const LABS = {
  swap: {
    title: 'One swap',
    line: 'These agents fail at their job, each one because of a single part. Read what they did, and change that part.',
    short: 'Find the part that is wrong',
    mins: 7,
    wide: false,
    dense: true,
    load: () => import('./swap.js'),
    art: wrap(`<rect x="22" y="22" width="316" height="236" rx="20" fill="#0F1219"/>
      <g fill="#F1EFE9"><rect x="44" y="46" width="150" height="8" rx="4" opacity=".55"/><rect x="44" y="65" width="96" height="8" rx="4" opacity=".28"/></g><rect x="44" y="86" width="206" height="8" rx="4" fill="#F39A84"/>
      <g fill="#1B202D"><rect x="38" y="112" width="284" height="38" rx="10"/><rect x="38" y="157" width="284" height="38" rx="10" fill="#FFE07F"/><rect x="38" y="202" width="284" height="38" rx="10"/></g>
      <g font-family="Figtree, sans-serif" font-size="15"><g fill="#A9AEBD"><text x="52" y="136">Model</text><text x="52" y="226">Tools</text></g><text x="52" y="181" fill="#5E4E12">Harness</text>
      <g font-weight="600" fill="#F1EFE9"><text x="122" y="136">Small, quick</text><text x="122" y="226">Browser</text><text x="122" y="181" fill="#0F1219">Waits for you</text></g></g>
      <path d="M288 170h16l-5-5M306 182h-16l5 5" fill="none" stroke="#0F1219" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`),
  },
  gate: {
    title: 'The gate',
    line: 'An agent works for you and asks before each step. Allow what helps. Stop what would break something.',
    short: 'What may an agent do?',
    mins: 6,
    wide: false,
    dense: true,
    load: () => import('./gate.js'),
    art: wrap(`<rect x="22" y="26" width="316" height="226" rx="20" fill="#0F1219"/>
      <g fill="#F1EFE9"><rect x="44" y="50" width="96" height="8" rx="4" opacity=".55"/><rect x="44" y="70" width="168" height="8" rx="4" opacity=".28"/><rect x="44" y="90" width="132" height="8" rx="4" opacity=".28"/></g>
      <rect x="38" y="116" width="284" height="120" rx="14" fill="#1B202D" stroke="#F1EFE9" stroke-opacity=".16" stroke-width="2"/>
      <rect x="52" y="130" width="256" height="42" rx="9" fill="#0F1219"/><text x="66" y="157" font-family="JetBrains Mono, monospace" font-size="16" fill="#F1EFE9">mv Contracts /tmp/</text>
      <g font-family="Figtree, sans-serif" font-weight="600" font-size="15" text-anchor="middle"><rect x="52" y="184" width="76" height="38" rx="9" fill="#F1EFE9"/><text x="90" y="208" fill="#0F1219">Allow</text>
      <g fill="none" stroke="#F1EFE9" stroke-opacity=".4" stroke-width="2"><rect x="137" y="185" width="98" height="36" rx="9"/><rect x="245" y="185" width="62" height="36" rx="9"/></g><text x="186" y="208" fill="#F1EFE9">Always</text><text x="276" y="208" fill="#F1EFE9">Deny</text></g>`),
  },
  sort: {
    title: 'Skill, plugin or app?',
    line: 'People ask you for things, and often for the wrong one. Decide what they need, make it work, and pack it for others.',
    short: 'What do they really need?',
    mins: 6,
    wide: false,
    dense: true,
    load: () => import('./sort.js'),
    art: wrap(`<rect x="22" y="22" width="316" height="236" rx="20" fill="#0F1219"/>
      <g font-family="Figtree, sans-serif" font-size="16" fill="#F1EFE9"><text x="44" y="58">“I need a skill that tells the</text><text x="44" y="80">five of us who hasn’t paid yet.”</text></g>
      <g fill="#1B202D"><rect x="38" y="104" width="284" height="38" rx="10"/><rect x="38" y="149" width="284" height="38" rx="10" fill="#FFE07F"/><rect x="38" y="194" width="284" height="38" rx="10"/></g>
      <g font-family="Figtree, sans-serif" font-size="15"><g font-weight="600" fill="#F1EFE9"><text x="52" y="128">A skill</text><text x="52" y="173" fill="#0F1219">A plugin</text><text x="52" y="218">An app</text></g>
      <g fill="#A9AEBD"><text x="116" y="128">a page of know-how</text><text x="124" y="173" fill="#5E4E12">a box with tools</text><text x="112" y="218">a place with a screen</text></g></g>`),
  },
  check: {
    title: 'Accept or reject',
    line: 'An AI reads invoices and calls for you, and it always sounds sure. Decide what goes out, and what it should remember.',
    short: 'It sounds sure. Is it right?',
    mins: 6,
    wide: false,
    dense: true,
    load: () => import('./check.js'),
    art: wrap(`<rect x="22" y="22" width="316" height="236" rx="20" fill="#0F1219"/><rect x="38" y="38" width="284" height="94" rx="11" fill="#F6F2E8"/><rect x="46" y="72" width="268" height="26" rx="6" fill="#FFE07F"/>
      <g font-family="Figtree, sans-serif" font-size="15" fill="#1B2030"><text x="56" y="62">VAT 20%</text><text x="304" y="62" text-anchor="end">£440.00</text><g font-weight="600"><text x="56" y="90">Total</text><text x="304" y="90" text-anchor="end">£2,640.00</text></g><text x="56" y="119">Still to pay</text><text x="304" y="119" text-anchor="end">£1,840.00</text></g>
      <rect x="38" y="142" width="284" height="102" rx="14" fill="#1B202D" stroke="#F1EFE9" stroke-opacity=".16" stroke-width="2"/>
      <text x="54" y="175" font-family="Bricolage Grotesque, sans-serif" font-weight="650" font-size="20" fill="#F1EFE9">£2,640.00</text><text x="306" y="174" font-family="Figtree, sans-serif" font-size="15" text-anchor="end" fill="#A9AEBD">98% sure</text>
      <g font-family="Figtree, sans-serif" font-weight="600" font-size="15" text-anchor="middle"><rect x="52" y="192" width="124" height="38" rx="9" fill="#F1EFE9"/><text x="114" y="216" fill="#0F1219">Accept</text><rect x="185" y="193" width="122" height="36" rx="9" fill="none" stroke="#F1EFE9" stroke-opacity=".4" stroke-width="2"/><text x="246" y="216" fill="#F1EFE9">Reject</text></g>`),
  },
  build: {
    title: 'Build version 1',
    line: 'Choose what goes into version 1, and find the mistakes that the agent didn’t see. Then have an app of your own built.',
    short: 'From a wish to a real app',
    mins: 7,
    wide: false,
    dense: true,
    load: () => import('./build.js'),
    art: wrap(`<rect x="22" y="22" width="316" height="236" rx="20" fill="#0F1219"/><rect x="38" y="38" width="128" height="204" rx="13" fill="#E6ECFB"/>
      <g font-family="Figtree, sans-serif" text-anchor="middle"><text x="102" y="106" font-weight="700" font-size="50" fill="#1B1D24">−1</text><text x="102" y="130" font-size="14" fill="#1B1D24">of 8 glasses</text>
      <g font-weight="600" font-size="15"><rect x="48" y="158" width="108" height="34" rx="9" fill="#2F6BFF"/><text x="102" y="180" fill="#fff">+ 1 glass</text><rect x="48" y="198" width="108" height="34" rx="9" fill="#CBD3E8"/><text x="102" y="220" fill="#1B1D24">Undo</text>
      <rect x="182" y="146" width="140" height="43" rx="10" fill="#F1EFE9"/><text x="252" y="173" fill="#0F1219">Accept</text><rect x="183" y="198" width="138" height="41" rx="10" fill="none" stroke="#F1EFE9" stroke-opacity=".4" stroke-width="2"/><text x="252" y="224" fill="#F1EFE9">Comment</text></g></g>
      <g font-family="Figtree, sans-serif" font-size="16"><text x="182" y="58" font-size="14" fill="#A9AEBD">Your agent says:</text><g fill="#F1EFE9"><text x="182" y="83">“I tested it, and</text><text x="182" y="105">everything works.”</text></g></g>`),
  },
  conductor: {
    title: 'Conductor',
    line: 'One goal, eight tasks, and a worker for each. Decide who can start, who is really done, and who has lost the way.',
    short: 'Many agents at once',
    mins: 8,
    wide: false,
    dense: true,
    load: () => import('./conductor.js'),
    art: wrap(`<rect x="22" y="22" width="316" height="236" rx="20" fill="#0F1219"/>
      <g fill="#1B202D"><rect x="38" y="40" width="284" height="60" rx="11"/><rect x="38" y="109" width="284" height="60" rx="11" fill="#252C3B" stroke="#A9AEBD" stroke-width="2"/><rect x="38" y="178" width="284" height="60" rx="11"/></g>
      <g font-family="Figtree, sans-serif" font-size="15"><g font-weight="600" fill="#F1EFE9"><text x="52" y="64">Help page</text><text x="52" y="133">Kitchen list</text><text x="52" y="202">Mail</text></g>
      <g fill="#A9AEBD"><text x="308" y="64" text-anchor="end">works</text><text x="52" y="86">write history.html, chapter 1 of 8</text><text x="52" y="155">“Done! The list shows all orders.”</text><text x="52" y="224">“Where do I find the key?”</text></g>
      <g font-weight="600" fill="#0F1219" text-anchor="middle"><rect x="212" y="118" width="98" height="22" rx="6" fill="#F1EFE9"/><text x="261" y="134">says it’s done</text><rect x="244" y="187" width="66" height="22" rx="6" fill="#FFE07F"/><text x="277" y="203">asks you</text></g></g>`),
  },
  version2: {
    title: 'Version 2',
    line: 'Use a small app like the people it’s for, and find what stops them. Repair that with one message each. Then make it good.',
    short: 'From very basic to a real app',
    mins: 8,
    wide: false,
    dense: true,
    load: () => import('./version2.js'),
    art: wrap(`<rect x="22" y="22" width="316" height="236" rx="20" fill="#0F1219"/>
      <clipPath id="v2a"><rect x="38" y="38" width="136" height="204" rx="6"/></clipPath><clipPath id="v2b"><rect x="186" y="38" width="136" height="204" rx="13"/></clipPath>
      <g clip-path="url(#v2a)" font-family="Figtree, sans-serif" font-size="14" fill="#33363E"><path fill="#fff" d="M38 38h136v204H38z"/><path fill="#E6E6E6" d="M38 38h136v32H38z"/><text x="46" y="59" font-weight="700">Lost &amp; Found at t…</text>
      <path d="M46 108h120M46 142h120M46 176h120M46 210h120" stroke="#C9CBD0" stroke-width="1.5"/><g font-weight="700"><text x="46" y="95">Thu</text><text x="46" y="129">Fri</text><text x="46" y="163">Sat</text><text x="46" y="197">Sun</text><text x="46" y="231">Sun</text></g>
      <text x="78" y="95">Umbrella</text><text x="78" y="129">Keys</text><text x="78" y="163">Backpack</text><text x="78" y="197">Purse</text><text x="78" y="231">Teddy bear</text></g>
      <g clip-path="url(#v2b)" font-family="Figtree, sans-serif" fill="#13231C"><path fill="#F5F9F6" d="M186 38h136v204H186z"/><path fill="#14493A" d="M186 38h136v38H186z"/><text x="198" y="63" font-size="17" font-weight="700" fill="#fff">Lost &amp; Found</text>
      <path d="M198 133h112M198 189h112" stroke="#D3DFD8" stroke-width="1.5"/><g font-size="22" font-weight="700"><text x="198" y="106">Keys</text><text x="198" y="162">Purse</text><text x="198" y="218">Teddy bear</text></g>
      <g font-size="14" fill="#5B6B63"><text x="198" y="123">Fri</text><text x="198" y="179">Sun</text><text x="198" y="235">Sun</text></g></g>`),
  },
};

/** Played sideways? Some labs always are. The others lie down where that makes them clearly bigger, as on most computers. */
export const lies = (lab, view) => lab.wide || view.roomier;

/** The labs in the order the course meets them, each with its topic. */
export function labList(content) {
  return content.topics.flatMap(topic => topic.cards.filter(c => c.type === 'lab').map(c => ({ id: c.lab, topic })));
}
