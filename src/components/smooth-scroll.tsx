"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import Lenis from "lenis";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { rise as riseHeading } from "@/lib/rise";

/**
 * Lenis smooth scroll driven by GSAP's ticker, with gentle one-time reveals for
 * [data-reveal] elements and subtle parallax for [data-parallax]. Fully disabled
 * under prefers-reduced-motion, so content is always visible without JS or motion.
 */
export function SmoothScroll() {
  const pathname = usePathname();

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) return;

    gsap.registerPlugin(ScrollTrigger);

    const lenis = new Lenis({ duration: 1.1, smoothWheel: true });
    (window as unknown as { lenis?: Lenis }).lenis = lenis; // let the header scroll to top
    lenis.on("scroll", ScrollTrigger.update);
    const ticker = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(ticker);
    gsap.ticker.lagSmoothing(0);

    // Headings: letter rise (lib/rise.ts, rikoutaku.work), except the few with their own motion — the
    // hero's word drum, the pinned services list and the sideways How-we-work columns.
    const HEADS = "h1,h2,h3";
    const heads = gsap.utils
      .toArray<HTMLElement>(HEADS)
      .filter((h) => !h.closest("header,.pt,[data-drum],[aria-hidden='true']") && !h.matches(".svcx-name,.hww-name"));
    const unrise = heads.map(riseHeading);
    const watchers: IntersectionObserver[] = [];

    const ctx = gsap.context(() => {
      // Reveals — initial hidden state set in JS only, so no-JS keeps content visible.
      // clearProps hands opacity/transform back to CSS afterwards (hover reveals rely on it).
      const rise = { opacity: 1, y: 0, duration: 1.1, ease: "power3.out", clearProps: "opacity,transform" };
      const reveals = gsap.utils.toArray<HTMLElement>("[data-reveal]");
      // a block that holds a heading fades its other parts: the heading has its own letter rise
      const parts = (el: Element): Element[] =>
        [...el.children].flatMap((c) => (c.matches(HEADS) ? [] : c.querySelector(HEADS) ? parts(c) : [c]));
      reveals.forEach((el) => {
        const targets = el.matches(HEADS) ? [] : el.querySelector(HEADS) ? parts(el) : [el];
        if (!targets.length) return;
        gsap.set(targets, { opacity: 0, y: 28 });
        const show = () => gsap.to(targets, rise);
        // content held still by a scroll tween (the CTA) sits elsewhere than ScrollTrigger measures it:
        // go by where it really is on screen (clipped included), at the same 88% line
        if (el.closest("[data-on-screen]")) {
          const io = new IntersectionObserver(
            ([e]) => e.isIntersecting && (io.disconnect(), show()),
            { rootMargin: "0px 0px -12% 0px" },
          );
          io.observe(el);
          watchers.push(io);
          return;
        }
        ScrollTrigger.create({ trigger: el, start: "top 88%", once: true, onEnter: show });
      });

      // Text fade-up: every text block rises in slowly as it scrolls into view; blocks entering
      // together stagger. Skips headings (letter rise above), text that already has its own motion
      // (header, hero intro, CSS page-hero entrance, [data-reveal] blocks, self-animated cards,
      // aria-hidden duplicates), and nested matches so a <p> inside an <li> moves once, with its parent.
      const TEXT = "h4,h5,h6,p,li,blockquote,dt,dd,figcaption";
      const SKIP =
        "header,footer,[data-hero-scene],[data-about-hero],[data-contact],[data-svcx],[data-intro],[data-enter],[data-reveal],[data-hscroll],[data-svc-card],[data-port-card],[data-rise],[data-stack-item],[aria-hidden='true']";
      const texts = gsap.utils
        .toArray<HTMLElement>(TEXT)
        .filter((el) => !el.closest(SKIP) && !el.parentElement?.closest(TEXT));
      gsap.set(texts, { opacity: 0, y: 28 });
      ScrollTrigger.batch(texts, {
        start: "top 90%",
        once: true,
        onEnter: (batch) => gsap.to(batch, { ...rise, stagger: 0.12, overwrite: true }),
      });

      // Subtle parallax on marked backgrounds.
      gsap.utils.toArray<HTMLElement>("[data-parallax]").forEach((el) => {
        gsap.to(el, {
          yPercent: 12,
          ease: "none",
          scrollTrigger: { trigger: el, start: "top top", end: "bottom top", scrub: true },
        });
      });
    });

    ScrollTrigger.refresh();

    return () => {
      ctx.revert();
      unrise.forEach((f) => f());
      watchers.forEach((w) => w.disconnect());
      gsap.ticker.remove(ticker);
      (window as unknown as { lenis?: Lenis }).lenis = undefined;
      lenis.destroy();
    };
  }, [pathname]);

  return null;
}
