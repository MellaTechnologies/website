"use client";

import { useLayoutEffect } from "react";
import { gsap } from "gsap";
import { onPreloaderReveal, preloaderRevealed } from "./preloader";

/**
 * Home hero entrance, each group from its own side at its own pace:
 *   [data-intro="top"]        header chrome drops from above (only on a full load, when the
 *                             preloader is uncovering the whole page — otherwise it never left)
 *   [data-intro="left"]       headline, then body copy, sweep in from the left
 *   [data-intro="bottom"] > * CTAs rise from below, last and quickest
 * Hidden states are set by GSAP in a layout effect (before paint), so without JS everything
 * is simply visible. Reduced motion keeps the same sequence as an opacity-only fade.
 */
export function HeroIntro() {
  useLayoutEffect(() => {
    const m = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 1;
    const fullLoad = !preloaderRevealed();
    const t0 = fullLoad ? 0.25 : 0; // let the splash background mostly clear first

    let off = () => {};
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        paused: true,
        defaults: { ease: "power3.out", clearProps: "transform,opacity" },
      });
      if (fullLoad) {
        tl.from("[data-intro='top']", { y: -36 * m, opacity: 0, duration: 0.8, stagger: 0.08 }, t0);
      }
      const [title, ...rest] = gsap.utils.toArray<HTMLElement>("[data-intro='left']");
      if (title) tl.from(title, { x: -96 * m, opacity: 0, duration: 1.3, ease: "expo.out" }, t0 + 0.15);
      if (rest.length) tl.from(rest, { x: -56 * m, opacity: 0, duration: 1, ease: "expo.out" }, t0 + 0.32);
      tl.from("[data-intro='bottom'] > *", { y: 40 * m, opacity: 0, duration: 0.7, stagger: 0.1 }, t0 + 0.55);
      off = onPreloaderReveal(() => tl.play());
    });

    return () => {
      off();
      ctx.revert();
    };
  }, []);

  return null;
}
