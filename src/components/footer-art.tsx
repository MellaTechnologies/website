"use client";

import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

// Layers cut from footer-sunset.png (.reanimate/footer-split.py): rect in the 2048×1152 frame, depth in
// world units (camera at 0 looking down −z). The scene turns around the sun, so the land and the sky
// drift opposite ways.
const LAYERS = [
  { src: "/footer/sky.webp", x: 0, y: 0, w: 2048, h: 1152, z: 60, rise: "" },
  { src: "/footer/sun.webp", x: 805, y: 623, w: 291, h: 291, z: 45, rise: "[data-ftr-sun]" },
  { src: "/footer/land.webp", x: 0, y: 690, w: 2048, h: 462, z: 25, rise: "[data-ftr-land]" },
];
const PIVOT = 45;
const FOV = 35;
const OVERSCAN = 1.08; // room for the turn and the sway, so no edge ever shows

// Cursor response and idle sway, read from emotion-agency.com's camera (.reanimate/emotion/footer/spec.md).
const MOUSE = 0.025; // rad
const LERP = 0.08; // per 60 fps frame
const YAW_DEG = 0.8, YAW_S = 12, ROLL_DEG = 0.4, ROLL_S = 17;

const endOfFooter = () => ScrollTrigger.maxScroll(window) - (document.querySelector<HTMLElement>("[data-np-space]")?.offsetHeight ?? 0);

/**
 * Footer sunset. While the page scrolls into the footer the land rises 19% of the frame into place and
 * the sun 40% from later on, so the sun comes up out of the mountains last. With WebGL (and motion
 * allowed) the three layers are planes at different depths: the scene turns toward the cursor with the
 * same yaw/roll and smoothing as emotion-agency.com's landscape and sways slowly on its own; at rest it
 * matches the flat composition exactly. Without WebGL the flat <img> layers do the same rise.
 */
