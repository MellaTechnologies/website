"use client";

import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { whenUncovered } from "../page-transition";
import { drumIn, drumOut } from "../hero-scene/drum";
import { attachTextWake } from "../hero-scene/text-wake";
import type { Sunset } from "./sunset";

/**
 * Drives the contact stage (markup in contact/page.tsx, [data-contact]): the sunset lake behind
 * (sunset.ts), and the headline ([data-drum]) moving like the home hero's: it swings in once the
 * page is uncovered, tips out as you scroll away and swings back in when you return; at rest the
 * cursor's wake pushes its letters (text-wake.ts). Without JS the CSS sunset and plain text show.
 */
export function ContactScene() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current!;
    const sec = canvas.closest<HTMLElement>("[data-contact]")!;
    const head = sec.querySelector<HTMLElement>("[data-drum]")!;
    const sub = sec.querySelector<HTMLElement>("[data-contact-sub]")!;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const html = document.documentElement;
    gsap.registerPlugin(ScrollTrigger);

    let dead = false, shown = false, moving: gsap.core.Tween | null = null, wakeOff = () => {};
    const settle = () => {
      if (!dead && !reduced) wakeOff = attachTextWake([head, sub]);
    };
    const swing = (dir: number) => {
      wakeOff();
      moving?.progress(1).kill();
      moving = drumIn(head, dir);
      moving.then(settle);
    };

    if (!reduced) gsap.set([head, sub], { autoAlpha: 0 });
    // enter once the page is uncovered and the lake is up (so it lands on the lake, not the CSS fallback)
    const enter = () =>
      gsap.delayedCall(0.3, () => {
        if (dead || reduced) return;
        shown = true;
        swing(1);
        gsap.fromTo(sub, { autoAlpha: 0, y: 22 }, { autoAlpha: 1, y: 0, duration: 0.8, ease: "power3.out", delay: 0.4 });
      });

    // scrolling the stage away tips the headline out; coming back swings it in from the other side
    const st = reduced
      ? null
      : ScrollTrigger.create({
          trigger: sec,
          start: "top top",
          end: "45% top",
          onLeave: () => {
            if (!shown) return;
            wakeOff();
            moving?.progress(1).kill();
            moving = drumOut(head);
          },
          onEnterBack: () => shown && swing(-1),
        });

    let scene: Sunset | null = null;
    let lakeUp = () => {};
    const lakeReady = new Promise<void>((r) => {
      lakeUp = r;
      setTimeout(r, 1500); // never wait longer than this
    });
    whenUncovered(() => void lakeReady.then(enter));
    const io = new IntersectionObserver(([e]) => {
      scene?.setRunning(e.isIntersecting);
      html.dataset.heroWake = e.isIntersecting && !reduced ? "on" : ""; // the site-wide trail stands aside (cursor-wake.tsx)
    });
    import("./sunset").then(({ createSunset }) => {
      if (dead) return;
      scene = createSunset(canvas, { reduced });
      return scene.ready;
    }).then(() => {
      if (dead || !scene) return;
      io.observe(sec);
      canvas.dataset.ready = "";
      lakeUp();
    }, lakeUp); // no WebGL: the CSS sunset stays
    const onResize = () => scene?.resize();
    window.addEventListener("resize", onResize);

    return () => {
      dead = true;
      wakeOff();
      moving?.kill();
      st?.kill();
      io.disconnect();
      html.dataset.heroWake = "";
      window.removeEventListener("resize", onResize);
      scene?.destroy();
      gsap.set([head, sub], { clearProps: "all" });
    };
  }, []);

  return <canvas ref={canvasRef} className="pc-canvas" aria-hidden />;
}
