// The splash's way out, ported from ameen-abdullah.dev's post-processing (hero chunk, `sw_reveal` /
// `effect_swirl`; .reanimate/ameen/spec.md). In polar coordinates around the screen centre, a band of
// radius [-0.1, p·(0.25 + swirl·p)] opens as `p` goes 0→4, so a hole with flame-like swirl edges
// spreads out from the middle. Here the hole is cut in a sheet of the accent colour over the page.

const VERT = `#version 300 es
in vec2 a; void main() { gl_Position = vec4(a, 0., 1.); }`;

const FRAG = `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uP, uT;
uniform vec3 uColor;
uniform float uFreq, uDist, uEdge;
uniform int uOct;
out vec4 o;

// classic Perlin 3D (Gustavson), standing in for MaterialX mx_noise_float: about -1..1
vec4 perm(vec4 x) { return mod(((x * 34.) + 1.) * x, 289.); }
vec4 tis(vec4 r) { return 1.79284291400159 - .85373472095314 * r; }
vec3 fade(vec3 t) { return t * t * t * (t * (t * 6. - 15.) + 10.); }
float noise(vec3 P) {
  vec3 Pi0 = floor(P), Pi1 = Pi0 + 1.; Pi0 = mod(Pi0, 289.); Pi1 = mod(Pi1, 289.);
  vec3 Pf0 = fract(P), Pf1 = Pf0 - 1.;
  vec4 ix = vec4(Pi0.x, Pi1.x, Pi0.x, Pi1.x), iy = vec4(Pi0.yy, Pi1.yy);
  vec4 ixy = perm(perm(ix) + iy), ixy0 = perm(ixy + Pi0.zzzz), ixy1 = perm(ixy + Pi1.zzzz);
  vec4 gx0 = ixy0 / 7., gy0 = fract(floor(gx0) / 7.) - .5; gx0 = fract(gx0);
  vec4 gz0 = .5 - abs(gx0) - abs(gy0), sz0 = step(gz0, vec4(0));
  gx0 -= sz0 * (step(0., gx0) - .5); gy0 -= sz0 * (step(0., gy0) - .5);
  vec4 gx1 = ixy1 / 7., gy1 = fract(floor(gx1) / 7.) - .5; gx1 = fract(gx1);
  vec4 gz1 = .5 - abs(gx1) - abs(gy1), sz1 = step(gz1, vec4(0));
  gx1 -= sz1 * (step(0., gx1) - .5); gy1 -= sz1 * (step(0., gy1) - .5);
  vec3 g000 = vec3(gx0.x, gy0.x, gz0.x), g100 = vec3(gx0.y, gy0.y, gz0.y), g010 = vec3(gx0.z, gy0.z, gz0.z), g110 = vec3(gx0.w, gy0.w, gz0.w);
  vec3 g001 = vec3(gx1.x, gy1.x, gz1.x), g101 = vec3(gx1.y, gy1.y, gz1.y), g011 = vec3(gx1.z, gy1.z, gz1.z), g111 = vec3(gx1.w, gy1.w, gz1.w);
  vec4 n0 = tis(vec4(dot(g000, g000), dot(g010, g010), dot(g100, g100), dot(g110, g110)));
  g000 *= n0.x; g010 *= n0.y; g100 *= n0.z; g110 *= n0.w;
  vec4 n1 = tis(vec4(dot(g001, g001), dot(g011, g011), dot(g101, g101), dot(g111, g111)));
  g001 *= n1.x; g011 *= n1.y; g101 *= n1.z; g111 *= n1.w;
  float n000 = dot(g000, Pf0), n100 = dot(g100, vec3(Pf1.x, Pf0.yz)), n010 = dot(g010, vec3(Pf0.x, Pf1.y, Pf0.z)), n110 = dot(g110, vec3(Pf1.xy, Pf0.z));
  float n001 = dot(g001, vec3(Pf0.xy, Pf1.z)), n101 = dot(g101, vec3(Pf1.x, Pf0.y, Pf1.z)), n011 = dot(g011, vec3(Pf0.x, Pf1.yz)), n111 = dot(g111, Pf1);
  vec3 f = fade(Pf0);
  vec4 nz = mix(vec4(n000, n100, n010, n110), vec4(n001, n101, n011, n111), f.z);
  vec2 nyz = mix(nz.xy, nz.zw, f.y);
  return 2.2 * mix(nyz.x, nyz.y, f.x);
}
// mx_fractal_noise_float(p, octaves, lacunarity 3.4, diminish .26, amplitude 1)
float fbm(vec3 p) {
  float r = 0., a = 1.;
  for (int i = 0; i < 4; i++) { if (i >= uOct) break; r += a * noise(p); a *= .26; p *= 3.4; }
  return r;
}
// effect_swirl (speed .2, emission 1)
float swirl(vec2 p, float off) {
  vec2 h = p * 2.; float g = uT * .2;
  float i = noise(vec3(h * vec2(1, 5) * uFreq, g * .25)) * .5 + .5;
  float f = fbm(vec3(h * vec2(15, 1) * uFreq + vec2(i * uDist, off), g * .025));
  f = abs(f) * sqrt(h.y / 5.);
  f += noise(vec3(h * vec2(6, 2) * uFreq, g * .25)) * .5 + .5;
  return f * .5;
}
float line(float v, float s, float e, float w) { return 1. - smoothstep(0., w, max(s - v, v - e)); }

void main() {
  float ar = uRes.x / uRes.y;
  vec2 uv = gl_FragCoord.xy / uRes, ms = vec2(ar, 1.), r = vec2(uv.x * ar, uv.y) - ms * .5;
  vec2 g = vec2((atan(r.y, r.x) / 3.14159265 * .5 + .5) * ar, length(r)); // rectToPolar
  g.x = mod(g.x + .5, ar);
  float I = max(uP, 0.);
  float c = min(line(g.x, -1., .04, .5) + line(g.x, ar - .04, ar + 1., .5), 1.); // hides the seam
  float m = swirl(g, 0.);
  g.x = mod(g.x + .6, ar);
  float s = mix(m, swirl(g, -1020.), c);
  float k = smoothstep(.31, .6, line(g.y, -.1, I * .25 + s * I, uEdge)) * min(I, 1.);
  o = vec4(uColor, 1.) * (1. - k); // premultiplied
}`;

