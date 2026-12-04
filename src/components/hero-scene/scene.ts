import * as THREE from "three";
import { gsap } from "gsap";
import { MeshSurfaceSampler } from "three/examples/jsm/math/MeshSurfaceSampler.js";
import { createWake, type Wake } from "./wake";

/**
 * Home hero world: a sunset seen from above a sea of clouds (sky dome with sun, rays and cirrus;
 * two drifting cloud layers; a few bird flocks; sunlit motes) and a particle object that morphs
 * per chapter — Mella spark → systems cube → globe → the ring we fly through — orbited by
 * Saturn-like rings. The pointer's fluid wake (wake.ts) drags particles and distorts the frame.
 * Everything renders into a target, then one post pass applies the wake effect, vignette, grain
 * and the closing fade to the page colour.
 */

export type HeroScene = {
  setChapter(i: number): void;
  setExit(p: number): void;
  /** Gather the particles into the object (after the preloader hands off). */
  assemble(delay?: number): void;
  resize(): void;
  setRunning(on: boolean): void;
  /** Resolves once every shader is compiled; don't start drawing before. */
  ready: Promise<void>;
  destroy(): void;
};

type Opts = { reduced: boolean; onFrame?: () => void };

// ---------- GLSL helpers ----------
const NOISE = /* glsl */ `
float hash12(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f*f*(3.-2.*f);
  return mix(mix(hash12(i), hash12(i+vec2(1,0)), u.x), mix(hash12(i+vec2(0,1)), hash12(i+vec2(1,1)), u.x), u.y); }
float fbm(vec2 p){ float a = .5, s = 0.; for (int i = 0; i < 5; i++){ s += a * vnoise(p); p = p * 2.03 + 17.1; a *= .5; } return s; }
float billow(vec2 p){ float a = .5, s = 0.; for (int i = 0; i < 5; i++){ s += a * (1. - abs(vnoise(p) * 2. - 1.)); p = p * 2.07 + 13.7; a *= .5; } return s; }
float noise1(float x){ float i = floor(x), f = fract(x); return mix(hash12(vec2(i, 3.7)), hash12(vec2(i + 1., 3.7)), f*f*(3.-2.*f)); }
`;

// Shared sky colour so the cloud fog melts into the horizon exactly.
const SKY = /* glsl */ `
uniform vec3 uSun; uniform float uTime;
vec3 skyBase(vec3 d){
  float e = d.y;
  float s = max(dot(d, uSun), 0.);
  vec3 hor = vec3(1.0, .74, .52), mid = vec3(.99, .84, .72), zen = vec3(.83, .76, .82);
  vec3 col = mix(hor, mid, smoothstep(0., .2, e));
  col = mix(col, zen, smoothstep(.16, .65, e));
  col = mix(col, vec3(1., .63, .40), pow(s, 3.) * .6 * (1. - smoothstep(0., .45, e)));
  col += vec3(1., .74, .44) * pow(s, 22.) * .45 + vec3(1., .95, .86) * pow(s, 900.) * .8;
  return col;
}`;

const skyFrag = /* glsl */ `
${NOISE}
${SKY}
varying vec3 vDir;
void main(){
  vec3 d = normalize(vDir);
  vec3 col = skyBase(d);
  float s = max(dot(d, uSun), 0.);
  col = mix(col, max(col, vec3(1.15, 1.1, 1.02)), smoothstep(.99975, .99988, s));
  vec3 t = normalize(cross(uSun, vec3(0., 1., 0.))); vec3 b = cross(t, uSun);
  float ang = atan(dot(d, b), dot(d, t));
  float rays = noise1(ang * 9. + uTime * .05) * noise1(ang * 23. - uTime * .035);
  col += vec3(1., .8, .55) * rays * pow(s, 5.) * .24 * smoothstep(-.02, .05, d.y) * (1. - smoothstep(.99, .9992, s));
  vec2 cp = d.xz / (d.y + .12);
  float ci = fbm(cp * vec2(.8, 2.4) + vec2(uTime * .006, 0.));
  float cm = smoothstep(.55, .85, ci) * smoothstep(.02, .12, d.y) * (1. - smoothstep(.35, .7, d.y));
  col = mix(col, mix(vec3(1., .79, .72), vec3(1., .94, .84), pow(s, 4.)), cm * .55);
  gl_FragColor = vec4(col, 1.);
}`;

const cloudFrag = /* glsl */ `
${NOISE}
${SKY}
uniform vec3 uCam; uniform float uScale; uniform vec2 uWind; uniform float uLayer;
varying vec3 vW;
void main(){
  // billowy height field lit by the low sun: rounded tops, bright sun-side flanks, long shade
  vec2 q = vW.xz * uScale + uWind * uTime;
  vec2 w = vec2(fbm(q * .5 + 3.1), fbm(q * .5 + 7.7)) * .8;
  float e = .03;
  float h = billow(q + w);
  float hx = billow(q + w + vec2(e, 0.)), hz2 = billow(q + w + vec2(0., e));
  vec3 nrm = normalize(vec3(-(hx - h) / e * .11, 1., -(hz2 - h) / e * .11));
  vec3 L = normalize(uSun + vec3(0., .22, 0.));
  float diff = clamp(dot(nrm, L), 0., 1.);
  float d = h;
  float puff = smoothstep(.42, .7, h);
  vec3 gap = vec3(.6, .42, .52), shade = vec3(.8, .58, .63), lit = vec3(1., .82, .68), rim = vec3(1., .93, .8);
  vec3 col = mix(gap, shade, smoothstep(.3, .55, h));
  col = mix(col, lit, puff * smoothstep(.15, .75, diff));
  col = mix(col, rim, puff * pow(diff, 5.) * .8);
  vec3 v = normalize(vW - uCam);
  float sg = pow(max(dot(normalize(vec3(v.x, 0., v.z)), normalize(vec3(uSun.x, 0., uSun.z))), 0.), 6.);
  col += vec3(1., .6, .34) * sg * .3 * (.4 + puff);
  float dist = length(vW.xz - uCam.xz);
  vec3 hz = skyBase(normalize(vec3(v.x, .015, v.z)));
  col = mix(col, hz, smoothstep(40., 520., dist));
  float a = uLayer < .5 ? 1. : smoothstep(.6, .78, d) * (1. - smoothstep(90., 360., dist)) * .95;
  gl_FragColor = vec4(col, a);
}`;

