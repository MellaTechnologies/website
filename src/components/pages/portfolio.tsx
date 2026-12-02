import type { Metadata } from "next";
import { CTASection, PageHero, container } from "@/components/ui";
import { PortfolioGrid } from "@/components/portfolio-grid";
import { getDictionary } from "@/lib/dictionaries";
import { pageAlternates, type Lang } from "@/lib/i18n";

export function portfolioMetadata(lang: Lang): Metadata {
  const t = getDictionary(lang).meta.portfolio;
  return { title: t.title, description: t.description, alternates: pageAlternates(lang, "/portfolio") };
}

export function PortfolioPage({ lang }: { lang: Lang }) {
  const t = getDictionary(lang).portfolio;
  return (
    <main>
      <PageHero eyebrow={t.eyebrow} title={t.title} lead={t.lead} />

      <section className="py-16 sm:py-20">
        <div className={container}>
          <PortfolioGrid lang={lang} />
          <p className="mt-10 text-center text-sm text-muted/80">{t.disclaimer}</p>
        </div>
      </section>

      <CTASection lang={lang} title={t.ctaTitle} />
    </main>
  );
}
