import type { Metadata } from "next";
import { CTASection, PageHero, container } from "@/components/ui";
import { getDictionary } from "@/lib/dictionaries";
import { pageAlternates, type Lang } from "@/lib/i18n";

export function aboutMetadata(lang: Lang): Metadata {
  const t = getDictionary(lang).meta.about;
  return { title: t.title, description: t.description, alternates: pageAlternates(lang, "/about") };
}

export function AboutPage({ lang }: { lang: Lang }) {
  const t = getDictionary(lang).about;
  return (
    <main>
      <PageHero eyebrow={t.eyebrow} title={t.title} lead={t.lead} />

      {/* Story */}
      <section className="py-16 sm:py-20">
        <div className={`${container} max-w-3xl`} data-reveal>
          <h2 className="font-display text-[clamp(26px,3.5vw,38px)] leading-tight">{t.missionTitle}</h2>
          {t.mission.map((p) => (
            <p key={p} className="mt-4 text-[17px] leading-relaxed text-muted">
              {p}
            </p>
          ))}
        </div>
      </section>

      {/* Who we are */}
      <section className="border-y border-line bg-sand py-16 sm:py-20">
        <div className={`${container} grid gap-10 md:grid-cols-[1fr_2fr]`} data-reveal>
          <h2 className="font-display text-[clamp(26px,3.5vw,38px)] leading-tight">{t.whoTitle}</h2>
          <div className="grid gap-x-10 gap-y-6 text-[17px] leading-relaxed text-muted sm:grid-cols-2">
            {t.who.map((p) => (
              <p key={p}>{p}</p>
            ))}
          </div>
        </div>
      </section>

      <CTASection lang={lang} title={t.ctaTitle} />
    </main>
  );
}
