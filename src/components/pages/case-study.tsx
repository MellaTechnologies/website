import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { caseStudies } from "@/lib/site";
import { getDictionary } from "@/lib/dictionaries";
import { localizePath, pageAlternates, type Lang } from "@/lib/i18n";
import { CTASection, container, Eyebrow, heroSky, SkyArt } from "@/components/ui";

export type CaseStudyParams = { params: Promise<{ slug: string }> };

export function caseStudyParams() {
  return caseStudies.map((c) => ({ slug: c.slug }));
}

function getStudy(lang: Lang, slug: string) {
  return getDictionary(lang).caseStudies.find((c) => c.slug === slug);
}

export async function caseStudyMetadata(lang: Lang, { params }: CaseStudyParams): Promise<Metadata> {
  const { slug } = await params;
  const t = getDictionary(lang).caseStudy;
  const c = getStudy(lang, slug);
  if (!c) return { title: t.fallbackTitle };
  return {
    title: t.metaTitle(c.client),
    description: c.solution,
    alternates: pageAlternates(lang, `/portfolio/${c.slug}`),
  };
}

/** Image frame — real image when we have one, warm brand panel otherwise (no generated art yet). */
function Frame({ image, className = "" }: { image?: string; className?: string }) {
  return (
    <div className={`relative overflow-hidden rounded-[22px] border border-line ${className}`}>
      {image ? (
        <Image src={image} alt="" fill sizes="(max-width: 1024px) 100vw, 900px" className="object-cover" />
      ) : (
        <div className="absolute inset-0 bg-[linear-gradient(135deg,#f4ecdd,#e8926a_55%,#b5461c)]" />
      )}
    </div>
  );
}

/** Bullet list where each item is "Lead — detail"; the lead renders bold. */
function Points({ items }: { items: readonly string[] }) {
  return (
    <ul className="mt-6 space-y-4">
      {items.map((p) => {
        const [lead, ...rest] = p.split(" — ");
        return (
          <li key={lead} className="flex gap-3 text-lg leading-relaxed text-muted">
            <span aria-hidden className="mt-[0.6rem] size-1.5 shrink-0 rounded-full bg-accent" />
            <span>
              <span className="font-semibold text-ink">{lead}</span>
              {rest.length ? ` — ${rest.join(" — ")}` : ""}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

export async function CaseStudyPage({ lang, params }: { lang: Lang } & CaseStudyParams) {
  const { slug } = await params;
  const d = getDictionary(lang);
  const t = d.caseStudy;
  const c = getStudy(lang, slug);
  if (!c) notFound();

  const more = d.caseStudies.filter((s) => s.slug !== c.slug).slice(0, 2);

  return (
    <main>
      {/* Hero */}
      <section className={`relative overflow-hidden ${heroSky} pt-32 pb-14 sm:pt-36`}>
        <SkyArt priority />
        <div className={`${container} relative`} data-enter>
          <div style={{ "--d": "0s" } as React.CSSProperties}>
            <Link
              href={localizePath(lang, "/portfolio")}
              className="mb-6 inline-flex items-center gap-1.5 text-sm font-semibold text-accent underline-offset-4 hover-underline"
            >
              <ArrowLeft className="size-4" aria-hidden /> {t.allWork}
            </Link>
          </div>
          <div style={{ "--d": "0.06s" } as React.CSSProperties}>
            <Eyebrow>{c.industry}</Eyebrow>
          </div>
          <h1
            style={{ "--d": "0.12s" } as React.CSSProperties}
            className="max-w-3xl font-display text-[clamp(36px,6vw,60px)] leading-[1.05]"
          >
            {c.client}
          </h1>
          <p style={{ "--d": "0.18s" } as React.CSSProperties} className="mt-5 max-w-2xl text-lg leading-relaxed text-muted">
            {c.solution}
          </p>
        </div>
      </section>

      {/* Hero image */}
      <section className="pb-14">
        <div className={container}>
          <Frame image={c.image} className="aspect-[16/9]" />
          <div className="mt-8 max-w-3xl space-y-4 text-lg leading-relaxed text-ink/90 sm:text-xl" data-reveal>
            <p>{t.intro(c)}</p>
            <p>{t.approach(c)}</p>
          </div>
        </div>
      </section>

      {/* Challenge + solution */}
      <section className="py-16 sm:py-20">
        <div className={`${container} grid gap-12 md:grid-cols-2`} data-reveal>
          <div>
            <h2 className="font-display text-[clamp(24px,3.2vw,34px)] leading-tight">{t.challenge}</h2>
            <p className="mt-4 text-lg leading-relaxed text-muted">{c.challenge}</p>
            <Points items={c.challengePoints} />
          </div>
          <div>
            <h2 className="font-display text-[clamp(24px,3.2vw,34px)] leading-tight">{t.solution}</h2>
            <p className="mt-4 text-lg leading-relaxed text-muted">{c.solution}</p>
          </div>
        </div>
      </section>

      {/* Solution features — hover a row to reveal its description */}
      <section className="border-t border-line py-16 sm:py-20">
        <div className={`${container} grid gap-10 md:grid-cols-[1fr_1.3fr]`} data-reveal>
          <h2 className="font-display text-[clamp(26px,3.6vw,40px)] leading-tight">{t.features}</h2>
          <ul className="border-b border-line">
            {c.solutionPoints.map((p) => {
              const [name, ...rest] = p.split(" — ");
              return (
                <li key={name} className="feat-row border-t border-line py-5">
                  <div className="flex items-start gap-4">
                    <span aria-hidden className="mt-[0.7rem] size-2 shrink-0 bg-accent" />
                    <div>
                      <p className="feat-name text-xl font-medium text-ink sm:text-2xl">{name}</p>
                      <div className="feat-desc">
                        <p className="mt-1.5 max-w-md leading-relaxed text-muted">{rest.join(" — ")}</p>
                      </div>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      {/* More case studies */}
      <section className="border-t border-line py-16 sm:py-20">
        <div className={container}>
          <h2 className="font-display text-[clamp(22px,3vw,32px)] leading-tight" data-reveal>
            {t.moreWork}
          </h2>
          <ul className="mt-8 grid gap-6 md:grid-cols-2" data-reveal>
            {more.map((m) => (
              <li key={m.slug}>
                <Link href={localizePath(lang, `/portfolio/${m.slug}`)} className="group block">
                  <Frame image={m.image} className="aspect-[16/10]" />
                  <div className="mt-3 flex items-center justify-between gap-4">
                    <div>
                      <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-muted">{m.industry}</p>
                      <h3 className="font-display text-xl">{m.client}</h3>
                    </div>
                    <ArrowUpRight className="size-5 text-accent" aria-hidden />
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <CTASection lang={lang} title={t.ctaTitle} />
    </main>
  );
}