const puffVert = /* glsl */ `
attribute vec4 aP; // x, y, z, size
attribute float aSeed;
uniform float uTime; uniform vec3 uCam;
varying vec2 vUv; varying vec3 vW; varying float vSeed;
void main(){
  vec3 c = aP.xyz;
  c.x = mod(c.x + uTime * (1.2 + aSeed * .8) + 450., 900.) - 450.;
  vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
  vec3 w = c + right * position.x * aP.w + vec3(0., 1., 0.) * position.y * aP.w * .55;
  vUv = uv; vW = w; vSeed = aSeed;
  gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.);
}`;
const puffFrag = /* glsl */ `
${SKY}
uniform sampler2D uTex; uniform vec3 uCam;
varying vec2 vUv; varying vec3 vW; varying float vSeed;
void main(){
  vec2 uv = vec2(vSeed > .5 ? 1. - vUv.x : vUv.x, vUv.y);
  vec4 t = texture2D(uTex, uv);
  if (t.a < .01) discard;
  vec3 v = normalize(vW - uCam);
  float side = dot(normalize(vec3(v.x, 0., v.z)), normalize(vec3(uSun.x, 0., uSun.z)));
  vec3 shade = vec3(.78, .56, .62), lit = vec3(1., .84, .7), rim = vec3(1., .94, .82);
  vec3 col = mix(shade, lit, smoothstep(.1, .85, t.r));
  col = mix(col, rim, pow(t.r, 3.) * (.35 + .65 * smoothstep(.2, 1., side)));
  float dist = length(vW.xz - uCam.xz);
  col = mix(col, skyBase(normalize(vec3(v.x, .015, v.z))), smoothstep(60., 560., dist));
  gl_FragColor = vec4(col, t.a * (1. - smoothstep(420., 620., dist)));
}`;

