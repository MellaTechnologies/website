import * as THREE from "three";
import { FRAG, KEYS, rgb } from "../about-hero/lake";
import { createWake, postFrag } from "../hero-scene/wake";

/**
 * Contact background: the about hero's lake at its last stop (sun on the ridge, the lake on fire),
 * same shader, held still, seen through the home hero's cursor wake (wake.ts: the pointer's fluid
 * drags the picture with an RGB fringe). The pointer also turns your head a little, as on about.
 */
export type Sunset = {
  ready: Promise<void>;
  resize(): void;
  setRunning(on: boolean): void;
  destroy(): void;
};

const KEY = KEYS[KEYS.length - 1];

export function createSunset(canvas: HTMLCanvasElement, { reduced }: { reduced: boolean }): Sunset {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: "high-performance" });
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace; // both shaders author display colours directly
  const v3 = (h: string) => ({ value: new THREE.Vector3(...rgb(h)) });
  const az = KEY.yaw + KEY.sun[0], el = KEY.sun[1];
  const lu = {
    uRes: { value: new THREE.Vector2() },
    uOct: { value: 5 },
    uTime: { value: 0 },
    uYaw: { value: KEY.yaw },
    uPitch: { value: KEY.pitch },
    uFov: { value: 1 },
    uSun: { value: new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)) },
    uZen: v3(KEY.zen), uHor: v3(KEY.hor), uSunCol: v3(KEY.sunCol), uHaze: v3(KEY.haze),
    uFar: v3(KEY.far), uMid: v3(KEY.mid), uNear: v3(KEY.near), uWater: v3(KEY.water),
    uMist: { value: KEY.mist },
    uCloud: { value: KEY.cloud },
    uSnow: { value: KEY.snow },
    uFade: { value: 0 },
    uPaper: { value: new THREE.Vector3(1, 1, 1) },
  };
  const lake = new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3,
    vertexShader: "in vec3 position; void main(){ gl_Position = vec4(position.xy, 0., 1.); }",
    fragmentShader: FRAG.replace("#version 300 es", ""), // three adds it
    uniforms: lu,
    depthTest: false,
    depthWrite: false,
  });
  const rt = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false });
  const wake = reduced ? null : createWake(renderer, 256);
  const post = new THREE.ShaderMaterial({
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }",
    fragmentShader: postFrag,
    uniforms: {
      inputBuffer: { value: rt.texture },
      tFluid: { value: wake?.texture ?? null },
      // the home hero's settings
      uColor: { value: new THREE.Color("#b5461c") },
      uDistort: { value: 0.35 },
      uIntensity: { value: 0.5 },
      uBlend: { value: 5 },
      uChromaticAberration: { value: 0.04 },
      uAsciiIntensity: { value: 0.1 },
      uFluidActive: { value: 0 },
      uResolution: { value: new THREE.Vector2() },
      uFade: { value: 0 },
      uTime: { value: 0 },
      uPaper: { value: new THREE.Vector3(1, 1, 1) },
    },
    depthTest: false,
    depthWrite: false,
  });
  const quad = new THREE.PlaneGeometry(2, 2);
  const scene = (m: THREE.Material) => {
    const s = new THREE.Scene(), mesh = new THREE.Mesh(quad, m);
    mesh.frustumCulled = false;
    s.add(mesh);
    return s;
  };
  const lakeScene = scene(lake), postScene = scene(post);
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  const look = { x: 0, y: 0, tx: 0, ty: 0 };
  const onMove = (e: PointerEvent) => {
    look.tx = e.clientX / window.innerWidth - 0.5;
    look.ty = e.clientY / window.innerHeight - 0.5;
  };
  if (!reduced && window.matchMedia("(pointer: fine)").matches) window.addEventListener("pointermove", onMove, { passive: true });

  let compiled = false, running = false, raf = 0;
  const draw = (t: number) => {
    if (!compiled) return;
    look.x += (look.tx - look.x) * 0.04;
    look.y += (look.ty - look.y) * 0.04;
    lu.uTime.value = post.uniforms.uTime.value = reduced ? 0 : t;
    lu.uYaw.value = KEY.yaw + look.x * 0.05;
    lu.uPitch.value = KEY.pitch - look.y * 0.025;
    if (wake) post.uniforms.uFluidActive.value = wake.update(t) ? 1 : 0;
    renderer.setRenderTarget(rt);
    renderer.render(lakeScene, cam);
    renderer.setRenderTarget(null);
    renderer.render(postScene, cam);
  };
  const loop = () => {
    raf = requestAnimationFrame(loop);
    draw(performance.now() / 1000);
  };
  const redraw = () => !running && draw(performance.now() / 1000);

  const resize = () => {
    const W = canvas.clientWidth || window.innerWidth, H = canvas.clientHeight || window.innerHeight;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5, Math.sqrt(2e6 / (W * H)))); // ≤ 2 Mpx, as the lake
    renderer.setSize(W, H, false);
    const size = renderer.getDrawingBufferSize(new THREE.Vector2());
    rt.setSize(size.x, size.y);
    lu.uRes.value.copy(size);
    post.uniforms.uResolution.value.copy(size);
    lu.uFov.value = Math.tan((25 * Math.PI) / 180) * Math.max(1, (0.75 * H) / W);
    if (wake) {
      wake.resize();
      post.uniforms.tFluid.value = wake.texture;
    }
    redraw();
  };
  resize();

  // compile off the main thread where the browser can (KHR_parallel_shader_compile); the lake pass
  // renders into rt, so compile it with rt bound (program keys depend on the target)
  renderer.setRenderTarget(rt);
  const lakeReady = renderer.compileAsync(lakeScene, cam);
  renderer.setRenderTarget(null);
  const ready = Promise.all([lakeReady, renderer.compileAsync(postScene, cam)]).then(() => {
    compiled = true;
    redraw();
  });

  return {
    ready,
    resize,
    setRunning(on) {
      if (on === running) return;
      running = on && !reduced;
      cancelAnimationFrame(raf);
      if (running) loop();
      else redraw();
    },
    destroy() {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      wake?.dispose();
      [lake, post, quad, rt].forEach((x) => x.dispose());
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
