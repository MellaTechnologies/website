/**
 * About hero background: standing on a lake shore, mountains all around. One full-screen WebGL2
 * fragment shader: sky with sun and clouds, three ranges of mountains (snowy far peaks, a bluish
 * middle range, forested near hills) set on a 360° ring, and the lake mirroring them with
 * ripples, mist and a sun glitter path. The view (where you look, time of day) is a function of
 * the scroll position p: one keyframe per chapter, morning → midday → golden hour → sunset.
 */

export type Lake = {
  /** Scroll position in chapters (0 = first stop, 3 = last), may run past 3 while leaving. */
  setView(p: number): void;
  /** 0 = scene, 1 = page colour. */
  setFade(f: number): void;
  resize(): void;
  setRunning(on: boolean): void;
  /** Resolves once the shader is linked; nothing is drawn before. */
  ready: Promise<void>;
  destroy(): void;
};

export const FRAG = /* glsl */ `#version 300 es
precision highp float;
out vec4 o;
uniform vec2 uRes;
uniform int uOct; // 5, from a uniform so the D3D compiler (ANGLE) keeps the noise loops as loops: unrolled they took 10s to compile
uniform float uTime, uYaw, uPitch, uFov, uMist, uCloud, uSnow, uFade;
uniform vec3 uSun, uZen, uHor, uSunCol, uHaze, uFar, uMid, uNear, uWater, uPaper;

const float ES = -0.012; // the far shore, as an elevation angle (rad) below the horizon

float hash12(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f*f*(3.-2.*f);
  return mix(mix(hash12(i), hash12(i+vec2(1,0)), u.x), mix(hash12(i+vec2(0,1)), hash12(i+vec2(1,1)), u.x), u.y); }
float fbm(vec2 p){ float a = .5, s = 0.; for (int i = 0; i < uOct; i++){ s += a * vnoise(p); p = p * 2.03 + 17.1; a *= .5; } return s; }
float ridged(vec2 p){ float a = .5, s = 0., w = 1.; for (int i = 0; i <= uOct; i++){ float n = 1. - abs(vnoise(p) * 2. - 1.); n *= n; s += a * n * w; w = clamp(n * 1.8, 0., 1.); p = p * 2.07 + 9.7; a *= .5; } return s; }
vec2 ring(float a, float r){ return vec2(cos(a), sin(a)) * r; } // seamless all the way round

// height of each range above the shore (rad), by azimuth
float topFar(float a){ return .015 + .3 * pow(ridged(ring(a, 3.1) + vec2(3.1, 7.4)), 1.8); }
float topMid(float a){ return .008 + .2 * pow(fbm(ring(a, 4.6) + vec2(11., 2.)), 2.3); }
float topNear(float a){
  float h = .004 + .075 * smoothstep(.36, .8, fbm(ring(a, 2.4) + vec2(5., 19.)));
  return h + .0028 * vnoise(vec2(a * 380., 1.)) + .0016 * vnoise(vec2(a * 160., 7.)); // tree line
}
// light on a range at depth y below its crest: the crest's slope, sampled further along the slope
// the deeper you go, so light and shade split along lines running down from the peaks
float faceLit(float a, float y, float side, float hi){
  float s = a + y * .9 * side;
  float d = hi > .5 ? (topFar(s + .012) - topFar(s - .012)) : (topMid(s + .012) - topMid(s - .012));
  return .5 + .5 * tanh(d / .024 * side * .9);
}

vec3 dirOf(float a, float e){ float c = cos(e); return vec3(sin(a) * c, sin(e), -cos(a) * c); }

vec3 sky(vec3 d){
  float e = d.y;
  vec3 col = mix(uHor, uZen, pow(smoothstep(-.03, .6, e), .65));
  float s = max(dot(d, uSun), 0.);
  col += uSunCol * (pow(s, 8.) * .16 + pow(s, 28.) * .18 + pow(s, 160.) * .45);
  col += vec3(.7, .66, .58) * smoothstep(.99955, .9998, s); // the disc
  if (e > 0.) {
    vec2 cp = d.xz / (e + .1) * .8 + vec2(uTime * .012, uTime * .004);
    float c = fbm(cp * .6);
    float m = smoothstep(.52, .8, c) * uCloud * smoothstep(0., .1, e);
    float lit = smoothstep(-.12, .12, c - fbm(cp * .6 + normalize(uSun.xz + 1e-4) * .18));
    vec3 cc = mix(mix(uZen, uHaze, .55) * .92, mix(vec3(1.), uSunCol, .45), lit) + uSunCol * pow(s, 10.) * .35;
    col = mix(col, cc, m);
  }
  return col;
}

// everything above the shore line at (azimuth a, elevation e); px = angular size of a pixel
vec3 above(float a, float e, float px){
  vec3 col = sky(dirOf(a, max(e, -.02)));
  float x = e - ES;
  float sa = atan(uSun.x, -uSun.z);
  float side = sin(a - sa) > 0. ? 1. : -1.; // which side of the sun this column is on (+1: right of it)
  float bottom = clamp(x / px + .5, 0., 1.);
  float sunLow = 1. - smoothstep(.05, .5, uSun.y);

  // looking into the sun: the ranges turn to silhouettes with a bright rim
  float back = smoothstep(.3, .95, dot(normalize(vec2(sin(a), -cos(a))), normalize(vec2(uSun.x, -uSun.z) + 1e-4))) * sunLow;

  // far range: crags and gullies, snow on the tall peaks, lit on the faces turned to the sun
  float tf = topFar(a), yf = max(tf - x, 0.);
  float edge = tf + .005 * vnoise(vec2(a * 150., 4.)) + .0025 * vnoise(vec2(a * 420., 9.)); // rough crest
  float lit = mix(faceLit(a, yf, side, 1.), .22, back);
  float cr = ridged(vec2(a * 24. + yf * 9. * side, x * 20.));
  cr = pow(cr, 1.6);
  float sh = lit * (.35 + 1.1 * cr);
  vec3 rock = uFar * (.42 + .85 * sh);
  float snowLine = tf * .62 + .025 * vnoise(vec2(a * 60., 2.));
  float snow = smoothstep(snowLine, snowLine + .005, x + .06 * (cr - .35)) * smoothstep(.08, .14, tf) * uSnow;
  vec3 snowC = mix(vec3(.95, .96, 1.), uSunCol, .25 + .45 * sunLow) * (.42 + .62 * sh) * (1. - .45 * back);
  vec3 far = mix(rock, snowC, snow);
  far += uSunCol * back * exp(-yf * 160.) * .55;
  far = mix(far, uHaze, .18 + .4 * exp(-x * 24.));
  col = mix(col, far, clamp((edge - x) / px + .5, 0., 1.) * bottom);

  // middle range: rock above, forest on the lower slopes
  float tm = topMid(a), ym = max(tm - x, 0.);
  float litm = mix(faceLit(a, ym, side, 0.), .25, back);
  vec3 mid = uMid * (.6 + .6 * litm) * (.8 + .4 * fbm(vec2(a * 50. + ym * 30. * side, x * 60.)));
  mid += uSunCol * back * exp(-ym * 220.) * .3;
  mid = mix(mid, uNear * (.9 + .3 * litm), smoothstep(.05, .0, x) * .7 * (1. - sunLow * .5));
  mid = mix(mid, uHaze, .16 + .34 * exp(-x * 28.));
  col = mix(col, mid, clamp((tm - x) / px + .5, 0., 1.) * bottom);

  // near forested hills
  float tn = topNear(a);
  vec3 near = uNear * (.8 + .35 * vnoise(vec2(a * 300., x * 260.))) * (.9 + .2 * smoothstep(0., .04, tn - x));
  near = mix(near, uHaze, .08 + .3 * uMist * exp(-x * 60.));
  col = mix(col, near, clamp((tn - x) / px + .5, 0., 1.) * bottom);

  // mist lying on the water along the shore
  col = mix(col, uHaze, uMist * .75 * exp(-max(x, 0.) * 70.));
  return col;
}

void main(){
  vec2 uv = (gl_FragCoord.xy * 2. - uRes) / uRes.y;
  vec3 c = normalize(vec3(uv * uFov, -1.));
  float cp = cos(uPitch), sp = sin(uPitch);
  c = vec3(c.x, c.y * cp - c.z * sp, c.y * sp + c.z * cp);
  float a = uYaw + atan(c.x, -c.z), e = asin(clamp(c.y, -1., 1.));
  float px = 2. * uFov / uRes.y;
  // one call to above() for both the view and the lake's mirror (it is most of the shader's code)
  bool lake = e < ES;
  float de = ES - e;
  vec2 g = vec2(0.);
  if (lake) {
    // where the view ray meets the water: ripples bend what it mirrors
    float t = 1. / max(-e, .003);
    vec2 P = vec2(sin(a), -cos(a)) * t;
    vec2 q = P * vec2(1.1, 2.8) * .75 + vec2(uTime * .05, uTime * .11);
    float n0 = fbm(q), nx = fbm(q + vec2(.06, 0.)), ny = fbm(q + vec2(0., .06));
    g = vec2(nx - n0, ny - n0) / .06;
  }
  float amp = .014 * smoothstep(.0, .05, de) * (1. - smoothstep(.4, 1.1, de)) + .004;
  vec3 col = above(lake ? a + g.x * amp * .5 : a, lake ? 2. * ES - e + g.y * amp : e, lake ? px * (1. + 4. * de) : px);
  if (lake) {
    float fres = .02 + .98 * pow(1. - sin(min(-e, 1.5)), 5.);
    col = mix(uWater * (.92 + .024 * g.y), col * .94, .3 + .7 * fres);
    // sun glitter (off along the far shore except when the sun is low)
    float sunLow = 1. - smoothstep(.05, .5, uSun.y);
    vec3 N = normalize(vec3(-g.x * .35, 1., -g.y * .35));
    float s = max(dot(reflect(dirOf(a, e), N), uSun), 0.);
    col += uSunCol * (pow(s, 900.) * 3. + pow(s, 140.) * .2) * smoothstep(-.04, .05, uSun.y) * mix(smoothstep(.002, .03, de), 1., sunLow);
    col = mix(col, uHaze, uMist * .6 * exp(-de * 22.));
  }
  // vignette and grain, then the fade to the page
  col *= 1. - .14 * pow(length(uv * vec2(.55, .95)), 2.2);
  col += (hash12(gl_FragCoord.xy + fract(uTime * 7.) * 91.) - .5) * .025;
  o = vec4(mix(col, uPaper, uFade), 1.);
}`;

