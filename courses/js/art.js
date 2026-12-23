// Drawings: one sticker per lesson, the pictures on the app icons, and the wafer mark.

// A sticker has a silhouette, so it can wear a white die-cut edge on the phone's back, and the art itself. 120 × 120.

export const STICKERS = {
  bot: {
    edge: '<rect x="20" y="30" width="80" height="72" rx="20"/><path d="M60 32V18"/><circle cx="60" cy="16" r="8"/><rect x="11" y="54" width="12" height="24" rx="6"/><rect x="97" y="54" width="12" height="24" rx="6"/>',
    art: `<path d="M60 32V18" stroke="#1B1140" stroke-width="5"/><circle cx="60" cy="16" r="8" fill="#FFD43B"/>
      <rect x="11" y="54" width="12" height="24" rx="6" fill="#1B1140"/><rect x="97" y="54" width="12" height="24" rx="6" fill="#1B1140"/>
      <clipPath id="sb"><rect x="20" y="30" width="80" height="72" rx="20"/></clipPath>
      <g clip-path="url(#sb)"><rect x="20" y="30" width="80" height="26" fill="#FFD43B"/><rect x="20" y="54" width="80" height="24" fill="#8F7BFF"/><rect x="20" y="78" width="80" height="26" fill="#FF7A59"/>
      <path d="M20 54h80M20 78h80" stroke="#1B1140" stroke-width="3" stroke-dasharray="1 6" stroke-linecap="round"/></g>
      <rect x="32" y="42" width="56" height="27" rx="13.5" fill="#1B1140"/><circle cx="47" cy="55.5" r="6" fill="#F5F3EE"/><circle cx="73" cy="55.5" r="6" fill="#F5F3EE"/><circle cx="49" cy="55.5" r="2.6" fill="#1B1140"/><circle cx="75" cy="55.5" r="2.6" fill="#1B1140"/>
      <path d="M46 88c8 6 20 6 28 0" stroke="#1B1140" stroke-width="5" fill="none" stroke-linecap="round"/>`,
  },
  gate: {
    edge: '<rect x="15" y="50" width="26" height="54" rx="7"/><rect x="24" y="56" width="92" height="15" rx="7.5" transform="rotate(-32 28 63)"/><circle cx="28" cy="38" r="13"/><rect x="9" y="96" width="38" height="12" rx="5"/>',
    art: `<g transform="rotate(-32 28 63)"><clipPath id="sg"><rect x="24" y="56" width="92" height="15" rx="7.5"/></clipPath><rect x="24" y="56" width="92" height="15" rx="7.5" fill="#F5F3EE"/>
      <g clip-path="url(#sg)" fill="#E5482D"><path d="M40 54h13l-8 20H32zM66 54h13l-8 20H58zM92 54h13l-8 20H84z"/></g></g>
      <rect x="15" y="50" width="26" height="54" rx="7" fill="#1A1C26"/><rect x="9" y="96" width="38" height="12" rx="5" fill="#0A0C14"/>
      <circle cx="28" cy="38" r="13" fill="#0A0C14"/><circle cx="28" cy="38" r="8" fill="#3DDC84"/><path d="M24.5 38l2.7 2.7 4.6-5" stroke="#0A0C14" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="28" cy="63" r="5.5" fill="#FFD43B"/><path d="M22 80h12M22 87h12" stroke="#FFD43B" stroke-width="3" stroke-linecap="round"/>`,
  },
  plug: {
    edge: '<path d="M38 44h44v20a22 22 0 0 1-44 0z"/><path d="M48 44V24M72 44V24M60 84v10c0 14 26 14 26 0"/>',
    art: `<path d="M60 84v10c0 14 26 14 26 0v-6" stroke="#0E2A22" stroke-width="7" fill="none" stroke-linecap="round"/>
      <path d="M48 46V24M72 46V24" stroke="#F0B429" stroke-width="8" stroke-linecap="round"/>
      <path d="M36 44a4 4 0 0 1 4-4h40a4 4 0 0 1 4 4v20a24 24 0 0 1-48 0z" fill="#9BE3B4"/><path d="M36 44a4 4 0 0 1 4-4h40a4 4 0 0 1 4 4v6H36z" fill="#17362E"/>
      <path d="M62 56l-9 12h7l-2 9 10-13h-7z" fill="#17362E"/>`,
  },
  tooth: {
    edge: '<path d="M34 24c10-6 17 1 26 1s16-7 26-1c13 8 12 26 7 39-4 11-4 35-15 38-9 2-7-25-18-25s-9 27-18 25C31 98 31 74 27 63c-5-13-6-31 7-39z"/>',
    art: `<path d="M34 24c10-6 17 1 26 1s16-7 26-1c13 8 12 26 7 39-4 11-4 35-15 38-9 2-7-25-18-25s-9 27-18 25C31 98 31 74 27 63c-5-13-6-31 7-39z" fill="#FFFDF6" stroke="#171A24" stroke-width="4" stroke-linejoin="round"/>
      <path d="M33 34c4-6 9-6 13-4" stroke="#BFD9F5" stroke-width="5" fill="none" stroke-linecap="round"/>
      <circle cx="77" cy="62" r="19" fill="#E2571E"/><path d="M68 62.5l6.5 6.5L86.5 56" stroke="#FFFDF6" stroke-width="5.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="44" cy="50" r="3.6" fill="#171A24"/><path d="M41 62c3 3 7 3 10 0" stroke="#171A24" stroke-width="3" fill="none" stroke-linecap="round"/>`,
  },
  spark: {
    edge: '<path d="M30 20h60a16 16 0 0 1 16 16v34a16 16 0 0 1-16 16H58L38 104V86h-8a16 16 0 0 1-16-16V36a16 16 0 0 1 16-16z"/>',
    art: `<path d="M30 20h60a16 16 0 0 1 16 16v34a16 16 0 0 1-16 16H58L38 104V86h-8a16 16 0 0 1-16-16V36a16 16 0 0 1 16-16z" fill="#3A1638"/>
      <path d="M60 29c1.8 15 9 22.3 24 24-15 1.8-22.2 9-24 24-1.8-15-9-22.2-24-24 15-1.7 22.2-9 24-24z" fill="#FF7A59"/><path d="M86 33c.7 5.5 3.3 8.2 9 9-5.7.8-8.3 3.4-9 9-.8-5.6-3.4-8.2-9-9 5.6-.8 8.2-3.5 9-9z" fill="#FFD43B"/>
      <circle cx="31" cy="66" r="4" fill="#EBD9E6"/><circle cx="31" cy="36" r="2.6" fill="#EBD9E6"/>`,
  },
  baton: {
    edge: '<circle cx="60" cy="60" r="50"/>',
    art: `<circle cx="60" cy="60" r="50" fill="#1D3FA8"/><path d="M28 62C28 38 56 22 82 34M93 50c6 22-8 42-34 46" stroke="#9CC2FF" stroke-width="3.5" fill="none" stroke-dasharray="1 8" stroke-linecap="round"/>
      <circle cx="33" cy="47" r="11" fill="#FF7A59"/><circle cx="55" cy="28" r="9" fill="#FFD43B"/><circle cx="93" cy="62" r="10" fill="#3DDC84"/><circle cx="76" cy="87" r="11.5" fill="#B7A8FF"/>
      <g fill="#0A0C14"><circle cx="30" cy="46" r="1.9"/><circle cx="36.5" cy="46" r="1.9"/><circle cx="52.5" cy="27" r="1.6"/><circle cx="57.5" cy="27" r="1.6"/><circle cx="90" cy="61" r="1.8"/><circle cx="96" cy="61" r="1.8"/><circle cx="73" cy="86" r="2"/><circle cx="79.5" cy="86" r="2"/></g>
      <path d="M36 88L86 37" stroke="#0A0C14" stroke-width="8" stroke-linecap="round"/><path d="M38 86L85 38" stroke="#F5F3EE" stroke-width="3.6" stroke-linecap="round"/><circle cx="33" cy="91" r="10.5" fill="#0A0C14"/><circle cx="30" cy="88" r="3" fill="#4B5270"/>`,
  },
};

