"use client";

import { useRef } from "react";
import { container } from "./ui";
import { getDictionary } from "@/lib/dictionaries";
import type { Lang } from "@/lib/i18n";

function Content({ lang, eyebrow, withId }: { lang: Lang; eyebrow: string; withId?: boolean }) {
  const t = getDictionary(lang).why;
  return (
    <div className={container}>
      <p className={`mb-4 text-[13px] font-semibold uppercase tracking-[0.16em] ${eyebrow}`}>{t.eyebrow}</p>
      <h2
        {...(withId ? { id: "why-teaser" } : {})}
        className="max-w-3xl font-display text-[clamp(32px,5vw,56px)] leading-[1.04]"
      >
        {t.title}
      </h2>
      <p
        {...(withId ? { "data-reveal": "" } : {})}
        className="mt-6 max-w-3xl text-[clamp(18px,2.4vw,26px)] leading-relaxed"
      >
        {t.body}
      </p>
    </div>
  );
}

export function WhyMella({ lang }: { lang: Lang }) {
  const section = useRef<HTMLElement>(null);
  const overlay = useRef<HTMLDivElement>(null);

  const move = (e: React.PointerEvent) => {
    const sec = section.current;
    const ov = overlay.current;
    if (!sec || !ov) return;
    const r = sec.getBoundingClientRect();
    ov.style.setProperty("--x", `${e.clientX - r.left}px`);
    ov.style.setProperty("--y", `${e.clientY - r.top}px`);
  };
  const leave = () => overlay.current?.style.setProperty("--x", "-9999px");

  return (
    <section
      ref={section}
      aria-labelledby="why-teaser"
      onPointerMove={move}
      onPointerLeave={leave}
      className="relative flex min-h-screen flex-col justify-center overflow-hidden bg-accent text-white"
    >
      <Content lang={lang} eyebrow="opacity-80" withId />

      {/* Inverted duplicate, revealed inside the cursor circle. */}
      <div
        ref={overlay}
        aria-hidden
        className="why-spotlight pointer-events-none absolute inset-0 flex flex-col justify-center bg-paper text-accent"
      >
        <Content lang={lang} eyebrow="opacity-70" />
      </div>
    </section>
  );
}