const VERT = `#version 300 es
void main(){ vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)); gl_Position = vec4(p * 2. - 1., 0., 1.); }`;

export type Key = {
  yaw: number; // where you look (rad, 0 = across the lake)
  pitch: number;
  sun: [number, number]; // azimuth relative to the view, elevation (rad)
  zen: string; hor: string; sunCol: string; haze: string;
  far: string; mid: string; near: string; water: string;
  mist: number; cloud: number; snow: number;
};

// one view per chapter; the scroll position blends between them
export const KEYS: Key[] = [
  // morning: soft light, mist on the water
  { yaw: 0, pitch: 0.03, sun: [-0.62, 0.3], zen: "#a9c6dd", hor: "#f4e8da", sunCol: "#f0d3b0", haze: "#e9e6e1", far: "#93a4b8", mid: "#71879a", near: "#3d5a50", water: "#8eaab6", mist: 0.85, cloud: 0.35, snow: 1 },
  // midday: clear and blue, sun high above
  { yaw: 0.5, pitch: 0.06, sun: [0.2, 1.0], zen: "#5f9fd6", hor: "#dcebf3", sunCol: "#fff3dc", haze: "#dde8ee", far: "#7d93ab", mid: "#5b7387", near: "#2f4d3d", water: "#5a8aa0", mist: 0.2, cloud: 0.55, snow: 1 },
  // golden hour
  { yaw: 1.0, pitch: 0, sun: [0.55, 0.3], zen: "#86a8cc", hor: "#f7d9ae", sunCol: "#ffc87e", haze: "#f0dcc0", far: "#9d8f99", mid: "#75707b", near: "#384a39", water: "#76909a", mist: 0.35, cloud: 0.45, snow: 1 },
  // sunset: the sun on the ridge, the lake on fire
  { yaw: 1.45, pitch: 0, sun: [-0.22, 0.035], zen: "#4c4b7c", hor: "#ff9b5c", sunCol: "#ffae63", haze: "#efa17d", far: "#6a4e6c", mid: "#47354f", near: "#261d30", water: "#6c4d69", mist: 0.3, cloud: 0.7, snow: 1 },
];
const VEC = ["zen", "hor", "sunCol", "haze", "far", "mid", "near", "water"] as const;
export const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const PAPER = rgb("#ffffff");