const GOLD = '<stop offset="0" stop-color="#ffe3a6"/><stop offset=".32" stop-color="#d1931f"/><stop offset=".5" stop-color="#ffcf6b"/><stop offset=".68" stop-color="#a86e12"/>';

/** A sticker as an SVG string. `edge` adds the cut-out border: white, or gold for a name like `bot:gold`. `n` keeps ids unique on one page. */
let count = 0;
export function sticker(name, { edge = true, size = 120 } = {}) {
  const [id, gold] = name.split(':');
  const s = STICKERS[id];
  if (!s) return '';
  const n = ++count;
  const art = s.art.replace(/id="(s[bg])"/g, `id="$1${n}"`).replace(/url\(#(s[bg])\)/g, `url(#$1${n})`);
  const rim = (paint, width) => `<g fill="${paint}" stroke="${paint}" stroke-width="${width}" stroke-linejoin="round" stroke-linecap="round">${s.edge}</g>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="${size}" height="${size}" aria-hidden="true">${
    gold ? `<linearGradient id="gd${n}" gradientUnits="userSpaceOnUse" x1="10" y1="0" x2="110" y2="120">${GOLD}</linearGradient>` : ''}${
    edge ? gold ? rim(`url(#gd${n})`, 15) + rim('#fff', 5) : rim('#fff', 15) : ''}${art}</svg>`;
}

// Pictures for the icons on the phone's home page, 64 × 64. All our own, no company logos. They lie on the icon's
// color, so var(--fg) and var(--bg) fit whatever color `home` in content/config.json gives them.
const APPS = {
  bot: `<path d="M32 18v-5" stroke="var(--fg)" stroke-width="3" stroke-linecap="round"/><circle cx="32" cy="10.5" r="3.8" fill="#FFD43B"/>
    <rect x="8" y="27" width="5" height="12" rx="2.5" fill="var(--fg)" opacity=".72"/><rect x="51" y="27" width="5" height="12" rx="2.5" fill="var(--fg)" opacity=".72"/>
    <rect x="12.5" y="17" width="39" height="33" rx="11" fill="var(--fg)"/><rect x="17.5" y="23.5" width="29" height="14" rx="7" fill="#1B1140"/>
    <circle cx="26" cy="30.5" r="3" fill="#FFD43B"/><circle cx="38" cy="30.5" r="3" fill="#FFD43B"/><path d="M27 43.7h10" stroke="#1B1140" stroke-width="2.8" stroke-linecap="round"/>`,
  chat: `<path d="M20 13.5h24a9.5 9.5 0 0 1 9.5 9.5v12a9.5 9.5 0 0 1-9.5 9.5H31.5L20.6 53v-8.5H20a9.5 9.5 0 0 1-9.5-9.5V23a9.5 9.5 0 0 1 9.5-9.5z" fill="var(--fg)"/>
    <path d="M20 24.5h24M20 32.5h15" stroke="var(--bg)" stroke-width="3.6" stroke-linecap="round"/>`,
  prompt: `<rect x="9.5" y="13.5" width="45" height="37" rx="8.5" fill="#fff" fill-opacity=".07" stroke="#fff" stroke-opacity=".34" stroke-width="2"/>
    <path d="m19 24 8.5 8-8.5 8" fill="none" stroke="#9BE3B4" stroke-width="4.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M33 41h12.5" stroke="#fff" stroke-width="4.6" stroke-linecap="round"/>`,
  apple: `<ellipse cx="32" cy="53" rx="12" ry="2.8" fill="#000" opacity=".28"/><path d="M14 44v-9M50 44v-9M10.5 31v-4M53.5 31v-4" stroke="#fff" stroke-opacity=".5" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M32 19.4c3-2.2 6.3-2.7 9-1.4 5.6 2.7 6.4 10.3 3.5 16.6-2 4.5-5 8.4-8.2 8.4-1.7 0-2.7-1-4.3-1s-2.6 1-4.3 1c-3.2 0-6.2-3.9-8.2-8.4-2.9-6.3-2.1-13.9 3.5-16.6 2.7-1.3 6-.8 9 1.4z" fill="#FF6A52"/>
    <path d="M24.5 22.5c-2.6 1.6-3.2 4.8-2.6 8" stroke="#fff" stroke-opacity=".65" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="M32 19.5c0-3.5.8-5.9 2.6-8" stroke="#FFF3DC" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="M35 13.8c1.2-3.4 4.6-4.8 8.2-4.2-.6 3.7-4 6-8.2 4.2z" fill="#9BE3B4"/>`,
  chip: `<path d="M23 9.5v45M32 9.5v45M41 9.5v45M9.5 23h45M9.5 32h45M9.5 41h45" stroke="#F0C24B" stroke-width="3.4" stroke-linecap="round"/>
    <rect x="15.5" y="15.5" width="33" height="33" rx="6" fill="#0A1512"/><rect x="18.5" y="18.5" width="27" height="27" rx="3.6" fill="none" stroke="#fff" stroke-opacity=".16" stroke-width="1.5"/>
    <path d="M23.2 29.6a12.5 12.5 0 0 1 17.6 0M27 34a7.2 7.2 0 0 1 10 0" stroke="#9BE3B4" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="32" cy="39" r="2.5" fill="#9BE3B4"/>`,
  crew: `<path d="M32 31 16.5 18M32 31l16-11.5M32 31l-9.5 17M32 31l13.5 14" stroke="var(--fg)" stroke-opacity=".5" stroke-width="2.6" stroke-linecap="round"/>
    <circle cx="16" cy="17.5" r="6" fill="#FF7A59"/><circle cx="48.5" cy="19" r="5.2" fill="#9BE3B4"/><circle cx="22" cy="49" r="5.2" fill="#9CC2FF"/><circle cx="46" cy="45.5" r="6.4" fill="#B7A8FF"/>
    <circle cx="32" cy="31" r="9.5" fill="var(--fg)"/><path d="m27.8 31.2 3 3 5.4-6" stroke="var(--bg)" stroke-width="2.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`,
};
/** The picture of an app icon: one of the names above, or any emoji. */
export const appArt = name => (APPS[name] ? `<svg viewBox="0 0 64 64" aria-hidden="true">${APPS[name]}</svg>` : '');

/** The wafer mark: a gold disc of dies. Avatar and app icon. */
const DIES = Array.from({ length: 7 }, (_, i) => 5 + i * 5).map(n => `M${n} 1v38M1 ${n}h38`).join('');
let marks = 0; // every mark has its own names inside: what one borrows from another is gone while that one is hidden
export const waferMark = (size = 40, n = ++marks) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40" width="${size}" height="${size}" aria-hidden="true">
  <defs><linearGradient id="wm${n}" x1=".1" y1="0" x2=".9" y2="1">${GOLD}<stop offset="1" stop-color="#3f2a07"/></linearGradient><clipPath id="wc${n}"><circle cx="20" cy="20" r="17.2"/></clipPath></defs>
  <circle cx="20" cy="20" r="19.5" fill="#141826"/><circle cx="20" cy="20" r="17.2" fill="url(#wm${n})"/>
  <g clip-path="url(#wc${n})"><path d="${DIES}" stroke="#2b1c05" stroke-opacity=".5" stroke-width=".7" fill="none"/><path d="M15.4 20.4h4.2v4.2h-4.2zM20.4 15.4h4.2v4.2h-4.2z" fill="#fff6d8"/></g>
  <circle cx="20" cy="20" r="17.2" fill="none" stroke="#ffe7b0" stroke-width="1.1"/></svg>`;
