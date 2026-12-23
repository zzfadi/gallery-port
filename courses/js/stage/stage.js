// The room: camera, light, wafer, dust and the phone, and the maths that keeps the real page glued to its screen.
import * as T from '../../vendor/three/three.js';
import { clamp } from '../util.js';
import { buildPhone, DEPTH } from './body.js';
import { buildWafer } from './wafer.js';
import { PhoneBody } from './physics.js';

const FOV = 28;
const CAM = 26;                                  // distance from the camera to the middle of the room
const TAN = 2 * Math.tan(FOV * Math.PI / 360);   // visible height at distance 1
const SW = 3.9;                                  // the screen's short side, in room units
const Z = new T.Vector3(0, 0, 1);
const LAND = new T.Quaternion().setFromAxisAngle(Z, Math.PI / 2);
const BACK = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), Math.PI);

export async function createStage({ canvas, phone, space, view, store, env, sound, stickers, live }) {
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0, 0);
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  let dpr = Math.min(2, devicePixelRatio || 1);

  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(FOV, 1, 1, 90);
  camera.position.set(0, 0, CAM);
  scene.environment = studioLight(renderer);
  const key = new T.DirectionalLight('#fff1d8', 1.5);
  key.position.set(-6, 9, 12);
  scene.add(key);

  /* ---------- things in the room ---------- */
  const room = new T.Group();
  scene.add(room);
  const wafer = buildWafer();
  wafer.mesh.rotation.x = -Math.PI / 2 + .13;
  wafer.mesh.position.set(0, -4.15, -1);
  room.add(wafer.mesh);
  const dust = makeDust();
  room.add(dust.points);
  const aura = makeAura();
  scene.add(aura.mesh);

  let win = { w: 1, h: 1 };
  let real = view.own ? view.own.H / view.own.W : 844 / 390;
  let body = buildPhone(SW, SW * real);
  scene.add(body.group);
  const rigid = new PhoneBody(body.w, body.h);

  const calm = () => env.reduced || store.pref('calm');
  const gone = new AbortController(); // everything outside of this room that has to stop listening when the room is lost
  const { signal } = gone;

  /* ---------- where the phone wants to be ---------- */
  const at = { orient: view.orient, near: false, inside: false, flip: false, home: { x: 0, y: 0 }, tilt: { x: 0, y: 0 }, drag: null };
  const goalQ = new T.Quaternion();
  const euler = new T.Euler();
  let fitNow = { W: view.W, H: view.H, scale: view.scale, rise: view.rise };

  function aim() {
    const land = at.orient === 'land';
    const long = SW * real;
    let px = fitNow.W * fitNow.scale / (land ? long : SW); // screen pixels per room unit
    let { x, y } = at.home;
    if (at.inside) { px = land ? Math.max(win.w / long, win.h / SW) : Math.max(win.w / SW, win.h / long); x = y = 0; }
    else if (!at.near && !view.own) { px *= win.w < 560 ? .8 : .76; y -= win.h * .05; x = 0; }
    if (land) { x = 0; y = 0; }
    if (view.own && !at.inside) y = -fitNow.rise;
    const dist = win.h / (px * TAN);
    rigid.goal.p.set(x / px, -y / px, CAM - dist - DEPTH / 2);
    goalQ.identity();
    if (land) goalQ.copy(LAND);
    if (at.flip) goalQ.premultiply(BACK);
    const t = at.drag || (at.inside ? { x: 0, y: 0 } : at.tilt);
    goalQ.premultiply(new T.Quaternion().setFromEuler(euler.set(t.y, t.x, 0, 'YXZ')));
    rigid.goal.q.copy(goalQ);
    wake();
  }

  /* ---------- glue: the page's own pixels onto the phone's glass ---------- */
  const mvp = new T.Matrix4();
  const m4 = new T.Matrix4();
  let H = null;     // page pixels -> window pixels, 3 × 3
  let Hi = null;
  let shownAs = '';
  const facing = new T.Vector3();
  const toCam = new T.Vector3();

  function glue(resting) {
    const { W, H: hh } = { W: view.W, H: view.H };
    const land = view.orient === 'land';
    const long = SW * real;
    const g = body.group;
    g.updateMatrixWorld();
    // is its front towards us?
    facing.set(0, 0, 1).applyQuaternion(g.quaternion);
    toCam.copy(camera.position).sub(g.position);
    const front = facing.dot(toCam) > 0;
    phone.style.visibility = front ? '' : 'hidden';

    mvp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).multiply(g.matrixWorld);
    // page (x right, y down) -> a point on the glass, in the phone's own axes
    const s = land ? long / W : SW / W;
    const place = land
      ? m4.set(0, -s, 0, hh / 2 * s, -s, 0, 0, W / 2 * s, 0, 0, 1, DEPTH / 2 + .002, 0, 0, 0, 1)
      : m4.set(s, 0, 0, -W / 2 * s, 0, -s, 0, hh / 2 * s, 0, 0, 1, DEPTH / 2 + .002, 0, 0, 0, 1);
    mvp.multiply(place);
    const e = mvp.elements;
    const hw = win.w / 2;
    const hv = win.h / 2;
    const wx = e[3];
    const wy = e[7];
    const w1 = e[15];
    H = [
      hw * (e[0] + wx), hw * (e[4] + wy), hw * (e[12] + w1),
      hv * (wx - e[1]), hv * (wy - e[5]), hv * (w1 - e[13]),
      wx, wy, w1,
    ].map(v => v / w1);
    Hi = null;
    let css;
    if (resting) { // straight on: a plain move and scale keeps the text razor sharp
      const k = Math.abs(H[0] - 1) < .004 ? 1 : +H[0].toFixed(5);
      const snap = v => Math.round(v * dpr) / dpr;
      css = `translate(${snap(H[2])}px, ${snap(H[5])}px)${k === 1 ? '' : ` scale(${k})`}`;
    } else {
      css = `matrix3d(${[H[0], H[3], 0, H[6], H[1], H[4], 0, H[7], 0, 0, 1, 0, H[2], H[5], 0, 1].map(v => +v.toFixed(7)).join(',')})`;
    }
    if (css !== shownAs) { phone.style.transform = css; shownAs = css; }
    phone.classList.toggle('moving', !resting);
  }

  function toLocal(x, y) {
    if (!H) return [0, 0];
    if (!Hi) {
      const [a, b, c, d, e, f, g, h, i] = H;
      const A = e * i - f * h;
      const B = f * g - d * i;
      const C = d * h - e * g;
      Hi = [A, c * h - b * i, b * f - c * e, B, a * i - c * g, c * d - a * f, C, b * g - a * h, a * e - b * d];
    }
    const w = Hi[6] * x + Hi[7] * y + Hi[8];
    return [(Hi[0] * x + Hi[1] * y + Hi[2]) / w, (Hi[3] * x + Hi[4] * y + Hi[5]) / w];
  }

  /* ---------- light that follows the picture ---------- */
  const tint = new T.Color(1, .7, .25);
  const tintGoal = tint.clone();
  const tiny = document.createElement('canvas');
  tiny.width = tiny.height = 6;
  const pen = tiny.getContext('2d', { willReadFrequently: true });
  let sampled = 0;
  let base = tint.clone();
  function sample(now) {
    if (now - sampled < 420) return;
    sampled = now;
    const v = live?.();
    if (!v) { tintGoal.copy(base); return; }
    try {
      pen.drawImage(v, 0, 0, 6, 6);
      const d = pen.getImageData(0, 0, 6, 6).data;
      let r = 0; let g = 0; let b = 0;
      for (let i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; }
      const n = d.length / 4 * 255;
      tintGoal.setRGB(r / n, g / n, b / n).multiplyScalar(1.5).lerp(base, .25);
    } catch { live = null; }
  }

  /* ---------- the loop ---------- */
  let raf = 0;
  let last = 0;
  let time = 0;
  let asleep = false;
  let quietSince = 0;
  let power = 0;            // the room fading in
  let wave = 0;
  let clearView = false;
  let slow = 0;
  const waiters = [];

  function wake() { if (!raf && !asleep) { last = 0; raf = requestAnimationFrame(frame); } }

  function frame(now) {
    raf = 0;
    if (asleep) return;
    const dt = last ? Math.min(.05, (now - last) / 1000) : 1 / 60;
    const busy = !rigid.still() || at.drag || rigid.hold;
    // Nothing moves but dust and light: half the frames are plenty.
    if (!busy && last && now - last < 30) { raf = requestAnimationFrame(frame); return; }
    if (busy && last) {
      slow = slow * .96 + (now - last) * .04;
      if (slow > 34 && dpr > 1) { dpr = Math.max(1, dpr - .5); slow = 16; renderer.setPixelRatio(dpr); renderer.setSize(win.w, win.h, false); }
    }
    last = now;
    if (!calm()) time += dt;

    let resting = false;
    if (env.reduced && !rigid.hold) { rigid.settle(); resting = true; } else if (!rigid.step(dt) && !at.drag) { rigid.settle(); resting = true; }
    if (resting && (at.tilt.x || at.tilt.y || !at.near && !at.inside || at.flip)) resting = false;
    draw(now, dt, resting);

    for (let i = waiters.length - 1; i >= 0; i--) if (waiters[i].test()) waiters.splice(i, 1)[0].go();
    const alive = busy || !resting || power < 1 || wave > 0 || !calm() || waiters.length;
    if (alive) raf = requestAnimationFrame(frame);
  }

  const upv = new T.Vector3();
  const inv = new T.Matrix4();
  function draw(now, dt, resting) {
    body.group.position.copy(rigid.p);
    if (!at.near && !at.inside) body.group.position.y += Math.sin(time * 1.5) * .07; // it hovers while it waits
    body.group.quaternion.copy(rigid.q);
    glue(resting);

    power = env.reduced ? 1 : Math.min(1, power + dt * 1.1);
    sample(now);
    tint.lerp(tintGoal, 1 - Math.exp(-dt * 3));

    const off = rigid.angle() + Math.hypot(at.tilt.x, at.tilt.y);
    body.glass.visible = !clearView && off > .01;
    body.glass.material.uniforms.power.value = clamp(off * 1.6) * .34;
    euler.setFromQuaternion(body.group.quaternion, 'YXZ');
    body.glass.material.uniforms.tilt.value.set(euler.y, euler.x);

    const u = wafer.u;
    u.time.value = time;
    u.tint.value.copy(tint);
    u.dim.value = power;
    u.shine.value = power;
    if (wave > 0) { wave += dt * .62; if (wave >= 1) wave = 0; }
    u.wave.value = wave;
    wafer.tick(dt);
    room.updateMatrixWorld();
    u.up.value.copy(upv.set(0, 0, 1).transformDirection(wafer.mesh.matrixWorld));
    u.inv.value.copy(inv.copy(body.group.matrixWorld).invert());
    u.half2.value.set(body.sw / 2, body.sh / 2);
    const lift = clamp(1 - (rigid.p.y + 3.2) / 14, 0, 1);
    u.foot.value.set(rigid.p.x, lift, Math.min(rigid.p.z, 1));
    u.land.value = at.orient === 'land' ? .55 : 1;
    canvas.style.opacity = power;

    dust.points.visible = !calm() && power > .2;
    dust.u.time.value = time;
    dust.u.fade.value = power * (clearView ? .5 : 1);
    dust.u.tint.value.copy(tint);
    aura.mesh.position.set(rigid.p.x, rigid.p.y, rigid.p.z - 1.4);
    aura.mesh.scale.setScalar(at.orient === 'land' ? 1.35 : 1);
    aura.mesh.material.uniforms.tint.value.copy(tint);
    aura.mesh.material.uniforms.power.value = power * .3;

    renderer.render(scene, camera);
  }

  const until = (test, limit = 1600) => new Promise(go => {
    const w = { test, go };
    waiters.push(w);
    setTimeout(() => { const i = waiters.indexOf(w); if (i >= 0) { waiters.splice(i, 1); go(); } }, limit);
    wake();
  });

  /* ---------- hands ---------- */
  const ray = new T.Raycaster();
  const ndc = new T.Vector2();
  const plane = new T.Plane();
  const hit = new T.Vector3();
  const local = new T.Vector3();
  const pointRay = e => { ndc.set(e.clientX / win.w * 2 - 1, 1 - e.clientY / win.h * 2); ray.setFromCamera(ndc, camera); return ray.ray; };

  /** Where a pointer meets the phone, in the phone's own axes, or null. */
  function touches(e, margin = .3) {
    const r = pointRay(e);
    plane.setFromNormalAndCoplanarPoint(facing.set(0, 0, 1).applyQuaternion(rigid.q), rigid.p);
    if (!r.intersectPlane(plane, hit)) return null;
    local.copy(hit).sub(rigid.p).applyQuaternion(qInv.copy(rigid.q).invert());
    return Math.abs(local.x) < body.w / 2 + margin && Math.abs(local.y) < body.h / 2 + margin ? local.clone() : null;
  }
  const qInv = new T.Quaternion();
  const holdPlane = new T.Plane();
  let trail = [];

  space.addEventListener('pointerdown', e => {
    if (e.button || at.inside) return;
    const spot = touches(e);
    space.setPointerCapture(e.pointerId);
    trail = [[e.clientX, e.clientY, e.timeStamp]];
    api.onTouch?.(!!spot);
    if (spot) {
      spot.x = clamp(spot.x, -body.w / 2, body.w / 2);
      spot.y = clamp(spot.y, -body.h / 2, body.h / 2);
      spot.z = 0;
      holdPlane.setFromNormalAndCoplanarPoint(Z, hit);
      rigid.hold = { local: spot, at: hit.clone(), x: e.clientX, y: e.clientY };
      document.body.classList.add('holding');
    } else at.drag = { x: at.flip ? 0 : at.tilt.x, y: at.tilt.y, sx: e.clientX, sy: e.clientY };
    wake();
  }, { signal });
  space.addEventListener('pointermove', e => {
    if (rigid.hold) {
      pointRay(e).intersectPlane(holdPlane, rigid.hold.at);
      trail.push([e.clientX, e.clientY, e.timeStamp]);
      if (trail.length > 8) trail.shift();
    } else if (at.drag) {
      at.drag.x = (e.clientX - at.drag.sx) * .0085;
      at.drag.y = clamp((e.clientY - at.drag.sy) * .005, -1, 1);
      trail.push([e.clientX, e.clientY, e.timeStamp]);
      if (trail.length > 8) trail.shift();
      aim();
    } else canvas.dataset.over = touches(e) ? 'phone' : '';
    if (!e.buttons) space.style.cursor = canvas.dataset.over ? 'grab' : '';
  }, { signal });
  const letGo = e => {
    const [x0, , t0] = trail[0] || [0, 0, 0];
    const dt = Math.max(16, e.timeStamp - t0) / 1000;
    const vx = (e.clientX - x0) / dt;
    if (rigid.hold) {
      const { x, y } = rigid.hold;
      rigid.hold = null;
      document.body.classList.remove('holding');
      const px = fitNow.W * fitNow.scale / (at.orient === 'land' ? SW * real : SW);
      if (Math.abs(vx) > 1100) { rigid.w.y += clamp(vx * .006, -16, 16); rigid.loose = 1.1; sound?.turn(); }
      const moved = Math.hypot(e.clientX - x, e.clientY - y);
      if (moved < 7) api.onTap?.();
      else if (view.own) setTimeout(() => sound?.thud(.5), 240);
      else {
        if (at.orient === 'port' && moved > 40) park(rigid.p.x * px, -rigid.p.y * px);
        setTimeout(() => sound?.thud(.5), 240);
      }
    } else if (at.drag) {
      const far = Math.abs(at.drag.x) > 1.9;
      at.drag = null;
      if (far) at.flip = !at.flip;
      else if (Math.abs(vx) > 1300) { rigid.w.y += clamp(vx * .006, -16, 16); rigid.loose = 1.1; sound?.turn(); }
      api.onFlip?.(at.flip);
    }
    aim();
  };
  space.addEventListener('pointerup', letGo, { signal });
  space.addEventListener('pointercancel', letGo, { signal });
  space.addEventListener('dblclick', e => { if (!touches(e)) { at.flip = false; park(0, 0); api.onFlip?.(false); } }, { signal });

  /** The phone stays where you put it, as long as all of it is still on the page. */
  function park(x, y) {
    const w = fitNow.W * fitNow.scale / 2 + 26;
    const h = fitNow.H * fitNow.scale / 2 + 14;
    const mx = Math.max(0, win.w / 2 - w);
    const my = Math.max(0, win.h / 2 - h);
    at.home.x = Math.abs(x) < 60 ? 0 : clamp(x, -mx, mx);
    at.home.y = clamp(y, -my, my);
    document.body.classList.toggle('parked-left', at.home.x < -win.w * .12);
    aim();
  }

  // the phone looks towards the pointer, and faces you exactly once you are on it
  let still = 0;
  addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse' || calm() || !at.near && power < 1 || rigid.hold || at.drag || at.inside) return;
    clearTimeout(still);
    const on = phone.contains(e.target) || at.orient === 'land' || view.lab?.();
    const x = on ? 0 : clamp((e.clientX - win.w / 2 - at.home.x) / win.w * 2, -1, 1);
    const y = on ? 0 : clamp((e.clientY - win.h / 2 - at.home.y) / win.h * 2, -1, 1);
    const tx = Math.sign(x) * Math.max(0, Math.abs(x) - .1) * .2;
    const ty = y * .07;
    if (Math.abs(tx - at.tilt.x) + Math.abs(ty - at.tilt.y) < .002) return;
    at.tilt.x = tx;
    at.tilt.y = ty;
    aim();
    still = setTimeout(() => { at.tilt.x = at.tilt.y = 0; aim(); }, 1700);
  }, { passive: true, signal });

  /* ---------- what the rest of the app may ask for ---------- */
  let turns = 0;
  const api = {
    toLocal,
    onFlip: null, onTouch: null, onTap: null,
    get near() { return at.near; },

    layout(v) {
      win = { w: innerWidth, h: document.documentElement.clientHeight || innerHeight };
      camera.aspect = win.w / win.h;
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
      renderer.setPixelRatio(dpr);
      renderer.setSize(win.w, win.h, false);
      fitNow = { W: v.W, H: v.H, scale: v.scale, rise: v.rise };
      const shape = v.own ? Math.max(v.own.W, v.own.H) / Math.min(v.own.W, v.own.H) : 844 / 390;
      if (Math.abs(shape - real) > .01) rebuild(shape);
      at.orient = v.orient;
      park(at.home.x, at.home.y);
      wake();
    },

    /** Turn the phone in the hand. `swap` runs halfway, when the picture should change its layout. */
    async turn(to, swap) {
      const mine = ++turns;
      at.orient = to;
      at.flip = false;
      api.onFlip?.(false);
      if (env.reduced) { swap(); fitNow = { W: view.W, H: view.H, scale: view.scale }; aim(); rigid.settle(); wake(); return; }
      const next = view.fitFor(to);
      fitNow = next;
      aim();
      await until(() => rigid.angle() < .82, 700);
      if (mine !== turns) return; // turned again meanwhile
      phone.classList.add('blink');
      await new Promise(r => setTimeout(r, 85));
      if (mine === turns) swap();
      requestAnimationFrame(() => requestAnimationFrame(() => phone.classList.remove('blink')));
      await until(() => rigid.angle() < .04, 900);
    },

    come() { if (at.near) return; at.near = true; rigid.stiff = .42; aim(); until(() => rigid.still(), 2600).then(() => { rigid.stiff = 1; }); },
    leave() { at.near = false; aim(); },

    /** Resolves once the phone has risen and hangs still. */
    arrived: () => until(() => rigid.angle() < .12 && rigid.p.distanceTo(rigid.goal.p) < .35, 5500),

    /** For real phones: fly through the glass. Resolves when the screen fills the window. */
    async dive() {
      at.near = at.inside = true;
      at.flip = false;
      api.onFlip?.(false);
      at.home.x = at.home.y = 0;
      rigid.stiff = .36;
      aim();
      await until(() => rigid.v.length() < .5 && rigid.angle() < .02 && rigid.p.distanceTo(rigid.goal.p) < .05, 2600);
      rigid.stiff = 1;
    },
    /** And out again. `glass`: from right behind the glass, wherever the phone was before. */
    surface(glass) {
      if (glass) { at.inside = true; aim(); rigid.settle(); rigid.stiff = 1; power = 1; }
      at.inside = at.near = false;
      aim();
    },
    /** Be where the phone belongs at once. `near`: on a computer, in front of you. */
    place(near = at.near) { at.near = near; at.inside = false; aim(); rigid.settle(); power = 1; },

    flip() { at.flip = !at.flip; aim(); sound?.turn(); api.onFlip?.(at.flip); },
    center() { park(0, 0); },
    tint(c) { base = new T.Color(c).convertLinearToSRGB(); tintGoal.copy(base); wake(); },
    light(n, total) { wafer.light(n, total, power > .5); wake(); },
    pulse() { if (!calm()) { wave = .02; wake(); } },
    clear(on) { clearView = on; wake(); },

    async stick(list) { await body.setStickers(list); wake(); },
    async setFinish(name) { await body.setFinish(name); wake(); },

    /** A topic is done: turn around, slap the sticker on, turn back. */
    async celebrate(before, after) {
      if (!calm()) { wave = .02; wake(); }
      if (calm() || at.inside || at.orient === 'land') { await body.setStickers(after); wake(); return; }
      await body.setStickers(before);
      await new Promise(r => setTimeout(r, 900));
      if (rigid.hold || at.orient === 'land' || view.lab?.()) { await body.setStickers(after); return; }
      at.flip = true;
      aim();
      sound?.turn();
      await until(() => rigid.angle() < .12, 1300);
      await new Promise(r => setTimeout(r, 180));
      await body.setStickers(after);
      rigid.v.z -= 5; rigid.w.x += 1.1; rigid.w.y += .9;
      sound?.stamp();
      wave = .02;
      wake();
      await new Promise(r => setTimeout(r, 1150));
      at.flip = false;
      aim();
      sound?.turn();
    },

    sleep(on) { asleep = on; canvas.style.visibility = on ? 'hidden' : ''; if (on) { cancelAnimationFrame(raf); raf = 0; } else wake(); },
    wake,
    /** Draw exactly one frame. For tests and still pictures. */
    still(ms = 0) { for (let i = 0; i < ms / 8; i++) rigid.step(.008); power = 1; draw(performance.now(), .016, rigid.still()); },
    rigid, at,
  };

  async function rebuild(shape) {
    const old = body;
    real = shape;
    body = buildPhone(SW, SW * real);
    rigid.size(body.w, body.h);
    scene.add(body.group);
    old.dispose();
    await body.setFinish(store.pref('finish'));
    await body.setStickers(stickers());
    wake();
  }

  canvas.addEventListener('webglcontextlost', e => {
    e.preventDefault();
    asleep = true;
    gone.abort();
    api.onLost?.();
  });

  /* ---------- first look ---------- */
  await body.setFinish(store.pref('finish'));
  await body.setStickers(stickers());
  const deaf = [store.on('pref:finish', n => api.setFinish(n)), store.on('pref:calm', () => { at.tilt.x = at.tilt.y = 0; aim(); })];
  signal.addEventListener('abort', () => deaf.forEach(off => off()));
  api.layout(view);
  rigid.jump(new T.Vector3(0, -9.5, -3), new T.Quaternion().setFromEuler(new T.Euler(.5, -3.6, .1, 'YXZ')));
  rigid.stiff = .16;
  setTimeout(() => { if (rigid.stiff < .2) rigid.stiff = .42; }, 1500);
  if (env.reduced) { aim(); rigid.settle(); power = 1; }
  renderer.compile(scene, camera);
  return api;
}