export type SplashReveal = { play: (duration: number, ease: (t: number) => number) => Promise<void>; destroy: () => void };

/** A sheet of `color` over the page; `play` cuts the swirl hole open. Null without WebGL2. */
export function createSplashReveal(canvas: HTMLCanvasElement, color: string): SplashReveal | null {
  const gl = canvas.getContext("webgl2", { premultipliedAlpha: true, antialias: false });
  if (!gl) return null;
  const sh = (type: number, src: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return s;
  };
  const prog = gl.createProgram()!;
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT));
  gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const u = (n: string) => gl.getUniformLocation(prog, n);

  // their two presets: the phone one is finer, without the distortion, and a single octave
  const phone = window.matchMedia("(pointer: coarse)").matches || window.innerWidth < 768;
  gl.uniform1f(u("uFreq"), phone ? 5 : 1.2);
  gl.uniform1f(u("uDist"), phone ? 0 : 2);
  gl.uniform1f(u("uEdge"), phone ? 0.14 : 0.09);
  gl.uniform1i(u("uOct"), phone ? 1 : 4);
  const hex = parseInt(color.replace("#", ""), 16);
  gl.uniform3f(u("uColor"), (hex >> 16) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255);

  const size = () => {
    const W = window.innerWidth, H = window.innerHeight;
    const dpr = phone ? 1 : Math.min(window.devicePixelRatio || 1, 1.25, Math.sqrt(3.7e6 / (W * H))); // their cap
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(u("uRes"), canvas.width, canvas.height);
  };
  const t0 = performance.now();
  const draw = (p: number) => {
    gl.uniform1f(u("uP"), p);
    gl.uniform1f(u("uT"), (performance.now() - t0) / 1000);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  size();
  draw(0);
  const onResize = () => (size(), draw(0));
  window.addEventListener("resize", onResize);

  let raf = 0;
  return {
    play: (duration, ease) =>
      new Promise((done) => {
        const start = performance.now();
        const tick = (now: number) => {
          const t = Math.min(1, (now - start) / (duration * 1000));
          const p = 4 * ease(t);
          if (p > 3.8) return done(); // their cut-off: past it the scene shows whole
          draw(p);
          raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
      }),
    destroy: () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize); // the context goes with the canvas (a lost one could not be reused by a remount)
    },
  };
}