const worldVert = /* glsl */ `varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const skyVert = /* glsl */ `varying vec3 vDir; void main(){ vDir = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.); gl_Position = p.xyww; }`;

const birdVert = /* glsl */ `
attribute vec4 aBird; // x offset, y, z, phase
uniform float uTime; uniform float uSpeed;
varying float vFog;
void main(){
  vec3 p = position;
  float flap = sin(uTime * (5.5 + fract(aBird.w * 7.) * 2.) + aBird.w * 6.283);
  p.y += abs(p.x) * flap * .55;
  p.x *= 1. - abs(flap) * .12;
  vec3 o = aBird.xyz;
  o.x = mod(o.x + uTime * uSpeed + 260., 520.) - 260.;
  o.y += sin(uTime * .3 + aBird.w * 9.) * 1.2;
  vec4 w = modelMatrix * vec4(p + o, 1.);
  vFog = smoothstep(120., 320., length(o));
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
const birdFrag = /* glsl */ `varying float vFog; void main(){ gl_FragColor = vec4(mix(vec3(.25, .13, .09), vec3(.86, .62, .52), vFog), 1.); }`;

const moteVert = /* glsl */ `
attribute vec4 aM; uniform float uTime; uniform float uPx; varying float vA;
void main(){
  vec3 p = position + vec3(sin(uTime * .2 + aM.w * 6.) * 1.5, sin(uTime * .35 + aM.w * 11.) * .8, 0.);
  vec4 mv = modelViewMatrix * vec4(p, 1.);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = aM.x * uPx / -mv.z;
  vA = (.35 + .65 * (.5 + .5 * sin(uTime * (1. + aM.y) + aM.w * 20.))) * aM.z;
}`;
const moteFrag = /* glsl */ `varying float vA; void main(){ float r = length(gl_PointCoord - .5); gl_FragColor = vec4(vec3(1., .86, .66) * vA * smoothstep(.5, 0., r), 0.); }`;

// Shared by the solid object and its particles: the same noise decides where a surface breaks
// and when each particle sampled from that spot is released, so they hand over exactly.
const SNOISE = /* glsl */ `
vec4 permute(vec4 x){ return mod(((x * 34.) + 1.) * x, 289.); }
vec4 taylorInvSqrt(vec4 r){ return 1.79284291400159 - .85373472095314 * r; }
float snoise(vec3 v){
  const vec2 C = vec2(1. / 6., 1. / 3.); const vec4 D = vec4(0., .5, 1., 2.);
  vec3 i = floor(v + dot(v, C.yyy)); vec3 x0 = v - i + dot(i, C.xxx);
  vec3 g = step(x0.yzx, x0.xyz); vec3 l = 1. - g; vec3 i1 = min(g.xyz, l.zxy); vec3 i2 = max(g.xyz, l.zxy);
  vec3 x1 = x0 - i1 + C.xxx; vec3 x2 = x0 - i2 + 2. * C.xxx; vec3 x3 = x0 - 1. + 3. * C.xxx;
  i = mod(i, 289.);
  vec4 p = permute(permute(permute(i.z + vec4(0., i1.z, i2.z, 1.)) + i.y + vec4(0., i1.y, i2.y, 1.)) + i.x + vec4(0., i1.x, i2.x, 1.));
  float n_ = 1. / 7.; vec3 ns = n_ * D.wyz - D.xzx;
  vec4 j = p - 49. * floor(p * ns.z * ns.z); vec4 x_ = floor(j * ns.z); vec4 y_ = floor(j - 7. * x_);
  vec4 x = x_ * ns.x + ns.yyyy; vec4 y = y_ * ns.x + ns.yyyy; vec4 h = 1. - abs(x) - abs(y);
  vec4 b0 = vec4(x.xy, y.xy); vec4 b1 = vec4(x.zw, y.zw);
  vec4 s0 = floor(b0) * 2. + 1.; vec4 s1 = floor(b1) * 2. + 1.; vec4 sh = -step(h, vec4(0.));
  vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy; vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
  vec3 p0 = vec3(a0.xy, h.x); vec3 p1 = vec3(a0.zw, h.y); vec3 p2 = vec3(a1.xy, h.z); vec3 p3 = vec3(a1.zw, h.w);
  vec4 norm = taylorInvSqrt(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
  p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
  vec4 m = max(.6 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.); m = m * m;
  return 42. * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
}
uniform float uBreak; // 0 solid → 1 broken into particles (>1 during the exit)
float breakEdge(){ return uBreak * 1.35 - .25; }
float breakN(vec3 p){ return snoise(p * 1.7 + 4.7) * .5 + .5; }`;

const solidVert = /* glsl */ `
varying vec3 vN; varying vec3 vV; varying vec3 vP;
void main(){ vP = position; vec4 mv = modelViewMatrix * vec4(position, 1.); vV = -mv.xyz; vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * mv; }`;

// discards the broken part of a surface, returns a hot glow along the breaking edge
const DISSOLVE = /* glsl */ `
float dissolve(){
  if (uBreak < .001) return 0.;
  float d = breakN(vP) - breakEdge();
  if (d < 0.) discard;
  return smoothstep(.07, 0., d);
}`;
const LIGHT = /* glsl */ `const vec3 L = vec3(-.5014, .6217, .6017); const vec3 HOT = vec3(1., .84, .58);`;

// Frosted glass shell (the preloader orb): milky body white at the top-left → accent at the
// bottom-right, a bright fresnel rim, a sharp highlight, warm sun rim. uSide -1 = inner wall.
const glassFrag = /* glsl */ `
${SNOISE}
${LIGHT}
uniform float uSide; uniform vec3 uSunV;
varying vec3 vN; varying vec3 vV; varying vec3 vP;
${DISSOLVE}
void main(){
  float glow = dissolve();
  vec3 n = normalize(vN) * uSide, v = normalize(vV);
  float nv = clamp(dot(n, v), 0., 1.);
  float fres = pow(1. - nv, 2.2);
  float g = clamp(dot(n, normalize(vec3(-.55, .65, .3))) * .5 + .5, 0., 1.);
  vec3 col = mix(vec3(.93, .56, .4), vec3(1., .97, .93), smoothstep(.15, .85, g));
  float rv = max(dot(reflect(-L, n), v), 0.);
  float spec = pow(rv, 70.), sheen = pow(rv, 6.);
  col += vec3(1., .74, .5) * pow(1. - nv, 3.) * clamp(dot(n, uSunV) * .6 + .4, 0., 1.) * .35;
  float edge = smoothstep(.8, .97, 1. - nv);
  col = mix(col, vec3(1.), clamp(fres * .55 + spec + sheen * .15 + edge, 0., 1.));
  float a = (.24 + .18 * (1. - g) + fres * .62 + spec * .9 + sheen * .1 + edge * .3) * (uSide > 0. ? 1. : .4);
  gl_FragColor = vec4(mix(col, HOT, glow), clamp(max(a, glow), 0., 1.));
}`;

// The glass spark (logo star), extruded: white → #e07a4a → #b5461c diagonal, lit, glossy edges.
const sparkFrag = /* glsl */ `
${SNOISE}
${LIGHT}
varying vec3 vN; varying vec3 vV; varying vec3 vP;
${DISSOLVE}
void main(){
  float glow = dissolve();
  vec3 n = normalize(vN), v = normalize(vV);
  float t = clamp((vP.x - vP.y) / .62 * .5 + .5, 0., 1.);
  vec3 base = t < .5 ? mix(vec3(1., .96, .92), vec3(.88, .48, .29), t * 2.) : mix(vec3(.88, .48, .29), vec3(.71, .27, .11), t * 2. - 1.);
  float diff = clamp(dot(n, L), 0., 1.);
  float fres = pow(1. - clamp(dot(n, v), 0., 1.), 3.);
  float spec = pow(max(dot(reflect(-L, n), v), 0.), 40.);
  vec3 col = base * (.68 + .45 * diff) + spec * .55 + fres * .25;
  gl_FragColor = vec4(mix(col, HOT, glow), 1.);
}`;

// Orbit line (the orb's arch ring) + two Saturn bands with a Cassini gap and fine striations.
const ringFrag = /* glsl */ `
${SNOISE}
${LIGHT}
varying vec3 vN; varying vec3 vV; varying vec3 vP;
${DISSOLVE}
void main(){
  float r = length(vP.xz);
  float line = smoothstep(.012, 0., abs(r - 1.22)) * .75;
  float bands = smoothstep(1.36, 1.4, r) * (1. - smoothstep(1.6, 1.63, r)) * .85 + smoothstep(1.67, 1.7, r) * (1. - smoothstep(1.8, 1.84, r)) * .6;
  float a = max(line, bands * (.8 + .2 * sin(r * 140.) * sin(r * 37.)));
  if (a < .02) discard;
  float glow = dissolve();
  vec3 col = mix(vec3(.98, .74, .58), vec3(1., .94, .88), smoothstep(1.3, 1.8, r));
  gl_FragColor = vec4(mix(col, HOT, glow), max(a, glow));
}`;

const glowVert = /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
const glowFrag = /* glsl */ `
uniform float uBreak, uTime, uAmt; uniform vec3 uCol; varying vec2 vUv;
void main(){
  float r = length((vUv - .5) * 2.);
  float a = 1. - smoothstep(0., .9, r);
  gl_FragColor = vec4(uCol, a * a * uAmt * (1. + .15 * sin(uTime * .9)) * (1. - clamp(uBreak, 0., 1.) * .85));
}`;

// Particles sampled on the object's surfaces: hidden while their spot is solid, born as the
// dissolve front passes, then drift outward (aDir) on noise; the cursor's wake drags them.
const particleVert = /* glsl */ `
${SNOISE}
attribute vec3 aDir; attribute vec4 aRand; attribute vec3 aCol; // aRand: release lag, reach, size, -
uniform float uTime, uSpread, uDrag, uProj, uTanHalf, uViewH, uSize, uScale;
uniform sampler2D tFluid;
varying vec3 vColor; varying float vFlow; varying float vGlow;
void main(){
  float e = breakEdge() - breakN(position);
  float born = smoothstep(0., .04, e);
  float free = clamp(e / (.4 + aRand.x * .3), 0., 1.);
  free = free * free * (3. - 2. * free);
  vec3 q = position * 1.2 + vec3(0., uTime * .2, aRand.x * 7.);
  vec3 drift = vec3(snoise(q), snoise(q + 31.4), snoise(q + 67.1));
  vec3 p = position + (aDir * (.15 + aRand.y * .65) + drift * .28) * free * uSpread;

  vec4 mv = modelViewMatrix * vec4(p, 1.);
  vec4 clip = projectionMatrix * mv;
  vec3 fl = texture2D(tFluid, clip.xy / clip.w * .5 + .5).rgb;
  mv.xy += fl.xy * uDrag * born * 2. * (-mv.z) * uTanHalf / uViewH;
  vFlow = clamp(length(fl.xy) / 110., 0., 1.);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = aRand.z * uSize * uScale * uProj / -mv.z * (1. + vFlow * .5) * born;
  vColor = aCol;
  vGlow = (1. - free) * born * .5;
}`;


const particleFrag = /* glsl */ `
uniform vec3 uLight;
varying vec3 vColor; varying float vFlow; varying float vGlow;
void main(){
  vec2 c = gl_PointCoord * 2. - 1.;
  float r2 = dot(c, c);
  if (r2 > 1.) discard;
  vec3 n = vec3(c.x, -c.y, sqrt(1. - r2));
  float diff = clamp(dot(n, uLight), 0., 1.);
  vec3 col = vColor * (.78 + .42 * diff);
  col += pow(max(dot(reflect(-uLight, n), vec3(0., 0., 1.)), 0.), 16.) * .45;
  col = mix(col, vec3(1., .95, .87), clamp(vFlow * .4 + vGlow, 0., 1.));
  gl_FragColor = vec4(col, 1.);
}`;

// Post: emotion-agency's FluidEffect (distort, chromatic aberration, dye, ASCII) + vignette, grain, fade.
const postFrag = /* glsl */ `
precision highp float;
uniform sampler2D inputBuffer; uniform sampler2D tFluid;
uniform vec3 uColor; uniform float uDistort, uIntensity, uBlend, uChromaticAberration, uAsciiIntensity, uFluidActive;
uniform vec2 uResolution; uniform float uFade, uTime; uniform vec3 uPaper;
varying vec2 vUv;
float asciiChar(float brightness, vec2 cellUv){
  float level = floor(brightness * 6.);
  if (level < 1.) return 0.;
  if (level < 2.) return smoothstep(.15, .05, length(cellUv - vec2(.5, .25)));
  if (level < 3.) return max(smoothstep(.15, .05, length(cellUv - vec2(.5, .3))), smoothstep(.15, .05, length(cellUv - vec2(.5, .7))));
  if (level < 4.) {
    float h = smoothstep(.18, .08, abs(cellUv.y - .5)) * smoothstep(.45, .15, abs(cellUv.x - .5));
    float v = smoothstep(.18, .08, abs(cellUv.x - .5)) * smoothstep(.45, .15, abs(cellUv.y - .5));
    return max(h, v);
  }
  if (level < 5.) {
    float h1 = smoothstep(.12, .04, abs(cellUv.y - .35)), h2 = smoothstep(.12, .04, abs(cellUv.y - .65));
    float v1 = smoothstep(.12, .04, abs(cellUv.x - .35)), v2 = smoothstep(.12, .04, abs(cellUv.x - .65));
    return max(max(h1, h2), max(v1, v2));
  }
  return smoothstep(.48, .38, length(cellUv - .5)) * smoothstep(.18, .28, length(cellUv - vec2(.55)));
}
vec4 sampleChromatic(vec2 uv, vec2 dir, float amount){
  float r = texture2D(inputBuffer, uv + dir * amount).r;
  vec4 center = texture2D(inputBuffer, uv);
  float b = texture2D(inputBuffer, uv - dir * amount).b;
  return vec4(r, center.g, b, center.a);
}
float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main(){
  vec2 uv = vUv;
  vec4 finalColor;
  if (uFluidActive < .5) finalColor = texture2D(inputBuffer, uv);
  else {
    vec3 fluidColor = texture2D(tFluid, uv).rgb;
    float fluidLen = length(fluidColor);
    vec2 distortedUv = uv - fluidColor.rg * uDistort * .001;
    vec2 caDir = normalize(fluidColor.rg + vec2(.001));
    float caAmount = fluidLen * uChromaticAberration * .0008;
    vec4 texColor = caAmount > .0001 ? sampleChromatic(distortedUv, caDir, caAmount) : texture2D(inputBuffer, distortedUv);
    float intensity = fluidLen * uIntensity * .0001;
    vec3 dyeColor = uColor * fluidLen;
    float presence = min(fluidLen, 1.);
    finalColor = mix(texColor, vec4(dyeColor, 1.), uBlend * .01 * presence);
    finalColor.rgb += dyeColor * intensity;
    if (uAsciiIntensity > 0. && fluidLen > .01) {
      float cellSize = 8.;
      vec2 pixelCoord = distortedUv * uResolution;
      vec2 cellIndex = floor(pixelCoord / cellSize);
      vec2 cellUv = fract(pixelCoord / cellSize);
      vec4 cellColor = texture2D(inputBuffer, (cellIndex + .5) * cellSize / uResolution);
      float charValue = asciiChar(dot(cellColor.rgb, vec3(.299, .587, .114)), cellUv);
      vec3 asciiColor = mix(finalColor.rgb, vec3(1.), charValue * .3);
      finalColor = mix(finalColor, vec4(asciiColor, finalColor.a), clamp(fluidLen * uAsciiIntensity * .04, 0., .5));
    }
  }
  vec3 col = finalColor.rgb;
  col *= mix(1., smoothstep(1.25, .35, length((uv - .5) * vec2(1.25, 1.))), .22);
  col += (hash(uv * uResolution + fract(uTime) * 91.) - .5) * .022;
  gl_FragColor = vec4(mix(col, uPaper, uFade * smoothstep(.42, 0., uv.y)), 1.);
}`;

// ---------- particle shapes ----------
function mulberry32(a: number) {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const hex = (h: string) => new THREE.Color(h);

// Where the object sits on screen per chapter (fractions of the viewport), desktop and portrait.
const ANCHORS = {
  wide: [
    [0.68, 0.4],
    [0.7, 0.43],
    [0.3, 0.43],
  ],
  tall: [
    [0.5, 0.3],
    [0.5, 0.3],
    [0.5, 0.3],
  ],
};
const YAW = [0.05, -0.3, 0.3]; // looking around the sunset, chapter by chapter
const TILT = [
  [0.34, 0.36],
  [0.46, -0.42],
  [0.28, -0.22],
]; // ring tilt (x, z) per chapter
const SUN = new THREE.Vector3(Math.sin(0.12), 0.04, -Math.cos(0.12)).normalize();

export function createHeroScene(canvas: HTMLCanvasElement, opts: Opts): HeroScene {
  const reduced = opts.reduced;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: "high-performance" });
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace; // shaders author display colours directly
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  renderer.setPixelRatio(dpr);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 3000);
  camera.rotation.order = "YXZ";
  scene.add(camera);

  const common = { uSun: { value: SUN }, uTime: { value: 0 } };

  // Sky dome
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(1500, 32, 16),
    new THREE.ShaderMaterial({ vertexShader: skyVert, fragmentShader: skyFrag, uniforms: common, side: THREE.BackSide, depthWrite: false }),
  );
  sky.renderOrder = -2;
  scene.add(sky);

  // Cloud sea + a nearer broken layer (drifts faster: parallax)
  const cloudMat = (layer: number, scale: number, wind: [number, number]) =>
    new THREE.ShaderMaterial({
      vertexShader: worldVert,
      fragmentShader: cloudFrag,
      uniforms: { ...common, uCam: { value: camera.position }, uScale: { value: scale }, uWind: { value: new THREE.Vector2(...wind) }, uLayer: { value: layer } },
      transparent: layer > 0,
      depthWrite: layer === 0,
    });
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(2400, 2400), cloudMat(0, 0.085, [0.03, 0.008]));
  sea.rotation.x = -Math.PI / 2;
  sea.position.y = -7;
  const puffs = new THREE.Mesh(new THREE.PlaneGeometry(1200, 1200), cloudMat(1, 0.11, [0.06, 0.012]));
  puffs.rotation.x = -Math.PI / 2;
  puffs.position.y = -4.2;
  scene.add(sea, puffs);

  // Cumulus puffs standing on the cloud floor (billboards): one procedural texture, r = light, a = shape
  const puffTex = (() => {
    const cv = document.createElement("canvas");
    cv.width = 256;
    cv.height = 128;
    const g = cv.getContext("2d")!;
    const r = mulberry32(3);
    g.globalCompositeOperation = "lighter";
    for (let i = 0; i < 26; i++) {
      const x = 40 + r() * 176, rad = 14 + r() * 34 * (1 - Math.abs(x - 128) / 150);
      const y = 112 - rad * (0.55 + r() * 0.5);
      const lift = Math.min(1, (112 - y) / 90);
      const grd = g.createRadialGradient(x + rad * 0.25, y - rad * 0.35, rad * 0.1, x, y, rad);
      grd.addColorStop(0, `rgba(${Math.round(150 + 105 * lift)},0,0,0.55)`);
      grd.addColorStop(0.7, `rgba(${Math.round(60 + 80 * lift)},0,0,0.4)`);
      grd.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = grd;
      g.beginPath();
      g.arc(x, y, rad, 0, Math.PI * 2);
      g.fill();
    }
    const img = g.getImageData(0, 0, 256, 128);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = img.data[i];
      img.data[i + 3] = Math.min(255, v * 1.6);
      img.data[i] = Math.min(255, v * 1.15);
    }
    g.putImageData(img, 0, 0);
    const t = new THREE.CanvasTexture(cv);
    t.minFilter = THREE.LinearFilter;
    return t;
  })();
  {
    const pr = mulberry32(21), list: number[][] = [];
    for (let i = 0; i < 64; i++) {
      const z = -70 - Math.pow(pr(), 1.6) * 520, x = (pr() - 0.5) * 900;
      list.push([x, -6.6 + pr() * 0.8, z, 14 + pr() * 22 + (-z) * 0.05, pr()]);
    }
    list.sort((a, b) => a[2] - b[2]); // far first: drawn back to front
    const geo = new THREE.InstancedBufferGeometry();
    const quad = new THREE.PlaneGeometry(1, 1);
    quad.translate(0, 0.5, 0);
    geo.index = quad.index;
    geo.setAttribute("position", quad.getAttribute("position"));
    geo.setAttribute("uv", quad.getAttribute("uv"));
    geo.setAttribute("aP", new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap((l) => l.slice(0, 4))), 4));
    geo.setAttribute("aSeed", new THREE.InstancedBufferAttribute(new Float32Array(list.map((l) => l[4])), 1));
    geo.instanceCount = list.length;
    const mesh = new THREE.Mesh(
      geo,
      new THREE.ShaderMaterial({
        vertexShader: puffVert,
        fragmentShader: puffFrag,
        uniforms: { ...common, uTex: { value: puffTex }, uCam: { value: camera.position } },
        transparent: true,
        depthWrite: false,
      }),
    );
    mesh.frustumCulled = false;
    mesh.renderOrder = 1;
    scene.add(mesh);
  }

  // Birds: small flocks in loose V formations, flying across the sun side
  const birdGeo = new THREE.BufferGeometry();
  birdGeo.setAttribute(
    "position",
    new THREE.Float32BufferAttribute([0, 0, -0.3, -1.1, 0.12, 0.15, 0, 0, 0.25, 0, 0, -0.3, 0, 0, 0.25, 1.1, 0.12, 0.15], 3),
  );
  const flocks: number[] = [];
  const brnd = mulberry32(5);
  [
    [-60, 16, -170, 6],
    [80, 26, -230, 5],
    [-180, 9, -140, 4],
  ].forEach(([x, y, z, n]) => {
    for (let k = 0; k < n; k++) {
      const side = k % 2 ? 1 : -1, rank = Math.ceil(k / 2);
      flocks.push(x - rank * 3.2 + brnd() * 0.8, y + side * rank * 0.6 + brnd() * 0.5, z + side * rank * 2.6, brnd());
    }
  });
  const birdInst = new THREE.InstancedBufferGeometry();
  birdInst.index = null;
  birdInst.setAttribute("position", birdGeo.getAttribute("position"));
  birdInst.setAttribute("aBird", new THREE.InstancedBufferAttribute(new Float32Array(flocks), 4));
  birdInst.instanceCount = flocks.length / 4;
  const birds = new THREE.Mesh(
    birdInst,
    new THREE.ShaderMaterial({ vertexShader: birdVert, fragmentShader: birdFrag, uniforms: { ...common, uSpeed: { value: 4.2 } }, side: THREE.DoubleSide }),
  );
  birds.frustumCulled = false;
  birds.scale.setScalar(2.1);
  scene.add(birds);

  // Sunlit motes near the camera
  const nM = 160, mPos = new Float32Array(nM * 3), mAttr = new Float32Array(nM * 4), mr = mulberry32(9);
  for (let i = 0; i < nM; i++) {
    mPos.set([(mr() - 0.5) * 40, (mr() - 0.4) * 14, -6 - mr() * 40], i * 3);
    mAttr.set([0.05 + mr() * 0.08, mr() * 2, 0.4 + mr() * 0.6, mr()], i * 4);
  }
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute("position", new THREE.BufferAttribute(mPos, 3));
  moteGeo.setAttribute("aM", new THREE.BufferAttribute(mAttr, 4));
  const moteMat = new THREE.ShaderMaterial({
    vertexShader: moteVert,
    fragmentShader: moteFrag,
    uniforms: { ...common, uPx: { value: 1 } },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const motes = new THREE.Points(moteGeo, moteMat);
  camera.add(motes);

  // The object: the preloader's glass orb in 3D — frosted shell around the Mella spark, an orbit
  // line with Saturn-like bands, three glass bubbles. Solid at rest (floats, sways, the spark
  // turns); hovered, it comes apart into the particles its surfaces are sampled into.
  const small = Math.min(window.innerWidth, window.innerHeight) < 700;
  const brk = { hover: 0, asm: reduced ? 0 : 1 }; // break sources: hover, preloader hand-off
  const ou = { uTime: common.uTime, uBreak: { value: 0 }, uSunV: { value: new THREE.Vector3(0, 0, -1) } };
  const obj = new THREE.Group();
  const body = new THREE.Group(); // shell + spark float as one, like the CSS orb's "carry"
  obj.add(body);
  camera.add(obj);
  const solid = (fragmentShader: string, extra: Partial<THREE.ShaderMaterialParameters> = {}, uniforms: Record<string, THREE.IUniform> = {}) =>
    new THREE.ShaderMaterial({ vertexShader: solidVert, fragmentShader, uniforms: { ...ou, ...uniforms }, ...extra });
  const glass = (side: 1 | -1) =>
    solid(glassFrag, { transparent: true, depthWrite: false, side: side > 0 ? THREE.FrontSide : THREE.BackSide }, { uSide: { value: side } });

  const disc = (col: [number, number, number], amt: number, w: number, h: number, y: number) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.ShaderMaterial({
        vertexShader: glowVert,
        fragmentShader: glowFrag,
        uniforms: { ...ou, uCol: { value: new THREE.Vector3(...col) }, uAmt: { value: amt } },
        transparent: true,
        depthWrite: false,
      }),
    );
    m.position.set(0, y, -1.25);
    m.renderOrder = 2;
    obj.add(m);
  };
  disc([0.17, 0.11, 0.07], 0.3, 3.1, 2.4, -0.55); // drop shadow (CSS: 0 40px 90px rgb(44 28 18 / .45))
  disc([0.88, 0.45, 0.26], 0.5, 3.2, 3.2, 0.1); // warm ambient glow

  // spark: the logo path (M20 4 Q22.8 17.2 36 20 …), tips at ±0.62
  const sp = new THREE.Shape(), T = 0.62, Q = 0.11;
  sp.moveTo(0, T);
  sp.quadraticCurveTo(Q, Q, T, 0);
  sp.quadraticCurveTo(Q, -Q, 0, -T);
  sp.quadraticCurveTo(-Q, -Q, -T, 0);
  sp.quadraticCurveTo(-Q, Q, 0, T);
  const sparkGeo = new THREE.ExtrudeGeometry(sp, { depth: 0.1, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.03, bevelSegments: 4, curveSegments: 32 });
  sparkGeo.center();
  const spark = new THREE.Mesh(sparkGeo, solid(sparkFrag));
  const shellGeo = new THREE.SphereGeometry(1, 96, 64);
  const shellIn = new THREE.Mesh(shellGeo, glass(-1));
  const shellOut = new THREE.Mesh(shellGeo, glass(1));
  shellIn.renderOrder = 4;
  shellOut.renderOrder = 5;
  body.add(spark, shellIn, shellOut);

  const ringGeo = new THREE.RingGeometry(1.18, 1.86, 160, 1);
  ringGeo.rotateX(-Math.PI / 2);
  const ring = new THREE.Mesh(ringGeo, solid(ringFrag, { transparent: true, side: THREE.DoubleSide }));
  ring.rotation.order = "ZXY"; // tilt (x, z) applied after the spin about its own axis (y)
  ring.renderOrder = 3;
  obj.add(ring);

  // the CSS orb's three bubbles: [x, y, radius, phase] in orb radii
  const BUBBLES = [
    [-1.1, 0.63, 0.19, 0],
    [1.1, -0.87, 0.25, 1.7],
    [0.71, 1.18, 0.11, 3.1],
  ];
  const bubbleMat = glass(1);
  const bubbles = BUBBLES.map(([x, y, r]) => {
    const m = new THREE.Mesh(shellGeo, bubbleMat);
    m.scale.setScalar(r);
    m.position.set(x, y, 0.2);
    m.renderOrder = 6;
    obj.add(m);
    return m;
  });

  const pu = {
    ...ou,
    uSpread: { value: 1 },
    uDrag: { value: reduced ? 0 : 1.5 },
    uProj: { value: 1 },
    uTanHalf: { value: Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) },
    uViewH: { value: 1 },
    uSize: { value: 0.026 },
    uScale: { value: 1 },
    tFluid: { value: null as THREE.Texture | null },
    uLight: { value: new THREE.Vector3() },
  };
  const pMat = new THREE.ShaderMaterial({ vertexShader: particleVert, fragmentShader: particleFrag, uniforms: pu });
  const prnd = mulberry32(11);
  const ringA = (r: number) => (Math.abs(r - 1.22) < 0.012 ? 0.75 : r > 1.38 && r < 1.615 ? 0.62 : r > 1.685 && r < 1.82 ? 0.4 : 0);
  const dust = (mesh: THREE.Mesh, n: number, size: number, palette: string[], keep?: (p: THREE.Vector3) => boolean) => {
    const sampler = new MeshSurfaceSampler(mesh);
    (sampler as unknown as { randomFunction: () => number }).randomFunction = prnd; // seeded: the same dust every load
    sampler.build();
    const pos = new Float32Array(n * 3), dir = new Float32Array(n * 3), rnd = new Float32Array(n * 4), col = new Float32Array(n * 3);
    const p = new THREE.Vector3(), nr = new THREE.Vector3(), d = new THREE.Vector3();
    const pal = palette.map((h) => new THREE.Color().setHex(parseInt(h.slice(1), 16), THREE.LinearSRGBColorSpace));
    for (let i = 0; i < n; ) {
      sampler.sample(p, nr);
      if (keep && !keep(p)) continue;
      d.copy(p).normalize().multiplyScalar(0.7).addScaledVector(nr, 0.5);
      d.set(d.x + (prnd() - 0.5) * 0.5, d.y + (prnd() - 0.5) * 0.5, d.z + (prnd() - 0.5) * 0.5).normalize();
      pos.set([p.x, p.y, p.z], i * 3);
      dir.set([d.x, d.y, d.z], i * 3);
      rnd.set([prnd(), prnd(), size * (0.6 + prnd() * 0.8), prnd()], i * 4);
      const c = pal[Math.floor(prnd() * pal.length)];
      col.set([c.r, c.g, c.b], i * 3);
      i++;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("aDir", new THREE.BufferAttribute(dir, 3));
    geo.setAttribute("aRand", new THREE.BufferAttribute(rnd, 4));
    geo.setAttribute("aCol", new THREE.BufferAttribute(col, 3));
    const pts = new THREE.Points(geo, pMat);
    pts.frustumCulled = false;
    pts.renderOrder = 1;
    mesh.add(pts);
    return pts;
  };
  const k = small ? 0.6 : 1;
  const dusts = [
    dust(shellOut, 7000 * k, 1, ["#fff1de", "#ffd2ad", "#f6a774", "#e0703f"]),
    dust(spark, 3000 * k, 1, ["#b5461c", "#c2532a", "#e0703f", "#f39a62"]),
    dust(ring, 4500 * k, 0.8, ["#fff1de", "#ffc390", "#f2b48c"], (q) => prnd() < ringA(Math.hypot(q.x, q.z)) / 0.75),
    ...bubbles.map((b) => dust(b, 260, 0.7, ["#fff1de", "#ffd9b8"])),
  ];

  // Wake + post
  const wake: Wake | null = reduced ? null : createWake(renderer, small ? 192 : 256);
  const blank = new THREE.DataTexture(new Uint8Array(4), 1, 1);
  blank.needsUpdate = true;
  pu.tFluid.value = wake?.texture ?? blank;
  const rt = new THREE.WebGLRenderTarget(1, 1, { samples: 4, type: THREE.HalfFloatType });
  const post = new THREE.ShaderMaterial({
    vertexShader: /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`,
    fragmentShader: postFrag,
    uniforms: {
      inputBuffer: { value: rt.texture },
      tFluid: { value: pu.tFluid.value },
      uColor: { value: hex("#b5461c") },
      uDistort: { value: 0.35 },
      uIntensity: { value: 0.5 },
      uBlend: { value: 5 },
      uChromaticAberration: { value: 0.04 },
      uAsciiIntensity: { value: 0.1 },
      uFluidActive: { value: 0 },
      uResolution: { value: new THREE.Vector2() },
      uFade: { value: 0 },
      uTime: common.uTime,
      uPaper: { value: new THREE.Vector3(1, 1, 1) },
    },
    depthTest: false,
    depthWrite: false,
  });
  const postScene = new THREE.Scene();
  const postQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), post);
  postQuad.frustumCulled = false;
  postScene.add(postQuad);
  const postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  // ---- state ----
  const st = { chapter: 0, yaw: YAW[0], ax: ANCHORS.wide[0][0], ay: ANCHORS.wide[0][1], rx: TILT[0][0], rz: TILT[0][1], exit: 0 };
  const depth = 9;
  let W = 1, H = 1, tall = false, radius = 1;
  const anchorPos = (ax: number, ay: number, d: number, out: THREE.Vector3) => {
    const th = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    return out.set((ax * 2 - 1) * d * th * camera.aspect, -(ay * 2 - 1) * d * th, -d);
  };

  function resize() {
    W = canvas.clientWidth || window.innerWidth;
    H = canvas.clientHeight || window.innerHeight;
    tall = W / H < 0.85;
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    camera.updateProjectionMatrix();
    rt.setSize(Math.round(W * dpr), Math.round(H * dpr));
    (post.uniforms.uResolution.value as THREE.Vector2).set(W * dpr, H * dpr);
    const th = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    // object radius: ~23% of the viewport height (narrower on portrait so it fits the width)
    const visH = 2 * depth * th;
    radius = Math.min(visH * (tall ? 0.105 : 0.14), visH * camera.aspect * 0.2);
    pu.uProj.value = (H * dpr) / (2 * th);
    pu.uViewH.value = H;
    moteMat.uniforms.uPx.value = (H * dpr) / (2 * th);
    wake?.resize();
    if (wake) {
      pu.tFluid.value = wake.texture;
      post.uniforms.tFluid.value = wake.texture;
    }
    if (reduced && compiled) draw(0);
  }

  const tmp = new THREE.Vector3(), sunView = new THREE.Vector3();
  function layout() {
    // exit: the orb comes to the centre, comes apart and its particles fly at (then past) the camera
    const e1 = THREE.MathUtils.smoothstep(st.exit, 0, 0.35), e2 = THREE.MathUtils.smoothstep(st.exit, 0.3, 1);
    const ax = THREE.MathUtils.lerp(st.ax, 0.5, e1), ay = THREE.MathUtils.lerp(st.ay, tall ? 0.42 : 0.47, e1);
    anchorPos(ax, ay, depth, tmp);
    tmp.z = THREE.MathUtils.lerp(-depth, 1.5, e2 * e2);
    obj.position.copy(tmp);
    const s = radius * (1 + e1 * 0.25) * (1 + e2 * e2 * 2.2);
    obj.scale.setScalar(s);
    pu.uScale.value = s;
    camera.rotation.set(0.066 + e2 * 0.05, st.yaw * (1 - e1 * 0.5), 0);
    camera.position.set(0, 0, -e2 * 6);
    post.uniforms.uFade.value = THREE.MathUtils.smoothstep(st.exit, 0.55, 1);
    ou.uBreak.value = Math.max(brk.hover, brk.asm, THREE.MathUtils.smoothstep(st.exit, 0.2, 0.55)) + e2 * 0.6;
    pu.uSpread.value = 1 + brk.asm * 2.5 + e2 * 3;
    for (const d of dusts) d.visible = ou.uBreak.value > 0.001;
    // at rest: the orb floats and sways, the spark turns, the ring precesses, bubbles bob
    const t = common.uTime.value;
    body.position.y = Math.sin(t * 0.97) * 0.06;
    obj.rotation.z = Math.sin(t * 0.31) * 0.035;
    spark.rotation.set(Math.sin(t * 0.43) * 0.18, Math.sin(t * 0.6) * 0.55, t * 0.15);
    ring.rotation.set(st.rx + Math.sin(t * 0.4) * 0.04, t * 0.12, st.rz);
    bubbles.forEach((b, i) => (b.position.y = BUBBLES[i][1] + Math.sin(t * (1.1 + i * 0.17) + BUBBLES[i][3]) * 0.07));
  }

  // Hover: the pointer within the orb's projected disc (a little slack to leave, so it doesn't flicker)
  let hovering = false;
  const ptr = { x: -1e4, y: -1e4, mouse: false };
  const over = (x: number, y: number, slack: number) => {
    const z = -obj.position.z;
    if (z < 0.5 || st.exit > 0.05) return false;
    const th = pu.uTanHalf.value, r = canvas.getBoundingClientRect();
    const cx = r.left + (obj.position.x / (z * th * camera.aspect) * 0.5 + 0.5) * W;
    const cy = r.top + (-obj.position.y / (z * th) * 0.5 + 0.5) * H;
    return Math.hypot(x - cx, y - cy) < (obj.scale.x / (z * th)) * (H / 2) * slack;
  };
  const setHover = (on: boolean) => {
    if (on === hovering) return;
    hovering = on;
    gsap.to(brk, { hover: on ? 1 : 0, duration: on ? 1.2 : 1.6, ease: on ? "power2.out" : "power3.inOut", overwrite: "auto" });
  };
  let tapOff: gsap.core.Tween | null = null;
  const onPtrMove = (e: PointerEvent) => {
    ptr.x = e.clientX;
    ptr.y = e.clientY;
    ptr.mouse = e.pointerType === "mouse";
  };
  const onPtrDown = (e: PointerEvent) => {
    if (e.pointerType === "mouse" || !over(e.clientX, e.clientY, 1.1)) return;
    setHover(true); // touch: a tap breaks it, it re-forms by itself
    tapOff?.kill();
    tapOff = gsap.delayedCall(1.8, () => setHover(false));
  };
  const onPtrOut = (e: PointerEvent) => {
    if (!e.relatedTarget && ptr.mouse) {
      ptr.mouse = false;
      setHover(false);
    }
  };
  if (!reduced) {
    window.addEventListener("pointermove", onPtrMove, { passive: true });
    window.addEventListener("pointerdown", onPtrDown, { passive: true });
    document.addEventListener("pointerout", onPtrOut);
  }

  let last = performance.now() / 1000, raf = 0, running = false, compiled = false;
  function draw(t: number) {
    const dt = Math.min(t - last, 0.05);
    last = t;
    if (!reduced) {
      common.uTime.value += dt;
    }
    layout();
    if (ptr.mouse) setHover(over(ptr.x, ptr.y, hovering ? 1.35 : 1.08));
    camera.updateMatrixWorld();
    sunView.copy(SUN).transformDirection(camera.matrixWorldInverse);
    ou.uSunV.value.copy(sunView);
    (pu.uLight.value as THREE.Vector3).copy(sunView).add(new THREE.Vector3(0.2, 0.35, 0.6)).normalize();
    sky.position.copy(camera.position);
    if (wake) post.uniforms.uFluidActive.value = wake.update(t) ? 1 : 0;
    renderer.setRenderTarget(rt);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    renderer.render(postScene, postCam);
    opts.onFrame?.();
  }
  const loop = () => {
    raf = requestAnimationFrame(loop);
    draw(performance.now() / 1000);
  };

  resize();
  layout();

  // Compile every program before the first draw, off the main thread where the browser supports
  // KHR_parallel_shader_compile: a synchronous first render froze the page ~5s on D3D11/ANGLE.
  // The scene pass renders into rt, so compile with it bound (program keys depend on the target).
  renderer.setRenderTarget(rt);
  const sceneReady = renderer.compileAsync(scene, camera);
  renderer.setRenderTarget(null);
  const ready = Promise.all([sceneReady, renderer.compileAsync(postScene, postCam)]).then(() => {
    compiled = true;
    if (reduced) draw(performance.now() / 1000);
  });

  const redraw = () => reduced && compiled && draw(performance.now() / 1000);
  return {
    ready,
    setChapter(i) {
      if (i === st.chapter) return;
      const a = (tall ? ANCHORS.tall : ANCHORS.wide)[i];
      st.chapter = i;
      const to = { yaw: YAW[i], ax: a[0], ay: a[1], rx: TILT[i][0], rz: TILT[i][1] };
      if (reduced) {
        Object.assign(st, to);
        return redraw();
      }
      gsap.to(st, { ...to, duration: 1.9, ease: "power3.inOut", overwrite: "auto" });
    },
    setExit(p) {
      st.exit = p;
      redraw();
    },
    assemble(delay = 0) {
      if (reduced) return;
      gsap.fromTo(brk, { asm: 1 }, { asm: 0, duration: 2.4, delay, ease: "power2.inOut" });
    },
    resize,
    setRunning(on) {
      if (on === running || reduced) return;
      running = on;
      if (on) {
        last = performance.now() / 1000;
        loop();
      } else cancelAnimationFrame(raf);
    },
    destroy() {
      cancelAnimationFrame(raf);
      gsap.killTweensOf([st, brk]);
      tapOff?.kill();
      window.removeEventListener("pointermove", onPtrMove);
      window.removeEventListener("pointerdown", onPtrDown);
      document.removeEventListener("pointerout", onPtrOut);
      wake?.dispose();
      rt.dispose();
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        m.geometry?.dispose();
        (m.material as THREE.Material | undefined)?.dispose?.();
      });
      post.dispose();
      postQuad.geometry.dispose();
      blank.dispose();
      puffTex.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
