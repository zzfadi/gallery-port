// Living nebula background: domain-warped fbm in WebGL, tinted by the current level's hue,
// pulled toward the mouse, and dimmed on inner pages.
(function () {
  const canvas = document.getElementById("gl");
  const gl = canvas && (canvas.getContext("webgl", { antialias: false, alpha: false, powerPreference: "high-performance" }));
  const state = { hue: 268, hueT: 268, inten: 1, intenT: 1, mx: .5, my: .5, tmx: .5, tmy: .5, scroll: 0, pulse: 0 };
  window.GL = {
    setHue(h) { state.hueT = h; },
    setIntensity(v) { state.intenT = v; },
    pulse() { state.pulse = 1; },
  };
  if (!gl) { canvas && (canvas.style.background = "radial-gradient(80% 60% at 70% 30%, #2a1450, #07060b)"); return; }

  const vs = `attribute vec2 p; void main(){ gl_Position = vec4(p,0.,1.); }`;
  const fs = `
  precision highp float;
  uniform vec2 r; uniform float t; uniform vec2 m; uniform float hue; uniform float inten; uniform float sc; uniform float pulse;
  float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
  float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
    return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
  float fbm(vec2 p){ float v=0., a=.5; mat2 R=mat2(.8,.6,-.6,.8); for(int i=0;i<5;i++){ v+=a*n(p); p=R*p*2.02+.13; a*=.5; } return v; }
  vec3 hsl(float H, float S, float L){ vec3 k = clamp(abs(mod(H*6.+vec3(0.,4.,2.),6.)-3.)-1.,0.,1.); return L + S*(k-.5)*(1.-abs(2.*L-1.)); }
  void main(){
    vec2 uv = gl_FragCoord.xy / r; vec2 p = (gl_FragCoord.xy - .5*r) / r.y;
    vec2 mo = (m - .5) * vec2(r.x/r.y, 1.);
    float T = t * .045;
    p.y += sc * .00012;
    vec2 q = vec2(fbm(p*1.6 + T), fbm(p*1.6 - T + 4.2));
    vec2 w = vec2(fbm(p*1.3 + 3.*q + vec2(1.7,9.2) + T*1.3), fbm(p*1.3 + 3.*q + vec2(8.3,2.8) - T));
    float d = length(p - mo);
    float f = fbm(p*1.2 + 3.2*w + .6*exp(-d*2.5));
    float H = hue/360.;
    vec3 c1 = hsl(H, .85, .5);
    vec3 c2 = hsl(H + .09, .95, .55);   // warmer neighbour
    vec3 c3 = hsl(.06, 1., .58);        // ember
    vec3 col = mix(vec3(.02,.015,.04), c1*.55, smoothstep(.25,.85,f));
    col = mix(col, c2*.7, smoothstep(.55,1.,length(w)*.75) * .6);
    col += c3 * pow(smoothstep(.62,1.05,f*q.x*1.6), 2.) * .55;
    col += hsl(H, .9, .65) * exp(-d*3.2) * (.18 + pulse*.6);
    // stars
    vec2 g = gl_FragCoord.xy / 3.; float s = h(floor(g)); col += step(.9985, s) * (.5+.5*sin(t*2.+s*90.)) * .8;
    // horizon line glow
    col += c3 * .08 * exp(-abs(uv.y - .18) * 40.) * smoothstep(0.,.6,uv.x) * smoothstep(1.,.4,uv.x);
    col *= inten;
    col = pow(col, vec3(.92));
    gl_FragColor = vec4(col, 1.);
  }`;
  function sh(type, src) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s)); return s; }
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(pr); gl.useProgram(pr);
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 3,-1, -1,3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(pr, "p"); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const U = {}; ["r","t","m","hue","inten","sc","pulse"].forEach(k => U[k] = gl.getUniformLocation(pr, k));

  const DPR = Math.min(window.devicePixelRatio || 1, 1.5) * .5; // render at half res; it's a blurry nebula anyway
  function resize() { canvas.width = Math.round(innerWidth * DPR); canvas.height = Math.round(innerHeight * DPR); gl.viewport(0, 0, canvas.width, canvas.height); }
  addEventListener("resize", resize); resize();
  addEventListener("pointermove", e => { state.tmx = e.clientX / innerWidth; state.tmy = 1 - e.clientY / innerHeight; });
  addEventListener("scroll", () => { state.scroll = scrollY; }, { passive: true });

  const t0 = performance.now();
  function frame(now) {
    requestAnimationFrame(frame);
    if (document.hidden) return;
    state.hue += (state.hueT - state.hue) * .03;
    state.inten += (state.intenT - state.inten) * .04;
    state.mx += (state.tmx - state.mx) * .05; state.my += (state.tmy - state.my) * .05;
    state.pulse *= .94;
    gl.uniform2f(U.r, canvas.width, canvas.height);
    gl.uniform1f(U.t, (now - t0) / 1000);
    gl.uniform2f(U.m, state.mx, state.my);
    gl.uniform1f(U.hue, state.hue);
    gl.uniform1f(U.inten, state.inten);
    gl.uniform1f(U.sc, state.scroll);
    gl.uniform1f(U.pulse, state.pulse);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  requestAnimationFrame(frame);
})();