/** Soft boxes around the phone, only ever seen as reflections in metal and glass. */
function studioLight(renderer) {
  const s = new T.Scene();
  s.background = new T.Color('#0b0f1c');
  const panel = (w, h, color, power, x, y, z) => {
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(color).multiplyScalar(power), side: T.DoubleSide }));
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    s.add(m);
  };
  panel(9, 5, '#ffffff', 5.5, 0, 9, 5);
  panel(2.4, 12, '#dfe8ff', 4.4, -10, 1, 3);
  panel(1.6, 12, '#ffd9a0', 4.6, 10, 0, 2);
  panel(5, 3, '#ffffff', 1.6, 4, 5, 10);
  panel(16, 16, '#d38a1a', .75, 0, -9, 0);
  panel(12, 6, '#33406e', 1.1, 0, 2, -11);
  const gen = new T.PMREMGenerator(renderer);
  const map = gen.fromScene(s, .025).texture;
  gen.dispose();
  return map;
}

function makeDust() {
  const n = 170;
  const pos = new Float32Array(n * 3);
  const rnd = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) {
    pos.set([(Math.random() - .5) * 26, (Math.random() - .5) * 15, -9 + Math.random() * 15], i * 3);
    rnd.set([Math.random(), Math.random()], i * 2);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(pos, 3));
  g.setAttribute('rnd', new T.BufferAttribute(rnd, 2));
  const mat = new T.ShaderMaterial({
    transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    uniforms: { time: { value: 0 }, fade: { value: 0 }, tint: { value: new T.Color() }, px: { value: Math.min(2, devicePixelRatio || 1) } },
    vertexShader: `attribute vec2 rnd; uniform float time, px; varying float a;
      void main(){ vec3 p = position; float t = time * (.05 + rnd.x * .08);
        p.y = mod(p.y + t * 3. + 7.5, 15.) - 7.5; p.x += sin(t * 4. + rnd.y * 20.) * .5;
        vec4 mv = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * mv;
        gl_PointSize = (1.2 + rnd.y * 3.) * px * 26. / -mv.z;
        a = (.12 + .5 * rnd.x) * (.6 + .4 * sin(time * (.4 + rnd.y) + rnd.x * 30.)) * smoothstep(7.5, 5.5, abs(p.y)); }`,
    fragmentShader: `uniform vec3 tint; uniform float fade; varying float a;
      void main(){ float d = length(gl_PointCoord - .5); gl_FragColor = vec4(mix(vec3(1., .86, .6), tint, .35), smoothstep(.5, .05, d) * a * fade); }`,
  });
  const points = new T.Points(g, mat);
  points.frustumCulled = false;
  points.renderOrder = 4;
  return { points, u: mat.uniforms };
}

/** The glow the screen throws into the room behind the phone. */
function makeAura() {
  const mat = new T.ShaderMaterial({
    transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    uniforms: { tint: { value: new T.Color() }, power: { value: 0 } },
    vertexShader: 'varying vec2 v; void main(){ v = uv - .5; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec2 v; uniform vec3 tint; uniform float power;
      float n(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      void main(){ float d = length(v * vec2(1.1, .92)) * 2.; float a = pow(max(0., 1. - d), 2.2) * power; a += (n(gl_FragCoord.xy) - .5) / 255.; gl_FragColor = vec4(tint, max(a, 0.)); }`,
  });
  const mesh = new T.Mesh(new T.PlaneGeometry(24, 24), mat);
  mesh.renderOrder = -1;
  return { mesh };
}
