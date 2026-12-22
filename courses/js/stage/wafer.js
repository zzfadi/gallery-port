// The silicon wafer under the phone. Finished cards light its dies, from the middle outwards.
// One shader draws all of it: dies, the thin-film sheen, the phone's shadow, its light and its reflection.
import * as T from '../../vendor/three/three.js';

const N = 24; // dies across
export const RADIUS = 6.3;

const vertex = `varying vec2 p; varying vec3 wp;
void main(){ p = position.xy / ${RADIUS.toFixed(1)}; vec4 w = modelMatrix * vec4(position, 1.); wp = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;

const fragment = `precision highp float;
varying vec2 p; varying vec3 wp;
uniform float time, shine, wave, dim, land;
uniform vec3 tint, up, foot;
uniform mat4 inv;      // world -> phone
uniform vec2 half2;    // half the screen
uniform sampler2D lit;
const float N = ${N.toFixed(1)};
float hash(vec2 q){ return fract(sin(dot(q, vec2(41.3, 289.1))) * 43758.5453); }
float box(vec2 q, vec2 b, float r){ vec2 d = abs(q) - b + r; return length(max(d, 0.)) + min(max(d.x, d.y), 0.) - r; }
void main(){
  float r = length(p);
  float aa = fwidth(r);
  float inside = 1. - smoothstep(1. - aa, 1. + aa * .5, r);
  float halo = r > 1. ? exp(-(r - 1.) * 34.) * .55 : 0.;
  if (inside + halo < .004) discard;
  vec3 eye = normalize(wp - cameraPosition);

  // silicon, the site's own bronze
  vec3 col = mix(vec3(.375, .295, .118), vec3(.235, .18, .066), smoothstep(0., .52, r));
  col = mix(col, vec3(.12, .09, .034), smoothstep(.5, 1., r));

  // dies: fine streets between them, and the two wide ones through the middle
  vec2 g = p * N * .5 + .5;
  vec2 id = floor(g), f = fract(g);
  vec2 fw = fwidth(g);
  vec2 gap = smoothstep(vec2(.018) + fw, vec2(.018), min(f, 1. - f)) * min(vec2(1.), vec2(.045) / fw + .35);
  float street = max(gap.x, gap.y);
  float whole = step(length(id / (N * .5)) + .06, .985);
  float cell = hash(id * 1.7 + 3.);
  col *= .93 + .14 * cell * whole;
  col += vec3(1., .89, .69) * street * .125;
  vec2 band = 1. - smoothstep(vec2(.3), vec2(.62), abs(p * N * .5));
  col += vec3(1., .84, .51) * max(band.x, band.y) * .075;

  // thin film: colour slides over the disc as you or the light move
  float a = atan(p.y, p.x);
  float turn = time * .12 + eye.x * 2.2;
  float s1 = pow(max(0., cos(a - turn)), 26.) + pow(max(0., cos(a - turn + 3.1416)), 26.);
  float s2 = pow(max(0., cos(a - turn - 1.05)), 40.) + pow(max(0., cos(a - turn + 2.09)), 40.);
  float s3 = pow(max(0., cos(a - turn + 1.2)), 60.) + pow(max(0., cos(a - turn - 1.94)), 60.);
  float spread = smoothstep(.02, .5, r);
  col += (vec3(1., .86, .6) * s1 * .27 + vec3(.5, .68, 1.) * s2 * .19 + vec3(1., .52, .68) * s3 * .15) * spread * shine;

  // finished cards
  vec4 t = texture2D(lit, (id + N * .5 + .5) / N);
  float on = t.r * whole * (1. - street);
  float ring = exp(-pow((r - wave * 1.25) * 7., 2.)) * step(.001, wave) * (1. - wave);
  vec2 c = abs(f - .5);
  float core = 1. - smoothstep(.2, .5, max(c.x, c.y));
  col = mix(col, vec3(1., .74, .2) * (.62 + .5 * core + .16 * sin(time * 1.3 + hash(id) * 6.3)), on * .86);
  col += vec3(1., .8, .4) * t.g * whole * 1.3 * (1. - street * .6);
  col += vec3(1., .82, .45) * ring * (.35 + .9 * whole * (1. - street));

  // the phone above: shadow, the light of its screen, its reflection
  vec2 d = (wp.xz - foot.xz) * vec2(land, 1.4);
  float dist = length(d);
  col *= 1. - .62 * exp(-dist * dist * .32) * foot.y;
  vec2 glow = wp.xz - foot.xz - vec2(0., 1.7);
  col += tint * exp(-dot(glow, glow) * .115) * .3 * dim;
  vec3 ray = reflect(eye, up);
  vec3 o = (inv * vec4(wp, 1.)).xyz;
  vec3 v = (inv * vec4(ray, 0.)).xyz;
  float k = -o.z / v.z;
  if (k > 0.) {
    vec2 h = o.xy + v.xy * k;
    float soft = .12 + k * .13;
    float body = 1. - smoothstep(-soft, soft, box(h, half2 + .12, .6));
    float scr = 1. - smoothstep(-soft, soft, box(h, half2, .5));
    float fres = .16 + .84 * pow(1. - abs(dot(eye, up)), 3.);
    float fade = fres * exp(-k * .12) * (1. - street * .4);
    col = mix(col, vec3(.03, .035, .05), body * fade * .7);
    if (v.z < 0.) col += tint * scr * fade * 1.15 * dim;
  }

  // rim: a bright bevel that glows a little into the dark
  float glowIn = exp(-pow((1. - r) * 26., 2.)) * .55 + exp(-(1. - r) * 9.) * .16;
  float lineIn = smoothstep(.978, .99, r);
  float sweep = .72 + .28 * cos(a * 2. - turn * 3.);
  col += vec3(1., .78, .36) * glowIn * sweep;
  col = mix(col, vec3(1., .84, .52), lineIn * .9 * sweep);
  col = mix(vec3(1., .76, .34), col, step(r, 1.));
  gl_FragColor = vec4(col, (r <= 1. ? 1. : max(inside, halo * sweep)) * shine);
}`;

export function buildWafer() {
  const data = new Uint8Array(N * N * 4);
  const tex = new T.DataTexture(data, N, N, T.RGBAFormat);
  tex.magFilter = tex.minFilter = T.NearestFilter;
  tex.needsUpdate = true;

  // the order in which dies light up: middle first, inside the disc only
  const order = [];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const dx = x - N / 2;
    const dy = y - N / 2;
    const r = Math.hypot(dx, dy) / (N / 2);
    if (r + .06 < .985) order.push([r + ((x * 7 + y * 13) % 5) * .012, (y * N + x) * 4]);
  }
  order.sort((a, b) => a[0] - b[0]);

  const mat = new T.ShaderMaterial({
    vertexShader: vertex, fragmentShader: fragment, transparent: true,
    uniforms: {
      time: { value: 0 }, shine: { value: 1 }, wave: { value: 0 }, dim: { value: 1 }, land: { value: 1 },
      tint: { value: new T.Color(1, .7, .2) }, up: { value: new T.Vector3(0, 1, 0) }, foot: { value: new T.Vector3() },
      inv: { value: new T.Matrix4() }, half2: { value: new T.Vector2(1.95, 4.22) }, lit: { value: tex },
    },
  });
  const mesh = new T.Mesh(new T.CircleGeometry(RADIUS * 1.14, 128), mat);
  mesh.renderOrder = 2;

  // the disc has a thin edge
  const side = new T.Mesh(new T.CylinderGeometry(RADIUS, RADIUS, .09, 128, 1, true), new T.MeshBasicMaterial({ color: '#3a2809' }));
  side.rotation.x = Math.PI / 2;
  side.position.z = -.047;
  mesh.add(side);

  let shown = 0;
  const flashes = new Map();
  return {
    mesh, u: mat.uniforms,
    /** Light the first `n` of `total` shares of the disc. New ones flash. */
    light(n, total, flash = true) {
      const want = Math.round(order.length * Math.min(1, n / Math.max(1, total)));
      for (let i = 0; i < order.length; i++) {
        const o = order[i][1];
        const on = i < want;
        if (on && !data[o] && flash) flashes.set(o, 1 + (i - shown) * .05);
        data[o] = on ? 255 : 0;
      }
      shown = want;
      tex.needsUpdate = true;
    },
    tick(dt) {
      if (!flashes.size) return false;
      for (const [o, v] of flashes) {
        const next = v - dt * 1.1;
        if (next <= 0) { flashes.delete(o); data[o + 1] = 0; } else { flashes.set(o, next); data[o + 1] = next > 1 ? 0 : Math.round(next * 255); }
      }
      tex.needsUpdate = true;
      return true;
    },
  };
}
