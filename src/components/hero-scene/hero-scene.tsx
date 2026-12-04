"use client";

import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import type Lenis from "lenis";
import { onPreloaderReveal, preloaderRevealed } from "../preloader";
import { drumIn, drumOut } from "./drum";
import { attachTextWake } from "./text-wake";
import type { HeroScene as Scene } from "./scene";

// Pinned scroll, in viewport heights: chapter 2 starts at 1.1, chapter 3 at 2.2; the orb's
// fly-through scrubs 3.1 → 4.0, then the pin releases and the page flows on.
const CH = [1.1, 2.2];
const EXIT: [number, number] = [3.1, 4.0];
const PIN = 4.0;
// Where a step lands (in viewport heights): the middle of each chapter's range.
const STOP = [0, 1.65, 2.65];
const QUIET = 200; // ms without wheel events that ends a gesture (mouse flick, trackpad inertia)

/**
 * Drives the home hero (markup lives in page.tsx: [data-hero-scene] with three [data-ch]
 * chapters). Renders the three.js world behind them, switches chapters when the pinned scroll
 * crosses a threshold (heading rotates out/in, copy follows, object morphs and moves), and
 * scrubs the final fly-through. Without JS only chapter 1 shows over the static sky.
 */
export function HeroScene() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current!;
    const sec = canvas.closest<HTMLElement>("[data-hero-scene]")!;
    const chapters = gsap.utils.toArray<HTMLElement>("[data-ch]", sec);
    const heads = chapters.map((c) => c.querySelector<HTMLElement>("[data-drum]")!);
    const subs = chapters.map((c) => gsap.utils.toArray<HTMLElement>("[data-ch-sub]", c));
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    gsap.registerPlugin(ScrollTrigger);

    let scene: Scene | null = null;
    let dead = false;
    let current = 0;
    let switching: gsap.core.Timeline | null = null;
    // the cursor's wake on the resting chapter's heading + copy (off while a heading drums)
    let wakeOff = () => {};
    const wakeOn = (i: number) => {
      wakeOff();
      if (reduced || dead || i !== current) return;
      wakeOff = attachTextWake([heads[i], ...subs[i]]);
    };
    const swingIn = (i: number, dir = 1) => void drumIn(heads[i], dir).then(() => wakeOn(i));
    const io = new IntersectionObserver(([e]) => {
      scene?.setRunning(e.isIntersecting);
      document.documentElement.dataset.heroWake = e.isIntersecting && !reduced ? "on" : "";
    });

    // Chapters 2 and 3 wait off-stage; chapter 1's heading waits for the preloader.
    gsap.set(chapters.slice(1), { autoAlpha: 0 });
    if (!reduced) gsap.set(heads[0], { autoAlpha: 0 });
    const fullLoad = !preloaderRevealed();
    const offReveal = onPreloaderReveal(() => {
      if (!reduced) gsap.delayedCall(fullLoad ? 0.4 : 0.1, () => current === 0 && swingIn(0));
      // the splash orb lands at ~1.2s; gather the particles under it
      scene?.assemble(fullLoad ? 0.9 : 0);
    });

    const go = (next: number) => {
      const prev = current;
      if (next === prev) return;
      current = next;
      switching?.progress(1).kill();
      wakeOff();
      wakeOff = () => {};
      scene?.setChapter(next);
      const dir = next > prev ? 1 : -1;
      const tl = gsap.timeline();
      switching = tl;
      if (reduced) {
        tl.to(chapters[prev], { autoAlpha: 0, duration: 0.25 }).fromTo(chapters[next], { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.35 });
        return;
      }
      const prevRest = [...subs[prev], ...chapters[prev].querySelectorAll<HTMLElement>("[data-intro='bottom'] > *")];
      tl.add(drumOut(heads[prev]), 0)
        .to(prevRest, { autoAlpha: 0, y: -16, duration: 0.45, ease: "power2.in" }, 0)
        .set(chapters[prev], { autoAlpha: 0 })
        .set(chapters[next], { autoAlpha: 1 }, 0.42)
        .add(() => swingIn(next, dir), 0.42)
        .fromTo(subs[next], { autoAlpha: 0, y: 22 }, { autoAlpha: 1, y: 0, duration: 0.8, ease: "power3.out", stagger: 0.1 }, 1.45)
        .set(prevRest, { clearProps: "opacity,visibility,transform" });
    };

    // three.js is heavy: load it after first paint, then build the world.
    import("./scene").then(({ createHeroScene }) => {
      if (dead) return;
      scene = createHeroScene(canvas, { reduced });
      if (preloaderRevealed()) scene.assemble(0);
      return scene.ready;
    }).then(() => {
      if (dead) return;
      io.observe(sec);
      canvas.dataset.ready = "";
    });

    let stepping = false, armed = true, lastWheel = 0, hooked: Lenis | null = null; // gesture stepping, below
    const st = ScrollTrigger.create({
      trigger: sec,
      start: "top top",
      end: () => `+=${window.innerHeight * PIN}`,
      pin: true,
      refreshPriority: 1,
      onUpdate: (self) => {
        const y = self.progress * PIN;
        if (!stepping) go(y < CH[0] ? 0 : y < CH[1] ? 1 : 2);
        const ex = gsap.utils.clamp(0, 1, (y - EXIT[0]) / (EXIT[1] - EXIT[0]));
        scene?.setExit(ex);
        if (current === 2) gsap.set(chapters[2], { opacity: 1 - gsap.utils.clamp(0, 1, (ex - 0.12) / 0.3) }); // gone before the orb breaks up
      },
    });
    const onResize = () => scene?.resize();
    window.addEventListener("resize", onResize);
    ScrollTrigger.refresh();

    // One gesture = one chapter (as on the reference): while the hero is pinned, a wheel flick
    // or a swipe switches the chapter at once and Lenis carries the scroll to that chapter's
    // stop in the background; from chapter 3 it plays the fly-through and releases the pin.
    // Extra notches of the same flick and trackpad inertia are swallowed until a quiet gap.
    // Scrollbar and keyboard scrolling still pass through the thresholds as before.
    const onGesture = ({ deltaY, event: e }: { deltaY: number; event: WheelEvent | TouchEvent }) => {
      const lenis = hooked!, vh = window.innerHeight;
      const y = (lenis.animatedScroll - st.start) / vh;
      if (y < -0.01 || y > PIN + 0.05 || (y >= PIN - 0.02 && deltaY >= 0)) return true; // outside the hero: normal scrolling
      if (e.type === "touchstart") {
        if (!stepping) armed = true;
        return true; // taps on the CTAs must still work
      }
      if (e.type === "touchend") return true;
      if (e.cancelable) e.preventDefault();
      if (e.type === "wheel") {
        // input time, not handling time: a busy frame (chapter switch) mustn't fake a pause
        const now = e.timeStamp;
        if (!stepping && now - lastWheel > QUIET) armed = true;
        lastWheel = now;
      }
      if (stepping || !armed || Math.abs(deltaY) < 2) return false;
      armed = false;
      const dir = Math.sign(deltaY);
      const at = y >= EXIT[0] - 0.05 ? 3 : current; // 3 = in the fly-through
      const next = Math.max(0, Math.min(3, at + dir));
      if (next === at && Math.abs(y - STOP[Math.min(at, 2)]) < 0.01) return false; // at the top already
      stepping = true;
      if (next < 3) go(next);
      lenis.scrollTo(st.start + (next < 3 ? STOP[next] : PIN) * vh, {
        duration: next === 3 || at === 3 ? 1.6 : 0.9,
        easing: (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
        lock: true,
        force: true,
        onComplete: () => {
          stepping = false;
        },
      });
      return false;
    };
    // Lenis is created by SmoothScroll (absent under reduced motion), after this effect; hook it
    // on the first gesture. Capture phase on window runs before Lenis's own listener.
    const hook = () => {
      const lenis = (window as unknown as { lenis?: Lenis }).lenis;
      if (!lenis || lenis === hooked) return;
      hooked = lenis;
      lenis.options.virtualScroll = onGesture as unknown as NonNullable<typeof lenis.options.virtualScroll>;
    };
    const capture = { capture: true, passive: true };
    window.addEventListener("wheel", hook, capture);
    window.addEventListener("touchstart", hook, capture);

    return () => {
      dead = true;
      wakeOff();
      offReveal();
      io.disconnect();
      st.kill();
      switching?.kill();
      window.removeEventListener("resize", onResize);
      window.removeEventListener("wheel", hook, capture);
      window.removeEventListener("touchstart", hook, capture);
      if (hooked && hooked.options.virtualScroll === (onGesture as unknown)) hooked.options.virtualScroll = undefined;
      scene?.destroy();
      document.documentElement.dataset.heroWake = "";
      gsap.set([...chapters, ...heads, ...subs.flat()], { clearProps: "all" });
    };
  }, []);

  return (
    <>
      <canvas ref={canvasRef} className="hs-canvas" aria-hidden />
      {/* landing spot for the preloader's orb: where the object assembles in chapter 1 */}
      <div id="hero-orb-slot" className="hs-slot" aria-hidden />
    </>
  );
}
