// The phone as an object: a metal frame, two sheets of glass, cameras, buttons, and stickers on its back.
// Units: 1 = 100 screen pixels. The front screen is a hole in the picture; the real page shows through it.
import * as T from '../../vendor/three/three.js';
import { FINISHES } from './finishes.js';
import { sticker } from '../art.js';

export const DEPTH = .42;
const BEZEL = .125;
const EDGE = .11; // how round the frame's edge is

/** Points and outward normals around a rounded rectangle, counter-clockwise. */
function outline(w, h, r, steps = 14) {
  const pts = [];
  const corners = [[w / 2 - r, h / 2 - r, 0], [-w / 2 + r, h / 2 - r, 1], [-w / 2 + r, -h / 2 + r, 2], [w / 2 - r, -h / 2 + r, 3]];
  for (const [cx, cy, q] of corners) {
    for (let i = 0; i <= steps; i++) {
      const a = (q + i / steps) * Math.PI / 2;
      pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r, Math.cos(a), Math.sin(a)]);
    }
  }
  return pts;
}

/** A slab with softly rounded edges and exact normals, so metal reflects without facets. */
export function slab(w, h, d, r, e, steps = 14) {
  const ring = outline(w - 2 * e, h - 2 * e, Math.max(.001, r - e), steps);
  const profile = [];
  const k = 7;
  for (let i = 0; i <= k; i++) { const a = Math.PI / 2 * (1 - i / k); profile.push([Math.cos(a) * e, d / 2 - e + Math.sin(a) * e, Math.cos(a), Math.sin(a)]); }
  for (let i = 0; i <= k; i++) { const a = -Math.PI / 2 * i / k; profile.push([Math.cos(a) * e, -d / 2 + e + Math.sin(a) * e, Math.cos(a), Math.sin(a)]); }
  const pos = [];
  const nor = [];
  const idx = [];
  const n = ring.length;
  const m = profile.length;
  for (const [x, y, nx, ny] of ring) {
    for (const [o, z, c, s] of profile) { pos.push(x + nx * o, y + ny * o, z); nor.push(nx * c, ny * c, s); }
  }
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    for (let q = 0; q < m - 1; q++) {
      const a = i * m + q;
      const b = j * m + q;
      idx.push(a, b + 1, b, a, a + 1, b + 1);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
  g.setIndex(idx);
  return g;
}

/** A flat rounded rectangle with texture coordinates from 0 to 1. */
export function plate(w, h, r, steps = 14) {
  const ring = outline(w, h, r, steps);
  const pos = [0, 0, 0];
  const uv = [.5, .5];
  const nor = [0, 0, 1];
  const idx = [];
  ring.forEach(([x, y]) => { pos.push(x, y, 0); uv.push(x / w + .5, y / h + .5); nor.push(0, 0, 1); });
  for (let i = 1; i <= ring.length; i++) idx.push(0, i, i === ring.length ? 1 : i + 1);
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

/** `sw` × `sh` is the screen. A real phone in the hand gets its own proportions. */
export function buildPhone(sw, sh) {
  const group = new T.Group();
  const w = sw + 2 * BEZEL;
  const h = sh + 2 * BEZEL;
  const rs = .56;
  const rb = rs + BEZEL;
  const own = [];
  const keep = x => { own.push(x); return x; };

  const metal = keep(new T.MeshPhysicalMaterial({ metalness: 1, roughness: .3, envMapIntensity: 1.25 }));
  const black = keep(new T.MeshPhysicalMaterial({ color: '#030408', metalness: 0, roughness: .16, clearcoat: 1, clearcoatRoughness: .05, envMapIntensity: .55 }));
  const back = keep(new T.MeshPhysicalMaterial({ metalness: .2, roughness: .42, clearcoat: .6, clearcoatRoughness: .3, envMapIntensity: .8 }));
  const plain = keep(back.clone()); // the camera plate: the same glass without the stickers
  const lens = keep(new T.MeshPhysicalMaterial({ color: '#05070d', metalness: .2, roughness: .06, clearcoat: 1, clearcoatRoughness: .02, envMapIntensity: 1.6 }));
  const iris = keep(new T.MeshBasicMaterial({ color: '#1c2f5c' }));

  const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(keep(g), m); o.position.set(x, y, z); group.add(o); return o; };

  mesh(slab(w, h, DEPTH, rb, EDGE), metal);
  mesh(plate(w - 2 * EDGE + .012, h - 2 * EDGE + .012, rb - EDGE), black, 0, 0, DEPTH / 2 + .001);
  const backPlate = mesh(plate(w - 2 * EDGE + .012, h - 2 * EDGE + .012, rb - EDGE), back, 0, 0, -DEPTH / 2 - .001);
  backPlate.rotation.y = Math.PI;

  // the hole the page shows through
  const hole = mesh(plate(sw, sh, rs), keep(new T.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0, blending: T.NoBlending })), 0, 0, DEPTH / 2 + .004);
  hole.renderOrder = 1;

  // glass over the screen: a soft streak that only appears when the phone is tilted
  const glass = mesh(plate(sw, sh, rs), keep(new T.ShaderMaterial({
    transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    uniforms: { tilt: { value: new T.Vector2() }, power: { value: 0 } },
    vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec2 v; uniform vec2 tilt; uniform float power;
      void main(){ float s = v.x * .8 + v.y * .55 - .72 - tilt.x * 2.4 + tilt.y * 1.2;
        float a = smoothstep(.0, .05, s) * smoothstep(.34, .2, s) * .9 + smoothstep(.4, .42, s) * smoothstep(.5, .47, s) * .5;
        gl_FragColor = vec4(vec3(.72, .8, 1.), a * power); }`,
  })), 0, 0, DEPTH / 2 + .008);
  glass.renderOrder = 6;

  // buttons
  const key = (x, y, len) => { const b = mesh(slab(.07, len, .16, .034, .03, 5), metal, x, y, 0); return b; };
  key(w / 2 + .012, sh * .13, 1.05);
  key(-w / 2 - .012, sh * .24, .34);
  key(-w / 2 - .012, sh * .155, .62);
  key(-w / 2 - .012, sh * .07, .62);

  // cameras
  const bump = new T.Group();
  const add = (g, m, x, y, z) => { const o = new T.Mesh(keep(g), m); o.position.set(x, y, z); bump.add(o); return o; };
  add(slab(1.62, 1.62, .12, .42, .05), metal, 0, 0, 0);
  add(plate(1.52, 1.52, .37), plain, 0, 0, .0605);
  for (const [x, y] of [[-.36, .36], [-.36, -.36], [.38, 0]]) {
    const ringM = add(new T.CylinderGeometry(.33, .345, .13, 40), metal, x, y, .1);
    ringM.rotation.x = Math.PI / 2;
    const glassM = add(new T.CylinderGeometry(.28, .28, .135, 40), lens, x, y, .1);
    glassM.rotation.x = Math.PI / 2;
    add(new T.CircleGeometry(.1, 24), iris, x, y, .169);
  }
  add(new T.CircleGeometry(.075, 20), keep(new T.MeshBasicMaterial({ color: '#fff3d0' })), .46, .54, .063);
  bump.position.set(-w / 2 + 1.12, h / 2 - 1.12, -DEPTH / 2 - .055);
  bump.rotation.y = Math.PI;
  bump.position.x *= -1;
  group.add(bump);

  /* ---------- the back: colour, mark and stickers ---------- */
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = Math.round(768 * h / w);
  const tex = keep(new T.CanvasTexture(canvas));
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 8;
  back.map = back.emissiveMap = tex;
  back.emissive.set('#ffffff');
  back.emissiveIntensity = .3;
  let finish = FINISHES.graphite;
  let stuck = [];

  // six with room around them, then six more that overlap the first ones
  const SPOTS = [[.33, .43, -.16], [.69, .4, .13], [.3, .63, .1], [.68, .61, -.1], [.36, .83, -.07], [.7, .82, .15], [.51, .52, .2], [.5, .73, -.14], [.84, .51, .08], [.17, .53, .12], [.86, .71, -.12], [.16, .73, .06]];
  async function paintBack() {
    const c = canvas.getContext('2d');
    const { width: cw, height: ch } = canvas;
    const pics = await Promise.all(stuck.map(s => image(sticker(s.art, { size: 300 }))));
    c.fillStyle = finish.back;
    c.fillRect(0, 0, cw, ch);
    // the wafer mark, etched
    c.save();
    c.translate(cw / 2, ch * .53);
    c.strokeStyle = finish.ink;
    c.globalAlpha = stuck.length ? .35 : .8;
    c.lineWidth = 3;
    c.beginPath(); c.arc(0, 0, 74, 0, 7); c.stroke();
    c.beginPath(); c.arc(0, 0, 70, 0, 7); c.clip();
    c.lineWidth = 1.6;
    c.beginPath();
    for (let i = -70; i <= 70; i += 20) { c.moveTo(i, -80); c.lineTo(i, 80); c.moveTo(-80, i); c.lineTo(80, i); }
    c.stroke();
    c.restore();
    c.fillStyle = finish.ink;
    c.globalAlpha = .75;
    c.font = '600 26px "Bricolage Grotesque", sans-serif';
    c.textAlign = 'center';
    c.fillText('zuabi.dev', cw / 2, ch * .955);
    c.globalAlpha = 1;
    stuck.forEach((s, i) => {
      const [x, y, a] = SPOTS[s.spot % SPOTS.length];
      c.save();
      c.translate(x * cw, y * ch);
      c.rotate(a);
      c.shadowColor = 'rgba(0,0,0,.4)';
      c.shadowBlur = 14;
      c.shadowOffsetY = 5;
      const size = 262;
      c.drawImage(pics[i], -size / 2, -size / 2, size, size);
      c.restore();
    });
    tex.needsUpdate = true;
  }

  return {
    group, sw, sh, w, h,
    hole, glass,
    async setFinish(name) {
      finish = FINISHES[name] || FINISHES.graphite;
      metal.color.set(finish.frame);
      metal.roughness = finish.rough;
      metal.metalness = finish.metal;
      back.color.set('#ffffff');
      plain.color.set(finish.back).multiplyScalar(1.5);
      await paintBack();
    },
    async setStickers(list) { stuck = list; await paintBack(); },
    dispose() { own.forEach(x => x.dispose()); group.removeFromParent(); },
  };
}

const pictures = new Map();
function image(markup) {
  if (!pictures.has(markup)) {
    pictures.set(markup, new Promise((ok, no) => {
      const i = new Image();
      i.onload = () => ok(i);
      i.onerror = no;
      i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(markup);
    }));
  }
  return pictures.get(markup);
}
