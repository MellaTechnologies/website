"use client";

import { useEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { createSplashReveal } from "./splash-reveal";

// Plays once per fresh visit: not on in-app navigation, nor on a reload (html[data-reload], layout.tsx).
let hasPlayed = false;

// "Page uncovered" signal for entrance animations (HeroIntro) that must wait for the splash.
let revealed = false;
const waiters: (() => void)[] = [];
const reveal = () => {
  revealed = true;
  waiters.splice(0).forEach((f) => f());
};
export const preloaderRevealed = () => revealed;
/** Runs cb once the preloader has uncovered the page — immediately if it already has. */
export function onPreloaderReveal(cb: () => void) {
  if (revealed) cb();
  else waiters.push(cb);
  return () => {
    const i = waiters.indexOf(cb);
    if (i >= 0) waiters.splice(i, 1);
  };
}

/**
 * Splash after ameen-abdullah.dev's loader (.reanimate/ameen/spec.md): a sphere on the accent colour
 * and a pill counting 0→100 with its ring filling. Then the pill blurs away, the sphere follows, and
 * a hole with swirling edges spreads out from the middle to uncover the hero (splash-reveal.ts).
 */
export function Preloader() {
  const [done, setDone] = useState(() => hasPlayed);
  const rootRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLCanvasElement>(null);
  const fgRef = useRef<HTMLDivElement>(null);
  const pillRef = useRef<HTMLDivElement>(null);
  const numRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (hasPlayed || document.documentElement.hasAttribute("data-reload")) {
      hasPlayed = true; // a reload's splash stays in the DOM, hidden by CSS
      reveal();
      return;
    }
    hasPlayed = true;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const html = document.documentElement;
    html.style.overflow = "hidden";
    const root = rootRef.current!, fg = fgRef.current!, pill = pillRef.current!, num = numRef.current!;
    const accent = getComputedStyle(html).getPropertyValue("--color-accent").trim() || "#b5461c";
    const sheet = reduce ? null : createSplashReveal(sheetRef.current!, accent);
    if (sheet) root.dataset.gl = ""; // the canvas paints the accent from here on
    const blur = (px: number) => (reduce ? "blur(0px)" : `blur(${px}px)`);
    const rem = window.innerWidth / 3840; // their rem; blur(20rem)

    const n = { v: 0 };
    const paint = () => {
      const v = Math.round(n.v);
      num.textContent = String(v);
      pill.style.setProperty("--pl-p", `${v}%`);
      pill.style.setProperty("--pl-a", `${v * 3.6}deg`);
      pill.style.setProperty("--pl-glow", Math.min(0.9, 0.25 + v / 150).toFixed(3));
    };
    const finish = () => {
      sheet?.destroy();
      setDone(true);
      html.style.overflow = "";
    };
    const tl = gsap
      .timeline()
      .to(n, { v: 100, duration: reduce ? 0.6 : 1.4, ease: "power1.inOut", onUpdate: paint })
      .to(pill, { opacity: 0, filter: blur(20 * rem), duration: 0.5, ease: "power2.inOut" }, "+=0.25")
      .add(reveal)
      .set(root, { pointerEvents: "none" });
    if (sheet) {
      // theirs on "enter": the loader layer blurs out (0.8s) while the hole opens (progress 0→4, 3s)
      tl.to(fg, { opacity: 0, filter: blur(20 * rem), duration: 0.8, ease: "power2.inOut" }).add(
        () => void sheet.play(3, gsap.parseEase("power2.inOut")).then(finish),
        "<",
      );
    } else {
      tl.to(root, { opacity: 0, filter: blur(20 * rem), duration: reduce ? 0.5 : 0.8, ease: "power2.inOut", onComplete: finish });
    }

    return () => {
      if (tl.progress() < 1) hasPlayed = false; // cut short (StrictMode's dev remount): play again
      tl.kill();
      sheet?.destroy();
      html.style.overflow = "";
    };
  }, []);

  if (done) return null;

  return (
    <div ref={rootRef} className="pl" aria-hidden>
      <canvas ref={sheetRef} className="pl-sheet" />
      <div ref={fgRef} className="pl-fg">
        <div className="pl-sphere" />
        <div ref={pillRef} className="pl-pill">
          <span ref={numRef}>0</span>
        </div>
      </div>
    </div>
  );
}
