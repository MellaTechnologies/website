import type { Metadata } from "next";
import { CalendarCheck, Mail, Phone } from "lucide-react";
import { site } from "@/lib/site";
import { appointmentHref, getDictionary } from "@/lib/dictionaries";
import { pageAlternates, type Lang } from "@/lib/i18n";
import { PageHero, card, container } from "@/components/ui";
import { MoveButton } from "@/components/move-button";

export function contactMetadata(lang: Lang): Metadata {
  const t = getDictionary(lang).meta.contact;
  return { title: t.title, description: t.description, alternates: pageAlternates(lang, "/contact") };
}

export function ContactPage({ lang }: { lang: Lang }) {
  const d = getDictionary(lang);
  const t = d.contact;
  return (
    <main>
      <PageHero eyebrow={t.eyebrow} title={t.title} lead={t.lead} />

      {/* Contact cards */}
      <section className="py-16 sm:py-20">
        <div className={`${container} grid gap-5 md:grid-cols-3`} data-reveal>
          <div className={`${card} text-center`}>
            <Phone className="mx-auto mb-4 size-7 text-accent" strokeWidth={1.6} aria-hidden />
            <h2 className="text-lg font-semibold">{t.callTitle}</h2>
            <p className="mt-1 mb-5 text-muted">{t.callBody}</p>
            <div className="flex flex-col items-center gap-2">
              {site.phones.map((p) => (
                <MoveButton key={p.tel} href={`tel:${p.tel}`} showArrow={false}>
                  {p.display}
                </MoveButton>
              ))}
            </div>
          </div>
          <div className={`${card} text-center`}>
            <Mail className="mx-auto mb-4 size-7 text-accent" strokeWidth={1.6} aria-hidden />
            <h2 className="text-lg font-semibold">{t.emailTitle}</h2>
            <p className="mt-1 mb-5 text-muted">{t.emailBody}</p>
            <MoveButton href={`mailto:${site.email}`} showArrow={false}>
              {site.email}
            </MoveButton>
          </div>
          <div className="rounded-2xl border border-accent/25 bg-surface p-6 text-center shadow-[0_14px_34px_rgb(44_28_18/0.08)]">
            <CalendarCheck className="mx-auto mb-4 size-7 text-accent" strokeWidth={1.6} aria-hidden />
            <h2 className="text-lg font-semibold">{t.visitTitle}</h2>
            <p className="mt-1 mb-5 text-muted">{t.visitBody}</p>
            <MoveButton href={appointmentHref(lang)} variant="primary" showArrow={false}>
              <CalendarCheck className="size-[1.1em]" aria-hidden /> {d.appointment}
            </MoveButton>
          </div>
        </div>
      </section>
    </main>
  );
}
