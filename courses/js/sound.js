// Tiny synthesised sounds, so the phone feels like an object. Silent until the learner turns sound on.

export function createSound(store) {
  let ctx = null;
  let out = null;

  const ready = () => {
    if (!store.pref('sound')) return null;
    try {
      if (!ctx) {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
        out = ctx.createGain();
        out.gain.value = .5;
        out.connect(ctx.destination);
      }
      if (ctx.state === 'suspended') ctx.resume();
      return ctx;
    } catch { return null; }
  };

  function tone({ f = 440, to = f, t = .12, type = 'sine', g = .2, at = 0 }) {
    const c = ready();
    if (!c) return;
    const t0 = c.currentTime + at;
    const o = c.createOscillator();
    const v = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t0);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t0 + t);
    v.gain.setValueAtTime(0, t0);
    v.gain.linearRampToValueAtTime(g, t0 + .006);
    v.gain.exponentialRampToValueAtTime(.0001, t0 + t);
    o.connect(v).connect(out);
    o.start(t0);
    o.stop(t0 + t + .02);
  }

  function noise({ t = .2, f = 900, q = .8, g = .2, at = 0, to = f }) {
    const c = ready();
    if (!c) return;
    const t0 = c.currentTime + at;
    const n = Math.ceil(c.sampleRate * t);
    const buf = c.createBuffer(1, n, c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    const src = c.createBufferSource();
    const flt = c.createBiquadFilter();
    const v = c.createGain();
    src.buffer = buf;
    flt.type = 'bandpass';
    flt.Q.value = q;
    flt.frequency.setValueAtTime(f, t0);
    flt.frequency.exponentialRampToValueAtTime(Math.max(40, to), t0 + t);
    v.gain.setValueAtTime(0, t0);
    v.gain.linearRampToValueAtTime(g, t0 + t * .3);
    v.gain.exponentialRampToValueAtTime(.0001, t0 + t);
    src.connect(flt).connect(v).connect(out);
    src.start(t0);
  }

  return {
    ready,
    tick: () => tone({ f: 1500, to: 900, t: .035, g: .05, type: 'triangle' }),
    tap: () => tone({ f: 620, to: 420, t: .06, g: .1, type: 'triangle' }),
    like: () => { tone({ f: 520, to: 780, t: .1, g: .14 }); tone({ f: 780, to: 1180, t: .14, g: .12, at: .07 }); },
    right: () => [523, 659, 784].forEach((f, i) => tone({ f, t: .2, g: .15, at: i * .07, type: 'triangle' })),
    wrong: () => { tone({ f: 230, to: 170, t: .2, g: .16, type: 'sawtooth' }); },
    win: () => [523, 659, 784, 1047, 1319].forEach((f, i) => tone({ f, t: .34, g: .14, at: i * .085, type: 'triangle' })),
    bell: () => { tone({ f: 1320, t: .7, g: .16 }); tone({ f: 1980, t: .5, g: .07 }); },
    turn: () => noise({ t: .38, f: 380, to: 1500, g: .16 }),
    thud: (g = 1) => { tone({ f: 120, to: 48, t: .13, g: .3 * g }); noise({ t: .05, f: 1600, g: .1 * g }); },
    stamp: () => { tone({ f: 170, to: 70, t: .09, g: .3 }); noise({ t: .04, f: 2400, g: .12 }); },
    buzz: () => { for (let i = 0; i < 3; i++) tone({ f: 88, t: .07, g: .22, type: 'square', at: i * .09 }); },
  };
}
