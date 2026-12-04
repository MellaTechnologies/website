"use client";

import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { CtaPills } from "./cta-pills";

// Different shades of the primary terracotta; `depth` = how far each curtain leans toward the cursor.
const curtains = [
  { left: "4%", w: "22%", c: "#e8926a", wave: "12s", glow: "7s", d: "0s", depth: 0.6 },
  { left: "20%", w: "16%", c: "#b5461c", wave: "9s", glow: "6s", d: "-3s", depth: 1 },
  { left: "34%", w: "26%", c: "#d0693a", wave: "14s", glow: "8s", d: "-6s", depth: 0.45 },
  { left: "52%", w: "18%", c: "#c85a2a", wave: "10s", glow: "5s", d: "-2s", depth: 0.85 },
  { left: "66%", w: "24%", c: "#e8926a", wave: "13s", glow: "7s", d: "-5s", depth: 0.55 },
  { left: "82%", w: "18%", c: "#b5461c", wave: "8s", glow: "6s", d: "-1s", depth: 0.95 },
];

/**
 * Closing CTA shell, with the section transition of digitalpanda.com ("Our latest thoughts" → footer
 * CTA): the section scrolls up as it is, but its content holds still on screen, at the spot where it
 * comes to rest, until the section is 7.8% of the screen past the top; the section's rising edge
 * uncovers it bottom-first (the section clips it), then it carries on with the section.
 * Right after the services list (lg up) the list also sinks under it, like the seasons on
 * des.obys.agency: it nearly holds still (its content moves down 90% of its height while the section
 * scrolls 100%), shrinks to 0.9 from its bottom edge and darkens to 30% ink (power4.out), scrubbed from
 * the end of the list's pin as the CTA's top comes up the screen.
 * Background: the aurora curtains behind a frosted glass pane; on fine pointers the curtains lean
 * toward the cursor and a warm glow follows it (touch keeps the slow CSS wave; reduced motion: still).
 */
