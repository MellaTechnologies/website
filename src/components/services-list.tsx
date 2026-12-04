"use client";

import { useEffect, useId, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { T } from "@/lib/i18n";
import { services } from "./solutions-grid";

/**
 * Services list (after iventions.com/projects "Not just events. Immersive dimensions."):
 * - the section slides up over the one before, its content travelling at 2/3 speed so the heading
 *   comes out from under the leading edge;
 * - from lg up the section then pins: heading, lead and description hold still while only the list
 *   slides up through a reading line in the middle of the list area. The service on the line turns
 *   ink (colour 1.2s ease-out-quart), the others stay at 20%; its description (right, revealed
 *   line by line) sits centred on that line.
 * Below lg there is no pin or line: every service shows with its description underneath.
 * When the CTA follows, it stacks over this section once the pin ends (cta-rise.tsx).
 */
const EASE = "cubic-bezier(0.165, 0.84, 0.44, 1)";
const PER_ROW = 0.3; // scroll per service while pinned, in viewport heights

export function ServicesList() {
  const root = useRef<HTMLElement>(null);
  const id = useId();

  useEffect(() => {
    const sec = root.current!;
    const inner = sec.querySelector<HTMLElement>("[data-svcx-inner]")!;
    const area = sec.querySelector<HTMLElement>("[data-svcx-list]")!;
    const ul = sec.querySelector<HTMLElement>("[data-svcx-ul]")!;
    const bar = sec.querySelector<HTMLElement>("[data-svcx-bar]")!;
    const rows = [...sec.querySelectorAll<HTMLElement>("[data-svcx-row]")];
    const descs = [...sec.querySelectorAll<HTMLElement>("[data-svcx-desc]")];
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    gsap.registerPlugin(ScrollTrigger, SplitText);

    let active = -1;
    let split: SplitText | null = null;
    const show = (i: number) => {
      if (i === active) return;
      active = i;
      rows.forEach((r, k) => r.toggleAttribute("data-active", k === i));
      split?.revert();
      split = null;
      // fade out every other description, not just the last one: a fast scroll switches several
      // times inside one fade, and a fade left half-way would sit under the next text as a ghost
      const el = descs[i];
      gsap.to(
        descs.filter((d) => d !== el),
        { autoAlpha: 0, duration: reduced ? 0.2 : 0.4, ease: "power2.out", overwrite: true },
      );
      gsap.set(el, { autoAlpha: 1, overwrite: true });
      if (reduced) return void gsap.from(el, { autoAlpha: 0, duration: 0.3 });
      // the visible language's text, split into masked lines that rise in one after another
      const target = [...el.children].find((c) => (c as HTMLElement).offsetParent !== null) ?? el;
      const s = SplitText.create(target, { type: "lines", mask: "lines" });
      split = s;
      gsap.from(s.lines, {
        yPercent: 100,
        duration: 0.8,
        ease: "power3.out",
        stagger: 0.07,
        delay: 0.25,
        onComplete: () => {
          s.revert();
          if (split === s) split = null;
        },
      });
    };

    // the row under the reading line's centre (last when the line is below the list)
    const pick = () => {
      const b = bar.getBoundingClientRect(), y = b.top + b.height / 2;
      let i = rows.findIndex((r) => r.getBoundingClientRect().bottom > y);
      if (i < 0) i = rows.length - 1;
      show(i);
    };
    gsap.set(descs, { autoAlpha: 0 });

    const mm = gsap.matchMedia();
    mm.add("(min-width: 64rem)", () => {
      // list offset that puts row r's centre on the line (the middle of the list area)
      const onLine = (r: HTMLElement) => area.clientHeight / 2 - (r.offsetTop + r.offsetHeight / 2);
      gsap.fromTo(
        ul,
        { y: () => onLine(rows[0]) },
        {
          y: () => onLine(rows[rows.length - 1]),
          ease: "none",
          scrollTrigger: {
            trigger: sec,
            start: "top top",
            end: () => `+=${(rows.length - 1) * PER_ROW * window.innerHeight}`,
            pin: true,
            scrub: true,
            invalidateOnRefresh: true,
            onUpdate: pick,
            onRefresh: pick,
          },
        },
      );
      return () => {
        active = -1;
        rows.forEach((r) => r.removeAttribute("data-active"));
      };
    });

    const parallax = reduced
      ? null
      : gsap.fromTo(
          inner,
          { y: () => -(window.innerHeight + Math.max(0, sec.offsetHeight - window.innerHeight) / 2) / 3 },
          {
            y: 0,
            ease: "none",
            scrollTrigger: { trigger: sec, start: "top bottom", end: "center center", scrub: true, invalidateOnRefresh: true },
          },
        );

    return () => {
      mm.revert();
      parallax?.scrollTrigger?.kill();
      parallax?.kill();
      split?.revert();
      gsap.killTweensOf(descs);
      gsap.set([inner, ...descs], { clearProps: "all" });
    };
  }, []);

  return (
    <section ref={root} aria-labelledby={id} data-svcx className="relative overflow-clip bg-sand lg:h-svh">
      <div
        data-svcx-inner
        className="px-[max(20px,1.7vw)] pb-[clamp(96px,14vw,200px)] pt-[clamp(120px,16.7vw,240px)] lg:flex lg:h-full lg:flex-col lg:pb-[5svh] lg:pt-[clamp(96px,14svh,170px)]"
      >
        <h2
          id={id}
          className="font-display text-[clamp(44px,8.3vw,120px)] leading-[0.92] tracking-[-0.02em] lg:text-[length:clamp(44px,min(8.3vw,13svh),120px)]"
        >
          <span className="block">
            <T en="Not just software." am="ሶፍትዌር ብቻ አይደለም።" />
          </span>
          <span className="block">
            <T en="Systems that fit you." am="ለእርስዎ የሚስማሙ ሥርዓቶች።" />
          </span>
        </h2>
        <p className="mt-8 max-w-[566px] text-[18px] leading-[1.4] lg:ml-[41.1%]">
          <T
            en="From the first conversation to long after launch, we build, set up and look after the systems your business runs on."
            am="ከመጀመሪያው ውይይት እስከ ከተጀመረ በኋላ ድረስ፣ ንግድዎ የሚሠራባቸውን ሥርዓቶች እንገነባለን፣ እናዘጋጃለን፣ እንንከባከባለን።"
          />
        </p>

        {/* lg: a window the list slides through; the edges fade so rows enter and leave softly */}
        <div
          data-svcx-list
          className="relative mt-[clamp(56px,6.3vw,90px)] lg:mt-[clamp(24px,4svh,56px)] lg:min-h-0 lg:flex-1 lg:overflow-hidden lg:[mask-image:linear-gradient(transparent,#000_18%,#000_82%,transparent)]"
        >
          {/* the reading line, mid-window; the description centres on it */}
          <div data-svcx-bar aria-hidden className="absolute inset-x-0 top-1/2 z-0 hidden h-9 -translate-y-1/2 lg:block">
            <div className="absolute right-0 top-1/2 w-[min(240px,17%)]">
              {services.map((s) => (
                <p key={s.name.en} data-svcx-desc className="absolute inset-x-0 top-0 -translate-y-1/2 text-[13px] leading-[1.35]">
                  <T en={s.body.en} am={s.body.am} />
                </p>
              ))}
            </div>
          </div>
          <ul data-svcx-ul className="relative lg:ml-[41.1%] lg:w-[38%]">
            {services.map((s) => (
              <li key={s.name.en} data-svcx-row className="py-2.5 max-lg:border-t max-lg:border-line max-lg:py-5">
                <h3 className="svcx-name font-display text-[clamp(28px,2.5vw,36px)] leading-[1.2]" style={{ transitionTimingFunction: EASE }}>
                  <T en={s.name.en} am={s.name.am} />
                </h3>
                {/* read by screen readers everywhere; shown under the name below lg */}
                <p className="mt-2 max-w-[46ch] text-[15px] leading-relaxed text-muted lg:sr-only">
                  <T en={s.body.en} am={s.body.am} />
                </p>
              </li>
            ))}
          </ul>
        </div>
      </div>
      {/* darkens the section while the CTA stacks over it (cta-rise.tsx) */}
      <div data-svcx-shade aria-hidden className="pointer-events-none absolute inset-0 bg-ink opacity-0" />
    </section>
  );
}
