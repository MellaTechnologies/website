"use client";

import { container } from "./ui";
import { T } from "@/lib/i18n";

/**
 * Why Mella: one statement on terracotta; its letters rise in like every heading (lib/rise.ts, run
 * by SmoothScroll), and again each time the mouse comes into the section ([data-rise-replay]). The
 * cursor trail turns light here ([data-wake-invert]).
 */
export function WhyMella() {
  return (
    <section
      aria-labelledby="why-teaser"
      data-wake-invert
      data-rise-replay
      className="relative flex min-h-screen flex-col justify-center overflow-hidden bg-accent text-onaccent"
    >
      <div className={container}>
        <h2 id="why-teaser" className="max-w-[19em] font-display text-[clamp(30px,3.9vw,58px)] leading-[1.15]">
          <T
            en="We don't just build systems and leave you to figure out the rest. We listen, build around the way you work, and grow with your business."
            am="ሥርዓቶችን ገንብተን ቀሪውን ለእርስዎ ትተን አንሄድም። እናዳምጣለን፣ በሥራ ዘይቤዎ ዙሪያ እንገነባለን፣ ከንግድዎም ጋር አብረን እናድጋለን።"
          />
        </h2>
      </div>
    </section>
  );
}
