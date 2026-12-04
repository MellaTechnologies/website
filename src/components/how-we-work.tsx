"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { T, type Dict } from "@/lib/i18n";

export type Pillar = { title: Dict; img: string; body: Dict };

/**
 * "How we work" as a pinned horizontal strip: an intro panel, then one tall column per pillar.
 * Vertical scroll drives the strip 1:1 (Lenis smooths it); heading and copy rise in line by
 * line; hovering a column fades in its image, flips the text to cream and pops an arrow button.
 * Without JS, or with reduced motion, the strip is a plain horizontally scrollable row
 * (stacked on phones). Hover styles live in globals.css (.hww-*).
 */
export function HowWeWork({ pillars }: { pillars: Pillar[] }) {
  const root = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap.registerPlugin(ScrollTrigger, SplitText);
    const sec = root.current!;
    const splits: SplitText[] = [];

    const ctx = gsap.context(() => {
      // Line reveal. Split at reveal time (so the language on screen is the one measured) and
      // revert afterwards, so a later language switch re-flows normally.
      gsap.utils.toArray<HTMLElement>("[data-hww-lines]", sec).forEach((el) => {
        gsap.set(el, { autoAlpha: 0 });
        ScrollTrigger.create({
          trigger: el,
          start: "top 95%", // the copy sits low in the pinned intro panel and only moves sideways once pinned
          once: true,
          onEnter: () => {
            const visible = [...el.children].find((c) => (c as HTMLElement).offsetParent !== null) ?? el;
            const split = SplitText.create(visible, { type: "lines", mask: "lines" });
            splits.push(split);
            gsap.set(el, { autoAlpha: 1 });
            gsap.from(split.lines, {
              yPercent: 110,
              duration: 0.85,
              stagger: 0.06,
              ease: "power2.out", // = cubic-bezier(0.215, 0.61, 0.355, 1)
              onComplete: () => split.revert(),
            });
          },
        });
      });
    }, sec);

    // Pin + horizontal scrub only where the strip is laid out horizontally.
    const mm = gsap.matchMedia();
    mm.add("(min-width: 48rem)", () => {
      const tr = track.current!;
      const travel = () => tr.scrollWidth - window.innerWidth;
      sec.dataset.pinned = "";
      gsap.to(tr, {
        x: () => -travel(),
        ease: "none",
        scrollTrigger: {
          trigger: sec,
          start: "top top",
          end: () => `+=${travel()}`, // 1px of scroll moves the strip 1px
          pin: true,
          scrub: true,
          invalidateOnRefresh: true,
        },
      });
      return () => delete sec.dataset.pinned;
    });

    ScrollTrigger.refresh(); // the pin adds height: re-measure triggers further down the page

    return () => {
      mm.revert();
      ctx.revert();
      splits.forEach((s) => s.revert());
    };
  }, []);

  return (
    <section ref={root} aria-labelledby="pillars-title" className="hww" data-hscroll>
      <div ref={track} className="hww-track">
        <div className="hww-intro">
          <div className="hww-head">
            <h2 id="pillars-title" className="hww-title">
              <T en="Anything done by hand can be done better digitally" am="በእጅ የሚሠራ ማንኛውም ነገር በዲጂታል በተሻለ ሊሠራ ይችላል" />
            </h2>
          </div>
          <div className="hww-aside">
            <p className="hww-desc" data-hww-lines>
              <T
                en="We sit with you first. We learn how your business really runs, then digitize one process at a time or everything at once — whatever fits you."
                am="መጀመሪያ ከእርስዎ ጋር እንቀመጣለን። ንግድዎ በትክክል እንዴት እንደሚሠራ እንማራለን፣ ከዚያም አንድ ሂደት በአንድ ጊዜ ወይም ሁሉንም በአንድ ላይ ዲጂታል እናደርጋለን — የሚስማማዎትን።"
              />
            </p>
          </div>
        </div>

        <ul className="hww-list">
          {pillars.map((p, i) => (
            <li key={p.img} className="hww-col">
              <div className="hww-item">
                <div className="hww-bg" aria-hidden>
                  <Image src={p.img} alt="" fill sizes="(min-width: 768px) 32vw, 100vw" className="hww-img" />
                </div>
                <div className="hww-inner">
                  <span className="hww-count" aria-hidden>
                    {i + 1}
                  </span>
                  <h3 className="hww-name">
                    <T en={p.title.en} am={p.title.am} />
                  </h3>
                  <div className="hww-foot">
                    <p className="hww-text">
                      <T en={p.body.en} am={p.body.am} />
                    </p>
                  </div>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