export function FooterArt() {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap.registerPlugin(ScrollTrigger);
    const box = root.current!;
    const frame = box.querySelector<HTMLElement>("[data-ftr-frame]")!;
    const land = box.querySelector<HTMLElement>("[data-ftr-land]")!;
    const sun = box.querySelector<HTMLElement>("[data-ftr-sun]")!;
    const rise = (el: HTMLElement, by: number, start: string) =>
      gsap.fromTo(
        el,
        { y: () => by * frame.offsetHeight },
        { y: 0, ease: "none", scrollTrigger: { trigger: box, start, end: endOfFooter, scrub: true, invalidateOnRefresh: true } },
      );
    const tweens = [rise(land, 0.19, "top bottom"), rise(sun, 0.4, "top 75%")];

    let dispose = () => {};
    let dead = false;
    import("three").then((THREE) => {
      if (dead) return;
      const canvas = document.createElement("canvas");
      canvas.className = "ftr-canvas";
      let renderer: InstanceType<typeof THREE.WebGLRenderer>;
      try {
        renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false, powerPreference: "low-power" });
      } catch {
        return; // no WebGL: keep the flat layers
      }
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(FOV, 1, 1, 200);
      // swap the flat layers for the canvas only once every texture is in (an empty one draws black)
      let left = LAYERS.length;
      const loaded = () => {
        if (--left || dead) return;
        frame.after(canvas);
        box.dataset.gl = "";
      };
      const loader = new THREE.TextureLoader();
      const meshes = LAYERS.map((l, i) => {
        const map = loader.load(l.src, loaded);
        map.colorSpace = THREE.SRGBColorSpace;
        map.anisotropy = 4;
        const mesh = new THREE.Mesh(
          new THREE.PlaneGeometry(1, 1),
          new THREE.MeshBasicMaterial({ map, transparent: i > 0, depthWrite: false, toneMapped: false }),
        );
        mesh.renderOrder = i;
        scene.add(mesh);
        return { mesh, l, el: l.rise ? box.querySelector<HTMLElement>(l.rise) : null, cy: 0, k: 0 };
      });

      // Place each plane where its flat layer sits in the (overscanned, bottom-anchored) frame.
      let W = 1, H = 1, fh = 1;
      const layout = () => {
        W = box.clientWidth;
        H = box.clientHeight;
        renderer.setSize(W, H, false);
        camera.aspect = W / H;
        camera.updateProjectionMatrix();
        const fw = Math.max(W, (H * 16) / 9) * OVERSCAN;
        fh = (fw * 9) / 16;
        const fx = (W - fw) / 2, fy = H - fh + (fh - fh / OVERSCAN) / 2;
        for (const m of meshes) {
          const { x, y, w, h, z } = m.l;
          m.k = (2 * z * Math.tan(THREE.MathUtils.degToRad(FOV / 2))) / H; // world units per px at this depth
          const lw = (w / 2048) * fw, lh = (h / 1152) * fh;
          const cx = fx + (x / 2048) * fw + lw / 2;
          m.cy = fy + (y / 1152) * fh + lh / 2;
          m.mesh.scale.set(lw * m.k, lh * m.k, 1);
          m.mesh.position.set((cx - W / 2) * m.k, 0, -z);
        }
      };
      layout();
      const ro = new ResizeObserver(layout);
      ro.observe(box);

      const Y = new THREE.Vector3(0, 1, 0);
      const look = new THREE.Vector3(), view = new THREE.Vector3(), right = new THREE.Vector3(), pivot = new THREE.Vector3();
      const q = new THREE.Quaternion(), qa = new THREE.Quaternion();
      let mx = 0, my = 0, yaw = 0, pitch = 0;
      const move = (e: PointerEvent) => {
        mx = (e.clientX / window.innerWidth) * 2 - 1;
        my = -(e.clientY / window.innerHeight) * 2 + 1;
      };
      window.addEventListener("pointermove", move, { passive: true });

      const draw = (time: number, ms: number) => {
        const u = 1 - Math.pow(1 - LERP, ((ms || 1000 / 60) / 1000) * 60);
        pitch += (-my * MOUSE - pitch) * u;
        yaw += (mx * MOUSE - yaw) * u;
        // idle: the camera turns a little from side to side…
        look.set(0, 0, -PIVOT).applyAxisAngle(Y, Math.sin((time * 2 * Math.PI) / YAW_S) * THREE.MathUtils.degToRad(YAW_DEG));
        // …the world turns toward the cursor around the point the camera looks at (yaw, counter-roll, a little pitch)
        view.copy(look).normalize();
        right.crossVectors(view, Y).normalize();
        q.setFromAxisAngle(Y, yaw).multiply(qa.setFromAxisAngle(view, -yaw)).multiply(qa.setFromAxisAngle(right, pitch * 0.1));
        scene.quaternion.copy(q);
        scene.position.subVectors(look, pivot.copy(look).applyQuaternion(q));
        // …and the horizon rolls slowly
        camera.up.copy(Y).applyAxisAngle(view, Math.sin((time * 2 * Math.PI) / ROLL_S) * THREE.MathUtils.degToRad(ROLL_DEG));
        camera.lookAt(look);
        for (const m of meshes) {
          const dy = m.el ? (gsap.getProperty(m.el, "y") as number) * OVERSCAN : 0; // the scroll rise, in px
          m.mesh.position.y = -(m.cy + dy - H / 2) * m.k;
        }
        renderer.render(scene, camera);
      };

      // Render only while the footer is on screen.
      let on = false;
      const io = new IntersectionObserver(([e]) => {
        if (e.isIntersecting === on) return;
        on = e.isIntersecting;
        if (on) gsap.ticker.add(draw);
        else gsap.ticker.remove(draw);
      });
      io.observe(box);

      dispose = () => {
        io.disconnect();
        ro.disconnect();
        gsap.ticker.remove(draw);
        window.removeEventListener("pointermove", move);
        meshes.forEach(({ mesh }) => {
          mesh.geometry.dispose();
          mesh.material.map?.dispose();
          mesh.material.dispose();
        });
        renderer.dispose();
        canvas.remove();
        delete box.dataset.gl;
      };
    });

    return () => {
      dead = true;
      dispose();
      tweens.forEach((t) => (t.scrollTrigger?.kill(), t.kill()));
      gsap.set([land, sun], { clearProps: "transform" });
    };
  }, []);

  return (
    <div ref={root} aria-hidden className="ftr-art">
      <div data-ftr-frame className="ftr-frame">
        {/* eslint-disable-next-line @next/next/no-img-element -- static export, images are unoptimised anyway */}
        <img src="/footer/sky.webp" alt="" className="absolute inset-0 size-full" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img data-ftr-sun src="/footer/sun.webp" alt="" className="absolute left-[39.307%] top-[54.08%] w-[14.209%]" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img data-ftr-land src="/footer/land.webp" alt="" className="absolute inset-x-0 bottom-0 h-[40.104%] w-full" />
      </div>
      {/* the water deepens into the footer's ground, under the links */}
      <div className="ftr-shade" />
    </div>
  );
}
