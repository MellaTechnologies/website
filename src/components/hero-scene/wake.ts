import * as THREE from "three";

/**
 * Cursor fluid wake, ported from emotion-agency.com's "Fluid/Wake" pass (constants and shader
 * as shipped): a low-res velocity + ink field that the pointer strokes into, advected and
 * relaxed every frame. rg = flow (px/s × DYE_PER_PX), b = ink. Consumers sample `texture`.
 */
const TAU = -1 / (60 * Math.log(0.96)); // ≈0.408s: flow and ink half-life source
const W = {
  TAIL: TAU,
  INK_TAIL: TAU,
  GATHER: 0.2,
  GRIP: 22,
  WIDTH: 0.063,
  DYE_PER_PX: 0.15,
  INK_RATE: 600,
  FASTEST: 1000,
  SLOWEST: 12,
  QUIET: TAU * 7,
  MAX_DT: 1 / 30,
};
const f = (n: number) => (Number.isInteger(n) ? n.toFixed(1) : String(n));

const vert = /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const frag = /* glsl */ `
precision highp float;
uniform sampler2D uField; uniform vec2 uTexel; uniform vec2 uFrame; uniform float uDt;
uniform vec2 uFrom; uniform vec2 uTo; uniform vec2 uForce; uniform float uRadius; uniform float uTake; uniform float uInk;
varying vec2 vUv;
vec2 at(vec2 uv){ return texture2D(uField, uv).xy; }
void main(){
  vec2 uv = vUv - at(vUv) / DYE_PER_PX * uDt / uFrame;
  vec2 e = vec2(uTexel.x, 0.0); vec2 n = vec2(0.0, uTexel.y);
  vec3 c = texture2D(uField, uv).rgb;
  vec2 E = at(uv + e), Wv = at(uv - e), N = at(uv + n), S = at(uv - n);
  vec2 NE = at(uv + e + n), NW = at(uv - e + n), SE = at(uv + e - n), SW = at(uv - e - n);
  vec2 gathers = vec2(E.x - 2.0 * c.x + Wv.x + 0.25 * (NE.y - NW.y - SE.y + SW.y),
                      N.y - 2.0 * c.y + S.y + 0.25 * (NE.x - NW.x - SE.x + SW.x));
  vec2 flow = (c.xy + GATHER * gathers) * exp(-uDt / TAIL);
  float ink = c.z * exp(-uDt / INK_TAIL);
  vec2 p = vUv * uFrame; vec2 stroke = uTo - uFrom;
  float along = clamp(dot(p - uFrom, stroke) / max(dot(stroke, stroke), 1e-6), 0.0, 1.0);
  float d = length(p - uFrom - stroke * along);
  float brush = exp(-d * d / (uRadius * uRadius)) * step(1e-3, dot(uForce, uForce));
  flow += (uForce * DYE_PER_PX - flow) * uTake * brush;
  ink += uInk * brush;
  gl_FragColor = vec4(flow, ink, 1.0);
}`;

export type Wake = {
  /** Steps the field; returns whether the wake is visible (pointer moved within the quiet window). */
  update(timeSec: number): boolean;
  readonly texture: THREE.Texture;
  resize(): void;
  dispose(): void;
};

