// The labs: what each one is called, how the phone is held, and where its code lives.
// A lab's module exports one function: (ctx) => stop. See README, "Add a lab".

const wrap = (inner, box = '0 0 360 280') => `<svg viewBox="${box}" preserveAspectRatio="xMidYMid meet">${inner}</svg>`;
const face = (x, y, r, fill, look = 0) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/><circle cx="${x - r * .32 + look}" cy="${y - r * .06}" r="${r * .15}" fill="#0A0C14"/><circle cx="${x + r * .32 + look}" cy="${y - r * .06}" r="${r * .15}" fill="#0A0C14"/>`;
const slip = (x, y, w, rot, mark, color) => `<g transform="translate(${x} ${y}) rotate(${rot})"><rect width="${w}" height="${w * .62}" rx="7" fill="#FFFDF6" stroke="#0A0C14" stroke-width="4"/><rect x="10" y="11" width="15" height="15" rx="4" fill="${color}"/><path d="M33 15h${w - 48}M33 23h${w - 62}M11 37h${w - 24}" stroke="#0A0C14" stroke-width="4" stroke-linecap="round" opacity=".8"/>${mark}</g>`;

export const LABS = {
  swap: {
    title: 'One swap',
    line: 'Three robots, three jobs, and every robot fails. Change one part. Only one.',
    short: 'Find the part that is wrong',
    wide: false,
    load: () => import('./swap.js'),
    art: wrap(`<g stroke="#140C33" stroke-width="5" stroke-linejoin="round">
      <path d="M180 34V14" stroke-linecap="round"/><circle cx="180" cy="12" r="9" fill="#FFD43B"/>
      <path d="M112 96V62a30 30 0 0 1 30-30h76a30 30 0 0 1 30 30v34z" fill="#FFD43B"/><rect x="132" y="50" width="96" height="34" rx="17" fill="#140C33"/>
      <g transform="translate(34 0)"><path d="M104 102h152v76H104z" fill="#FF7A59"/><path d="M128 124h52v32h-52z" fill="#FFFDF6"/><circle cx="222" cy="140" r="13" fill="#FFD43B"/></g>
      <g transform="translate(-22 0)"><path d="M112 184h136v40a30 30 0 0 1-30 30h-76a30 30 0 0 1-30-30z" fill="#3DDC84"/><path d="M112 200H84a14 14 0 0 0-14 14v14M248 200h28a14 14 0 0 1 14 14v14" fill="none" stroke-width="13"/><path d="M112 200H84a14 14 0 0 0-14 14v14M248 200h28a14 14 0 0 1 14 14v14" fill="none" stroke="#3DDC84" stroke-width="5"/></g></g>
      <circle cx="158" cy="67" r="8" fill="#FFFDF6"/><circle cx="202" cy="67" r="8" fill="#FFFDF6"/>
      <path d="M88 140H62m0 0 10-10m-10 10 10 10M306 140h20m0 0-10-10m10 10-10 10" stroke="#FFFDF6" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`),
  },
  gate: {
    title: 'The gate',
    line: 'An agent works on your computer and keeps asking. You decide what gets through, and how much it has to ask.',
    short: 'You decide what gets through',
    wide: true,
    load: () => import('./gate.js'),
    art: wrap(`<path d="M0 226h360" stroke="#0A0C14" stroke-width="6"/><path d="M0 246h360" stroke="#0A0C14" stroke-width="6" stroke-dasharray="16 14" opacity=".35"/>
      ${slip(14, 160, 92, -4, '', '#5B8CFF')}${slip(92, 120, 96, 7, '', '#E5482D')}
      <g stroke="#0A0C14" stroke-width="5"><rect x="226" y="120" width="44" height="106" rx="8" fill="#0A0C14"/><g transform="rotate(-38 248 128)"><rect x="92" y="117" width="160" height="22" rx="11" fill="#FFFDF6"/><path d="M116 118h20l-10 20h-20zM156 118h20l-10 20h-20zM196 118h20l-10 20h-20z" fill="#E5482D" stroke="none"/></g><circle cx="248" cy="96" r="24" fill="#3DDC84"/></g>
      <path d="m238 96 7 8 14-16" stroke="#0A0C14" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="318" cy="170" r="30" fill="#0A0C14"/><path d="M296 188a30 30 0 0 1 12-46" stroke="#3DDC84" stroke-width="6" fill="none"/><path d="M318 170l14-18" stroke="#FFD43B" stroke-width="6" stroke-linecap="round"/>`),
  },
  sort: {
    title: 'Skill, plugin or app?',
    line: 'Throw each thing where it belongs. It gets faster.',
    short: 'Throw it where it belongs',
    wide: false,
    load: () => import('./sort.js'),
    art: wrap(`${slip(132, 18, 104, -9, '', '#F0B429')}
      <path d="M92 110c-14 22-24 34-30 56M184 104v58M266 108c16 20 26 34 32 58" stroke="#9BE3B4" stroke-width="5" stroke-dasharray="2 13" stroke-linecap="round" fill="none"/>
      <g stroke="#06140F" stroke-width="5" stroke-linejoin="round"><path d="M18 182h88l-9 82H27z" fill="#FFD43B"/><path d="M136 182h88l-9 82h-70z" fill="#9BE3B4"/><path d="M254 182h88l-9 82h-70z" fill="#FF7A59"/></g>
      <g stroke="#06140F" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M50 208h24M50 222h24M50 236h14"/><path d="M168 212h24v24h-24zM174 206v-6M186 206v-6"/><rect x="286" y="204" width="24" height="38" rx="5"/><path d="M294 234h8"/></g>`),
  },
  check: {
    title: 'Accept or reject',
    line: 'The AI read a picture and marked five things. It sounds sure about all of them. It should not be.',
    short: 'The AI sounds sure. Is it right?',
    wide: false,
    load: () => import('./check.js'),
    art: wrap(`<rect x="22" y="26" width="316" height="210" rx="22" fill="#0B1220" stroke="#171A24" stroke-width="6"/>
      <g fill="#CFE3F7" opacity=".92"><path d="M54 60c10-6 18 0 26 0s16-6 26 0c11 7 9 22 5 34-4 10-3 34-13 36-7 1-8-20-18-20s-11 21-18 20c-10-2-9-26-13-36-4-12-6-27 5-34z"/><path d="M144 56c10-6 18 0 26 0s16-6 26 0c11 7 9 22 5 34-4 10-3 40-13 42-7 1-8-24-18-24s-11 25-18 24c-10-2-9-32-13-42-4-12-6-27 5-34z"/><path d="M234 60c10-6 18 0 26 0s16-6 26 0c11 7 9 22 5 34-4 10-3 34-13 36-7 1-8-20-18-20s-11 21-18 20c-10-2-9-26-13-36-4-12-6-27 5-34z"/></g>
      <g fill="#CFE3F7" opacity=".7"><path d="M60 224c-8-6-8-24-2-34 8-12 32-12 40 0 6 10 6 28-2 34zM150 224c-8-6-8-24-2-34 8-12 32-12 40 0 6 10 6 28-2 34zM240 224c-8-6-8-24-2-34 8-12 32-12 40 0 6 10 6 28-2 34z"/></g>
      <circle cx="80" cy="82" r="22" fill="none" stroke="#3DDC84" stroke-width="5"/><circle cx="178" cy="78" r="22" fill="none" stroke="#FF5D3A" stroke-width="5"/><circle cx="258" cy="200" r="20" fill="none" stroke="#FFD43B" stroke-width="5"/>
      <g transform="translate(212 176) rotate(-10)"><rect width="118" height="74" rx="12" fill="#FFFDF6" stroke="#171A24" stroke-width="5"/><path d="M16 22h64M16 38h40" stroke="#171A24" stroke-width="5" stroke-linecap="round"/><circle cx="92" cy="50" r="15" fill="#E2571E"/><path d="m85 50 5 6 9-11" stroke="#fff" stroke-width="4.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>`),
  },
  build: {
    title: 'Build version 1',
    line: 'Say what you want. Watch it get built, tested and fixed. Then it is an app on this phone.',
    short: 'Describe an app, get an app',
    wide: false,
    load: () => import('./build.js'),
    art: wrap(`<g stroke="#2A0E1E" stroke-width="5" stroke-linejoin="round"><rect x="116" y="18" width="136" height="244" rx="26" fill="#3A1638"/><rect x="128" y="32" width="112" height="216" rx="16" fill="#FFFDF6"/>
      <rect x="140" y="50" width="88" height="24" rx="8" fill="#FFD43B"/><rect x="140" y="84" width="88" height="40" rx="8" fill="#EBD9E6"/>
      <g transform="translate(30 126) rotate(-14)"><rect width="92" height="36" rx="9" fill="#3DDC84"/><circle cx="18" cy="18" r="7" fill="#2A0E1E" stroke="none"/><path d="M34 18h42" stroke-linecap="round"/></g>
      <g transform="translate(236 92) rotate(11)"><rect width="96" height="46" rx="10" fill="#FFFDF6"/><path d="M14 16h50M14 30h34" stroke-linecap="round"/></g>
      <g transform="translate(222 186) rotate(-8)"><rect width="88" height="34" rx="17" fill="#E5482D"/><path d="M26 17h36" stroke="#FFFDF6" stroke-linecap="round"/></g></g>
      <path d="M142 176h84M142 192h60" stroke="#2A0E1E" stroke-width="4" stroke-dasharray="2 10" stroke-linecap="round" opacity=".5"/>
      <path d="M64 40c2 16 9 23 25 25-16 2-23 9-25 25-2-16-9-23-25-25 16-2 23-9 25-25z" fill="#FFFDF6"/>`),
  },
  conductor: {
    title: 'Conductor',
    line: 'One goal, twelve tasks, a few workers. Keep them busy, keep them apart, and answer the bell.',
    short: 'Run a crew without the mess',
    wide: true,
    load: () => import('./conductor.js'),
    art: wrap(`<g stroke="#050A1C" stroke-width="5" stroke-linejoin="round"><rect x="28" y="24" width="304" height="190" rx="18" fill="#0B1A45"/>
      <rect x="46" y="44" width="78" height="40" rx="9" fill="#3DDC84"/><rect x="46" y="96" width="78" height="40" rx="9" fill="#3DDC84"/><rect x="142" y="44" width="78" height="40" rx="9" fill="#FFD43B"/><rect x="142" y="96" width="78" height="40" rx="9" fill="#FF7A59"/><rect x="238" y="44" width="78" height="40" rx="9" fill="#FFFDF6"/><rect x="238" y="96" width="78" height="40" rx="9" fill="#2A3F86"/><rect x="142" y="148" width="78" height="40" rx="9" fill="#2A3F86"/></g>
      <path d="M124 64h18M124 116h18M220 64h18M220 116h18" stroke="#9CC2FF" stroke-width="5"/>
      <g stroke="#050A1C" stroke-width="5">${face(182, 60, 15, '#FFFDF6').replace('stroke-width="5"', '')}</g>${face(181, 116, 15, '#FFFDF6', 2)}${face(277, 64, 15, '#B7A8FF', -2)}
      <path d="M84 258 206 160" stroke="#050A1C" stroke-width="15" stroke-linecap="round"/><path d="M88 254 204 162" stroke="#FFFDF6" stroke-width="7" stroke-linecap="round"/><circle cx="78" cy="262" r="17" fill="#FFD43B" stroke="#050A1C" stroke-width="5"/>`),
  },
};

/** Played sideways? Some labs always are. The others lie down where that makes them clearly bigger, as on most computers. */
export const lies = (lab, view) => lab.wide || view.roomier;

/** The labs in the order the course meets them, each with its topic. */
export function labList(content) {
  return content.topics.flatMap(topic => topic.cards.filter(c => c.type === 'lab').map(c => ({ id: c.lab, topic })));
}