export function CTARise({ children }: { children: React.ReactNode }) {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const sec = root.current!;
    const under = sec.parentElement!;
    const media = sec.querySelector<HTMLElement>("[data-cta-media]")!;
    const glow = sec.querySelector<HTMLElement>("[data-cta-glow]")!;
    const bands = [...sec.querySelectorAll<HTMLElement>("[data-cta-curtain]")];
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    gsap.registerPlugin(ScrollTrigger);

    // the services list right before (pinned at lg, so wrapped in its pin spacer)
    const services = () => {
      const p = under.previousElementSibling;
      return p?.matches("[data-svcx]") ? p : p?.querySelector(":scope > [data-svcx]");
    };

    const mm = gsap.matchMedia();
    let held: gsap.core.Tween | null = null;
    if (!reduced) {
      // digitalpanda.com: content (and the word pills round it) held at its resting spot on screen, released
      // 7.8% of the screen past the top. Measured there: sticky at top 60vh − 50vh, freed 70px past the top
      const hold = [sec.querySelector("[data-cta-hold]"), sec.querySelector(".cta-pills")];
      const R = () => window.innerHeight * 0.078;
      held = gsap.fromTo(
        hold,
        { y: () => -(window.innerHeight + R()) },
        {
          y: 0,
          ease: "none",
          scrollTrigger: { trigger: sec, start: "top bottom", end: () => `top top-=${R()}`, scrub: true, invalidateOnRefresh: true },
        },
      );
      mm.add("(min-width: 64rem)", () => {
        const svc = services();
        if (!svc) return;
        // des.obys.agency season stack: transforms go on the content, the pin owns the section's own
        const inner = svc.querySelector<HTMLElement>("[data-svcx-inner]")!;
        const shade = svc.querySelector<HTMLElement>("[data-svcx-shade]")!;
        sec.dataset.stack = "";
        const st = (start: string, end: string | (() => string)) =>
          ({ trigger: sec, start, end, scrub: true, invalidateOnRefresh: true }) as ScrollTrigger.Vars;
        // obys holds over the panel's height + 5rem (its header): spent before the panel reaches the
        // top there, after here (the pin is there). 5rem = 50px, 3.47vw from 1440px (10px/0.69vw root)
        const rem5 = () => `top top-=${Math.max(50, window.innerWidth * 0.0347)}`;
        gsap.fromTo(inner, { yPercent: 0 }, { yPercent: 90, ease: "none", scrollTrigger: st("top bottom", rem5) });
        // obys scales a content box that starts 4rem under its panel's top: measured, it starts once the
        // next panel has come up 18% of the screen
        gsap.fromTo(inner, { scale: 1 }, { scale: 0.9, transformOrigin: "50% 100%", ease: "none", scrollTrigger: st("top 82%", "top top") });
        gsap.fromTo(shade, { opacity: 0 }, { opacity: 0.3, ease: "power4.out", scrollTrigger: st("top bottom", "top top") });
        return () => delete sec.dataset.stack;
      });
    }

    let off = () => {};
    if (!reduced && window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
      sec.dataset.follow = ""; // stops the CSS wave: the cursor drives the curtains instead
      const gx = gsap.quickTo(glow, "x", { duration: 0.9, ease: "power3" });
      const gy = gsap.quickTo(glow, "y", { duration: 0.9, ease: "power3" });
      const lean = bands.map((b) => ({
        x: gsap.quickTo(b, "xPercent", { duration: 1.4, ease: "power3" }),
        skew: gsap.quickTo(b, "skewX", { duration: 1.4, ease: "power3" }),
        op: gsap.quickTo(b, "opacity", { duration: 0.8, ease: "power2" }),
        depth: Number(b.dataset.depth),
      }));
      const move = (e: PointerEvent) => {
        const r = media.getBoundingClientRect();
        const x = e.clientX - r.left, y = e.clientY - r.top, nx = (x / r.width) * 2 - 1;
        gx(x);
        gy(y);
        gsap.to(glow, { autoAlpha: 1, duration: 0.6, overwrite: "auto" });
        lean.forEach((l, i) => {
          const b = bands[i].getBoundingClientRect(), d = (b.left + b.width / 2 - e.clientX) / r.width;
          l.x(nx * 18 * l.depth);
          l.skew(nx * -9 * l.depth);
          l.op(0.5 + 0.45 * Math.exp(-(d * d) / 0.03)); // curtains near the cursor glow brighter
        });
      };
      const leave = () => {
        gsap.to(glow, { autoAlpha: 0, duration: 0.8, overwrite: "auto" });
        lean.forEach((l) => (l.x(0), l.skew(0), l.op(0.7)));
      };
      sec.addEventListener("pointermove", move);
      sec.addEventListener("pointerleave", leave);
      off = () => {
        sec.removeEventListener("pointermove", move);
        sec.removeEventListener("pointerleave", leave);
        delete sec.dataset.follow;
      };
    }

    return () => {
      off();
      mm.revert();
      held?.scrollTrigger?.kill();
      held?.revert();
      gsap.killTweensOf([glow, ...bands]);
      gsap.set([glow, ...bands], { clearProps: "all" });
    };
  }, []);

  return (
    // above the footer: the word pills may hang over the section's bottom edge onto it (.cta-rise)
    <div className="relative z-[1]">
      <section ref={root} className="cta-rise relative flex min-h-svh flex-col justify-center overflow-x-clip bg-[#fbeede] py-24">
        <div data-cta-media aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute inset-x-0 top-0 h-2/3 bg-[radial-gradient(120%_80%_at_50%_0%,rgb(181_70_28/0.3),transparent_70%)]" />
          {curtains.map((c, i) => (
            <div
              key={i}
              data-cta-curtain
              data-depth={c.depth}
              className="cta-curtain absolute -top-[25%] h-[150%] blur-2xl will-change-transform"
              style={{
                left: c.left,
                width: c.w,
                background: `linear-gradient(to bottom, ${c.c} 0%, ${c.c}80 35%, ${c.c}00 72%)`,
                animation: `auroraWave ${c.wave} ease-in-out ${c.d} infinite, auroraGlow ${c.glow} ease-in-out ${c.d} infinite`,
              }}
            />
          ))}
          {/* the warm glow that follows the cursor (fine pointers), under the glass */}
          <div data-cta-glow className="cta-glow" />
          <div className="cta-glass" />
        </div>
        <div aria-hidden className="cta-rim" />
        <CtaPills />
        {/* held by a scroll tween: its entrances go by where it really is on screen (data-on-screen) */}
        <div data-cta-hold data-on-screen className="relative">
          {children}
        </div>
      </section>
    </div>
  );
}