export function createLake(canvas: HTMLCanvasElement, opts: { reduced: boolean }): Lake | null {
  const gl = canvas.getContext("webgl2", { antialias: false, alpha: false, powerPreference: "high-performance" });
  if (!gl) return null;
  const sh = (type: number, src: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return s;
  };
  const vs = sh(gl.VERTEX_SHADER, VERT), fs = sh(gl.FRAGMENT_SHADER, FRAG);
  const prog = gl.createProgram()!;
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  const vao = gl.createVertexArray();

  const U: Record<string, WebGLUniformLocation | null> = {};
  const u = (n: string) => (U[n] ??= gl.getUniformLocation(prog, n));
  const keys = KEYS.map((k) => ({ ...k, rgb: Object.fromEntries(VEC.map((n) => [n, rgb(k[n])])) as Record<(typeof VEC)[number], number[]> }));

  const view = { p: 0, fade: 0 };
  const look = { x: 0, y: 0, tx: 0, ty: 0 }; // the pointer turns your head a little
  const t0 = performance.now();
  let W = 1, H = 1, raf = 0, running = false, linked = false;

  function draw(now: number) {
    if (!linked) return;
    look.x += (look.tx - look.x) * 0.04;
    look.y += (look.ty - look.y) * 0.04;
    const p = Math.max(0, view.p), i = Math.min(Math.floor(p), keys.length - 2), f = Math.min(p - i, 1.6); // past the last stop: keep turning
    const A = keys[i], B = keys[i + 1], fc = Math.min(f, 1);
    gl!.useProgram(prog);
    gl!.uniform1i(u("uOct"), 5);
    gl!.uniform2f(u("uRes"), canvas.width, canvas.height);
    gl!.uniform1f(u("uTime"), opts.reduced ? 0 : (now - t0) / 1000);
    gl!.uniform1f(u("uYaw"), lerp(A.yaw, B.yaw, f) + look.x * 0.05);
    gl!.uniform1f(u("uPitch"), lerp(A.pitch, B.pitch, fc) - look.y * 0.025);
    gl!.uniform1f(u("uFov"), Math.tan((25 * Math.PI) / 180) * Math.max(1, (0.75 * H) / W));
    const az = lerp(A.yaw + A.sun[0], B.yaw + B.sun[0], fc), el = lerp(A.sun[1], B.sun[1], fc);
    gl!.uniform3f(u("uSun"), Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el));
    for (const n of VEC) {
      const a = A.rgb[n], b = B.rgb[n];
      gl!.uniform3f(u("u" + n[0].toUpperCase() + n.slice(1)), lerp(a[0], b[0], fc), lerp(a[1], b[1], fc), lerp(a[2], b[2], fc));
    }
    gl!.uniform1f(u("uMist"), lerp(A.mist, B.mist, fc));
    gl!.uniform1f(u("uCloud"), lerp(A.cloud, B.cloud, fc));
    gl!.uniform1f(u("uSnow"), lerp(A.snow, B.snow, fc));
    gl!.uniform1f(u("uFade"), view.fade);
    gl!.uniform3f(u("uPaper"), PAPER[0], PAPER[1], PAPER[2]);
    gl!.bindVertexArray(vao);
    gl!.drawArrays(gl!.TRIANGLES, 0, 3);
  }
  const loop = () => {
    raf = requestAnimationFrame(loop);
    draw(performance.now());
  };
  const redraw = () => !running && draw(performance.now());

  function resize() {
    W = canvas.clientWidth || window.innerWidth;
    H = canvas.clientHeight || window.innerHeight;
    // ≤ 2 Mpx: the shader is all per-pixel noise
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5, Math.sqrt(2e6 / (W * H)));
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    gl!.viewport(0, 0, canvas.width, canvas.height);
    redraw();
  }
  const onMove = (e: PointerEvent) => {
    look.tx = e.clientX / W - 0.5;
    look.ty = e.clientY / H - 0.5;
  };
  if (!opts.reduced && window.matchMedia("(pointer: fine)").matches) window.addEventListener("pointermove", onMove, { passive: true });

  // link without blocking the page where the browser can (KHR_parallel_shader_compile)
  const par = gl.getExtension("KHR_parallel_shader_compile");
  const ready = new Promise<void>((res, rej) => {
    const check = () => {
      if (par && !gl.getProgramParameter(prog, par.COMPLETION_STATUS_KHR)) return void requestAnimationFrame(check);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return rej(new Error(gl.getShaderInfoLog(fs) || gl.getProgramInfoLog(prog) || "lake shader"));
      linked = true;
      res();
      redraw();
    };
    check();
  });
  resize();

  return {
    ready,
    setView(p) {
      view.p = p;
      redraw();
    },
    setFade(f) {
      view.fade = f;
      redraw();
    },
    resize,
    setRunning(on) {
      if (on === running) return;
      running = on && !opts.reduced;
      cancelAnimationFrame(raf);
      if (running) loop();
      else redraw();
    },
    destroy() {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      gl.deleteVertexArray(vao);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}