export function createWake(renderer: THREE.WebGLRenderer, dyeRes = 256): Wake {
  const mat = new THREE.ShaderMaterial({
    vertexShader: vert,
    fragmentShader: frag,
    defines: { DYE_PER_PX: f(W.DYE_PER_PX), TAIL: f(W.TAIL), INK_TAIL: f(W.INK_TAIL), GATHER: f(W.GATHER) },
    uniforms: {
      uField: { value: null },
      uTexel: { value: new THREE.Vector2() },
      uFrame: { value: new THREE.Vector2() },
      uDt: { value: 0 },
      uFrom: { value: new THREE.Vector2() },
      uTo: { value: new THREE.Vector2() },
      uForce: { value: new THREE.Vector2() },
      uRadius: { value: 1 },
      uTake: { value: 0 },
      uInk: { value: 0 },
    },
    depthTest: false,
    depthWrite: false,
  });
  const u = mat.uniforms;
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
  quad.frustumCulled = false;
  const scene = new THREE.Scene();
  scene.add(quad);
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  const make = () => {
    const w = window.innerWidth, h = window.innerHeight, m = Math.max(w, h, 1);
    const size = [Math.max(1, Math.round((w / m) * dyeRes)), Math.max(1, Math.round((h / m) * dyeRes))];
    const prev = renderer.getRenderTarget();
    const rts = [0, 1].map(() => {
      const rt = new THREE.WebGLRenderTarget(size[0], size[1], {
        type: THREE.HalfFloatType,
        format: THREE.RGBAFormat,
        minFilter: THREE.LinearFilter,
        magFilter: THREE.LinearFilter,
        depthBuffer: false,
      });
      renderer.setRenderTarget(rt);
      renderer.setClearColor(0x000000, 0);
      renderer.clear();
      return rt;
    });
    renderer.setRenderTarget(prev);
    (u.uTexel.value as THREE.Vector2).set(1 / size[0], 1 / size[1]);
    return rts;
  };
  let rts = make();

  let px = 0, py = 0, moved = false, lx = 0, ly = 0, hasLast = false, still = 0;
  const onMove = (e: PointerEvent) => {
    px = e.clientX;
    py = e.clientY;
    moved = true;
  };
  window.addEventListener("pointermove", onMove, { passive: true });

  let last = -1, sinceForce = Infinity;
  return {
    get texture() {
      return rts[0].texture;
    },
    update(t) {
      const dt = last < 0 ? 0 : Math.min(t - last, W.MAX_DT);
      last = t;
      if (dt <= 0) return sinceForce < W.QUIET;
      sinceForce += dt;
      const w = window.innerWidth, h = window.innerHeight;
      let fx = 0, fy = 0;
      if (moved) {
        moved = false;
        still = 0;
        const x = px, y = h - py, ox = hasLast ? lx : x, oy = hasLast ? ly : y;
        lx = x;
        ly = y;
        hasLast = true;
        (u.uFrom.value as THREE.Vector2).set(ox, oy);
        (u.uTo.value as THREE.Vector2).set(x, y);
        const vx = (x - ox) / dt, vy = (y - oy) / dt, sp = Math.hypot(vx, vy);
        if (sp >= W.SLOWEST) {
          const k = Math.min(1, W.FASTEST / sp);
          fx = vx * k;
          fy = vy * k;
          sinceForce = 0;
        }
      } else if ((still += dt) > 0.1) hasLast = false;
      const active = sinceForce < W.QUIET;
      if (active) {
        u.uField.value = rts[0].texture;
        (u.uFrame.value as THREE.Vector2).set(w, h);
        u.uDt.value = dt;
        (u.uForce.value as THREE.Vector2).set(fx, fy);
        u.uRadius.value = W.WIDTH * h;
        u.uTake.value = 1 - Math.exp(-dt * W.GRIP);
        u.uInk.value = W.INK_RATE * dt;
        const prev = renderer.getRenderTarget();
        renderer.setRenderTarget(rts[1]);
        renderer.render(scene, cam);
        renderer.setRenderTarget(prev);
        rts = [rts[1], rts[0]];
      }
      return active;
    },
    resize() {
      rts.forEach((r) => r.dispose());
      rts = make();
    },
    dispose() {
      window.removeEventListener("pointermove", onMove);
      rts.forEach((r) => r.dispose());
      quad.geometry.dispose();
      mat.dispose();
    },
  };
}

/** The wake as seen through a picture: a post pass over `inputBuffer` that drags it along the flow with an RGB
 * fringe, terracotta dye and ASCII cells, plus vignette, grain and the fade to the page (hero, contact). */
export const postFrag = /* glsl */ `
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
