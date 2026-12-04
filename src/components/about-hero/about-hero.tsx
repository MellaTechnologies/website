"use client";

import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import type Lenis from "lenis";
import { whenUncovered } from "../page-transition";
import { drumIn, drumOut } from "../hero-scene/drum";
import { attachTextWake } from "../hero-scene/text-wake";
import type { Lake } from "./lake";

// emotion-agency.com/about (timings in .reanimate/emo-about/spec.md): the screens sit 3.8 viewport
// heights apart; scrolling into the next screen's half switches it and eases the scroll on to its
// stop. After the last one, OUT more heights of pin while its text fades, then the page moves on
// and the lake fades to the page as it leaves.
const GAP = 3.8;
const OUT = 1;
const SNAP = 2.4; // s, for a full half-gap of travel; sine-out
const IN_AT = 0.32, IN_DUR = 0.95, IN_EASE = "power2.out", SUB_AT = 0.72; // s into a swap; their title is still curling at 0.64s

/**
 * Drives the about hero (markup in about/page.tsx: [data-about-hero] with four [data-ch] screens):
 * the lake behind, the screen swap (title drums out, the next drums in, its copy follows), the
 * scroll stepping, and the camera, which follows the scroll the whole way. Without JS only screen
 * 1 shows, over the CSS sky.
 */
export function AboutHero() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current!;
    const sec = canvas.closest<HTMLElement>("[data-about-hero]")!;
    const chapters = gsap.utils.toArray<HTMLElement>("[data-ch]", sec);
    const heads = chapters.map((c) => c.querySelector<HTMLElement>("[data-drum]")!);
    const subs = chapters.map((c) => gsap.utils.toArray<HTMLElement>("[data-ch-sub]", c));
    const last = chapters.length - 1;
    const PIN = last * GAP + OUT;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    gsap.registerPlugin(ScrollTrigger);

    let lake: Lake | null = null;
    let dead = false;
    let current = 0;
    let switching: gsap.core.Timeline | null = null;
    let y = 0; // pinned scroll, in viewport heights

    let wakeOff = () => {};
    const wakeOn = (i: number) => {
      wakeOff();
      if (reduced || dead || i !== current) return;
      wakeOff = attachTextWake([heads[i], ...subs[i]]);
    };

    gsap.set(chapters.slice(1), { autoAlpha: 0 });
    if (!reduced) gsap.set([heads[0], ...subs[0]], { autoAlpha: 0 });
    // first entrance: once the page is uncovered (the transition curtain after a link; the splash
    // preloader only plays on the home page)
    whenUncovered(() =>
      gsap.delayedCall(0.3, () => {
        if (reduced || dead || current !== 0) return;
        drumIn(heads[0], 1, IN_DUR, IN_EASE).then(() => wakeOn(0));
        gsap.fromTo(subs[0], { autoAlpha: 0, y: 22 }, { autoAlpha: 1, y: 0, duration: 0.8, ease: "power3.out", delay: SUB_AT - IN_AT });
      }),
    );

    const go = (next: number) => {
      const prev = current;
      if (next === prev) return;
      current = next;
      switching?.progress(1).kill();
      wakeOff();
      wakeOff = () => {};
      const tl = gsap.timeline();
      switching = tl;
      if (reduced) {
        tl.to(chapters[prev], { autoAlpha: 0, duration: 0.25 }).fromTo(chapters[next], { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.35 });
        return;
      }
      tl.add(drumOut(heads[prev], 0.56), 0)
        .to(subs[prev], { autoAlpha: 0, y: -16, duration: 0.45, ease: "power2.in" }, 0)
        .set(chapters[prev], { autoAlpha: 0 })
        .set(chapters[next], { autoAlpha: 1 }, IN_AT)
        .add(() => void drumIn(heads[next], next > prev ? 1 : -1, IN_DUR, IN_EASE).then(() => wakeOn(next)), IN_AT)
        .fromTo(subs[next], { autoAlpha: 0, y: 22 }, { autoAlpha: 1, y: 0, duration: 0.8, ease: "power3.out", stagger: 0.1 }, SUB_AT)
        .set(subs[prev], { clearProps: "opacity,visibility,transform" });
    };

    // the scroll eases on to the screen it just entered (Lenis is created by SmoothScroll after
    // this effect, and is absent under reduced motion: then there is no stepping)
    let stepping = false;
    const snap = (i: number) => {
      const lenis = (window as unknown as { lenis?: Lenis }).lenis;
      if (!lenis || reduced) return;
      const vh = window.innerHeight, dist = Math.abs(i * GAP - y);
      stepping = true;
      lenis.scrollTo(pin.start + i * GAP * vh, {
        duration: gsap.utils.clamp(0.6, SNAP, (SNAP * dist) / (GAP / 2)),
        easing: (t: number) => Math.sin((t * Math.PI) / 2),
        lock: true,
        force: true,
        onComplete: () => (stepping = false),
      });
    };

    // one track for the whole way, the leaving included: the camera never stops with the scroll.
    // Created before the pin: a trigger made after it would be pushed down by its spacing.
    const track = ScrollTrigger.create({
      trigger: sec,
      start: "top top",
      end: () => `+=${window.innerHeight * (PIN + 1)}`,
      onUpdate: (self) => {
        y = self.progress * (PIN + 1);
        const zone = Math.min(last, Math.round(y / GAP));
        if (zone !== current) {
          go(zone);
          if (!stepping && y < PIN) snap(zone);
        }
        lake?.setView(y / GAP);
        const out = gsap.utils.clamp(0, 1, (y - last * GAP) / OUT);
        if (current === last && !switching?.isActive()) gsap.set(chapters[last], { opacity: 1 - out });
        lake?.setFade(gsap.utils.clamp(0, 1, (y - last * GAP - 0.3) / (PIN + 0.5 - last * GAP - 0.3))); // white before its edge shows
      },
    });
    const pin = ScrollTrigger.create({ trigger: sec, start: "top top", end: () => `+=${window.innerHeight * PIN}`, pin: true });

    const io = new IntersectionObserver(([e]) => lake?.setRunning(e.isIntersecting));
    import("./lake").then(({ createLake }) => {
      if (dead) return;
      lake = createLake(canvas, { reduced });
      lake?.setView(y / GAP);
      return lake?.ready;
    }).then(() => {
      if (dead || !lake) return;
      io.observe(sec);
      canvas.dataset.ready = "";
    }, () => {}); // no WebGL2 or the shader failed: the CSS sky stays
    const onResize = () => lake?.resize();
    window.addEventListener("resize", onResize);
    ScrollTrigger.refresh();

    return () => {
      dead = true;
      wakeOff();
      io.disconnect();
      pin.kill();
      track.kill();
      switching?.kill();
      window.removeEventListener("resize", onResize);
      lake?.destroy();
      gsap.set([...chapters, ...heads, ...subs.flat()], { clearProps: "all" });
    };
  }, []);

  return <canvas ref={canvasRef} className="ah-canvas" aria-hidden />;
}
