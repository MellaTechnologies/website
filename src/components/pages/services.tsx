import type { Metadata } from "next";
import { SolutionsGrid } from "@/components/solutions-grid";
// import { WorkCarousel } from "@/components/work-carousel"; // temporarily hidden — no projects yet
import { CTASection, PageHero, container, Eyebrow } from "@/components/ui";
import { appointmentHref, getDictionary } from "@/lib/dictionaries";
import { pageAlternates, type Lang } from "@/lib/i18n";

export function servicesMetadata(lang: Lang): Metadata {
  const t = getDictionary(lang).meta.services;
  return { title: t.title, description: t.description, alternates: pageAlternates(lang, "/services") };
}

export function ServicesPage({ lang }: { lang: Lang }) {
  const t = getDictionary(lang).services;
  return (
    <main>
      <PageHero eyebrow={t.eyebrow} title={t.title} lead={t.lead} />

      {/* Core services */}
      <section className="py-16 sm:py-20">
        <div className={container}>
          <Eyebrow>{t.sectionEyebrow}</Eyebrow>
          <h2 className="mb-10 max-w-2xl font-display text-[clamp(30px,4vw,44px)] leading-tight">{t.sectionTitle}</h2>
          <SolutionsGrid lang={lang} />
          <p className="mt-10 text-center text-muted">
            {t.notListed}{" "}
            <a href={appointmentHref(lang)} className="font-semibold text-accent underline-offset-4 hover-underline">
              {t.tellUs}
            </a>
          </p>
        </div>
      </section>

      {/* Selected work */}
      {/* Hidden until there are real projects. Restore by uncommenting this and the import above. */}
      {/* <WorkCarousel lang={lang} /> */}

      <CTASection lang={lang} />
    </main>
  );
}
