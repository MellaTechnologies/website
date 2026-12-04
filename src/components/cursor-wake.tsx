"use client";

import { useEffect, useRef } from "react";

const inkFrag = /* glsl */ `
precision highp float;
uniform sampler2D tFluid; uniform vec2 uRes; uniform vec3 uInk; uniform vec2 uCut;
varying vec2 vUv;
float glyph(float level, vec2 c){
  if (level < 1.) return 0.;
  if (level < 2.) return smoothstep(.15, .05, length(c - vec2(.5, .25)));
  if (level < 3.) return max(smoothstep(.15, .05, length(c - vec2(.5, .3))), smoothstep(.15, .05, length(c - vec2(.5, .7))));
  if (level < 4.) return max(smoothstep(.18, .08, abs(c.y - .5)) * smoothstep(.45, .15, abs(c.x - .5)), smoothstep(.18, .08, abs(c.x - .5)) * smoothstep(.45, .15, abs(c.y - .5)));
  return smoothstep(.48, .38, length(c - .5)) * smoothstep(.18, .28, length(c - vec2(.55)));
}
void main(){
  vec3 f = texture2D(tFluid, vUv).rgb;
  float flow = length(f.rg);
  float ink = 1. - exp(-f.b * .006);
  vec2 px = vUv * uRes;
  vec2 cell = floor(px / 8.);
  vec3 fc = texture2D(tFluid, (cell + .5) * 8. / uRes).rgb;
  float g = glyph(floor(clamp(length(fc.rg) / 120., 0., 1.) * 6.), fract(px / 8.));
  float a = clamp(ink * .14 + g * ink * .5 + clamp(flow / 160., 0., 1.) * .06, 0., .6);
  if (gl_FragCoord.y > uCut.x && gl_FragCoord.y < uCut.y) a = 0.; // drawn light on the second canvas there
  gl_FragColor = vec4(uInk * a, a);
}`;

/**
 * Site-wide cursor wake: the hero's fluid simulation (emotion-agency's Fluid/Wake) rendered as a
 * faint terracotta ink trail with ASCII-glyph cells, multiplied over the page. The hero distorts
 * its own canvas instead, so this stays dark while the hero is on screen. Over a terracotta
 * section ([data-wake-invert]) the colours reverse: that strip is cut from the multiplied trail and
 * redrawn in cream on a second, normally blended canvas. Fine pointers only,
 * off under reduced motion; idles (no draws) once the trail has faded.
 */
export function CursorWake() {
  const ref = useRef<HTMLCanvasElement>(null);
  const lightRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!window.matchMedia("(pointer: fine)").matches || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const canvas = ref.current!;
    const lctx = lightRef.current!.getContext("2d")!;
    let dead = false;
    let cleanup = () => {};
    import("three").then(async (THREE) => {
      const { createWake } = await import("./hero-scene/wake");
      if (dead) return;
      const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, premultipliedAlpha: true, antialias: false });
      renderer.setPixelRatio(1);
      const wake = createWake(renderer, 192);
      const mat = new THREE.ShaderMaterial({
        vertexShader: /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`,
        fragmentShader: inkFrag,
        uniforms: { tFluid: { value: wake.texture }, uRes: { value: new THREE.Vector2() }, uCut: { value: new THREE.Vector2(-1, -1) }, uInk: { value: new THREE.Vector3(0xb5 / 255, 0x46 / 255, 0x1c / 255) } }, // display-space terracotta
        blending: THREE.NoBlending, // the shader already writes premultiplied ink over a cleared canvas
        depthTest: false,
      });
      const scene = new THREE.Scene();
      const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
      quad.frustumCulled = false;
      scene.add(quad);
      const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
      const size = () => {
        renderer.setSize(window.innerWidth, window.innerHeight, false);
        lctx.canvas.width = window.innerWidth;
        lctx.canvas.height = window.innerHeight;
        (mat.uniforms.uRes.value as { set(x: number, y: number): void }).set(window.innerWidth, window.innerHeight);
        wake.resize();
      };
      size();
      let raf = 0, shown = false;
      const loop = () => {
        raf = requestAnimationFrame(loop);
        const active = wake.update(performance.now() / 1000);
        const hero = document.documentElement.dataset.heroWake === "on";
        if (active && !hero) {
          mat.uniforms.tFluid.value = wake.texture;
          renderer.setClearColor(0x000000, 0);
          const w = canvas.width, h = canvas.height, cut = mat.uniforms.uCut.value as { set(a: number, b: number): void };
          const r = document.querySelector("[data-wake-invert]")?.getBoundingClientRect();
          const top = Math.max(0, r?.top ?? h), bottom = Math.min(h, r?.bottom ?? 0);
          lctx.clearRect(0, 0, w, h);
          cut.set(-1, -1);
          if (bottom > top) {
            // full trail, copied into the strip and recoloured cream (alpha kept), then cut from this canvas
            renderer.clear();
            renderer.render(scene, cam);
            lctx.save();
            lctx.beginPath();
            lctx.rect(0, top, w, bottom - top);
            lctx.clip();
            lctx.drawImage(canvas, 0, 0);
            lctx.globalCompositeOperation = "source-in";
            lctx.fillStyle = "#fcf3e6";
            lctx.fillRect(0, top, w, bottom - top);
            lctx.restore();
            cut.set(h - bottom, h - top);
          }
          renderer.clear();
          renderer.render(scene, cam);
          shown = true;
        } else if (shown) {
          renderer.clear();
          lctx.clearRect(0, 0, lctx.canvas.width, lctx.canvas.height);
          shown = false;
        }
      };
      loop();
      window.addEventListener("resize", size);
      cleanup = () => {
        cancelAnimationFrame(raf);
        window.removeEventListener("resize", size);
        wake.dispose();
        mat.dispose();
        quad.geometry.dispose();
        renderer.dispose();
        renderer.forceContextLoss();
      };
    });
    return () => {
      dead = true;
      cleanup();
    };
  }, []);

  return (
    <>
      <canvas ref={ref} className="cursor-wake" aria-hidden />
      <canvas ref={lightRef} className="cursor-wake cursor-wake--light" aria-hidden />
    </>
  );
}
