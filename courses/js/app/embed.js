// Videos by other people always play in their site's own player. Nothing is copied, nothing covers the player,
// and nothing loads from the other site until the learner taps.
import { h, svg, away } from '../util.js';
import { icon } from '../icons.js';

const SITES = {
  youtube: {
    name: 'YouTube',
    url: id => `https://www.youtube.com/watch?v=${id}`,
    src: (id, { start, end }) => `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&playsinline=1&rel=0${start ? `&start=${start}` : ''}${end ? `&end=${end}` : ''}`,
    thumb: id => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
    test: /(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([\w-]{11})/,
  },
  tiktok: {
    name: 'TikTok',
    tall: true,
    url: id => `https://www.tiktok.com/@_/video/${id}`,
    src: id => `https://www.tiktok.com/player/v1/${id}?rel=0`,
    test: /tiktok\.com\/(?:@[\w.-]+\/video|player\/v1|embed\/v2)\/(\d{8,24})/,
  },
  vimeo: {
    name: 'Vimeo',
    url: id => `https://vimeo.com/${id}`,
    src: id => `https://player.vimeo.com/video/${id}?autoplay=1&dnt=1`,
    test: /vimeo\.com\/(?:video\/)?(\d{6,12})/,
  },
};

/** Work out which video a pasted link points to. */
export function readLink(text) {
  for (const [site, s] of Object.entries(SITES)) {
    const m = String(text).match(s.test);
    if (m) return { site, video: m[1], tall: !!s.tall || /shorts\//.test(text) };
  }
  if (/^https:\/\/\S+\.(mp4|webm|mov)(\?\S*)?$/i.test(text)) return { site: 'file', src: text };
  return null;
}

const plain = video => String(video).replace(/[^\w-]/g, '');
/** The page a video has on its own site. */
export const watchPage = card => (SITES[card.site] || SITES.youtube).url(plain(card.video));

export function embedBox(card, app, onPlay) {
  const s = SITES[card.site] || SITES.youtube;
  const id = plain(card.video);
  const url = watchPage(card);
  const allowed = app.content.config.youtube !== false;
  const el = h('div.embed-box', { class: card.tall || s.tall ? 'embed-box tall' : 'embed-box' });
  let frame = null;

  const label = { class: 'embed-face', 'aria-label': `Play ${card.title}` };
  const face = allowed ? h('button', { type: 'button', ...label, onclick: () => start() }) : away(url, { ...label, onclick: () => onPlay?.() });
  if (s.thumb && allowed) {
    const img = h('img', { src: s.thumb(id), alt: '', loading: 'lazy', referrerpolicy: 'strict-origin-when-cross-origin' });
    img.addEventListener('error', () => img.remove());
    face.append(img);
  }
  face.append(h('span.embed-play', svg(icon.play)));

  const start = () => {
    onPlay?.();
    frame = h('iframe', {
      src: s.src(id, card),
      title: card.title,
      allow: 'autoplay; encrypted-media; picture-in-picture; fullscreen',
      allowfullscreen: true,
      referrerpolicy: 'strict-origin-when-cross-origin',
    });
    el.classList.add('playing');
    app.view.clear?.(true); // no dust or glass in front of someone else's player
    el.replaceChildren(frame);
  };
  el.append(face);

  return {
    el,
    url,
    site: s.name,
    stop() {
      if (!frame) return;
      frame = null;
      el.classList.remove('playing');
      app.view.clear?.(false);
      el.replaceChildren(face);
    },
  };
}
