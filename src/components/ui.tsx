import Image from "next/image";
import { MoveButton } from "@/components/move-button";
import { CTARise } from "@/components/cta-rise";
import { stats } from "@/lib/site";
import { T } from "@/lib/i18n";

export const container = "mx-auto max-w-6xl px-5";
export const card =
  "card-interactive rounded-2xl border border-line bg-surface p-6 shadow-[0_1px_2px_rgb(44_28_18/0.04)]";
export const btnPrimary =
  "btn-primary inline-flex items-center gap-2 rounded-full bg-accent px-6 py-3 font-semibold text-onaccent";
export const btnOutline =
  "btn-outline inline-flex items-center gap-2 rounded-full border border-accent/40 px-6 py-3 font-semibold text-accent";

/**
 * Warm sunrise gradient ground. The absolutely-positioned [data-sky-art] layer is
 * the slot for a Higgsfield-generated painterly sky — set its backgroundImage to drop art in.
 */
export const heroSky =
  "bg-[radial-gradient(1100px_620px_at_72%_-8%,#ffcf9e,transparent_60%),radial-gradient(820px_520px_at_6%_8%,#ffe6c4,transparent_55%),linear-gradient(180deg,#ffe9cf_0%,var(--color-paper)_92%)]";

export function Eyebrow({ children }: { children: React.ReactNode }) {
  return (
    <p className="mb-4 text-[13px] font-semibold uppercase tracking-[0.16em] text-accent">{children}</p>
  );
}

/** Higgsfield-generated painterly sky, layered over the heroSky gradient and faded into cream.
 *  next/image optimizes the source PNG to webp/avif at serve time. */
export function SkyArt({ priority = false }: { priority?: boolean }) {
  return (
    <div
      data-sky-art
      data-parallax
      aria-hidden
      className="pointer-events-none absolute inset-0 opacity-95 [mask-image:linear-gradient(to_bottom,black_88%,transparent)]"
    >
      <Image src="/sky-hero.png" alt="" fill priority={priority} sizes="100vw" className="object-cover object-top" />
    </div>
  );
}

/** Top-of-page hero used on every subpage, over the warm sky ground. */
export function PageHero({
  eyebrow,
  title,
  lead,
}: {
  eyebrow: React.ReactNode;
  title: React.ReactNode;
  lead: React.ReactNode;
}) {
  return (
    <section className={`relative flex min-h-[80vh] items-center overflow-hidden ${heroSky} pt-32 pb-20 sm:pt-36 sm:pb-24`}>
      <SkyArt priority />
      <div className={`${container} relative w-full max-w-3xl`} data-enter>
        <div style={{ "--d": "0s" } as React.CSSProperties}>
          <Eyebrow>{eyebrow}</Eyebrow>
        </div>
        <h1
          style={{ "--d": "0.07s" } as React.CSSProperties}
          className="font-display text-[clamp(38px,6.2vw,62px)] leading-[1.06]"
        >
          {title}
        </h1>
        <p style={{ "--d": "0.14s" } as React.CSSProperties} className="mt-5 max-w-2xl text-lg leading-relaxed text-muted">
          {lead}
        </p>
      </div>
    </section>
  );
}

/** Credibility figures. */
export function StatStrip() {
  return (
    <section className="border-y border-line bg-sand py-5 sm:py-6">
      <dl className={`${container} grid grid-cols-2 gap-x-4 gap-y-3 text-center lg:grid-cols-4`}>
        {stats.map((s) => (
          <div key={s.label.en} data-reveal>
            <dt className="font-display text-[clamp(20px,2.6vw,30px)] text-accent">
              {typeof s.value === "string" ? s.value : <T en={s.value.en} am={s.value.am} />}
            </dt>
            <dd className="mt-0.5 text-[13px] text-muted">
              <T en={s.label.en} am={s.label.am} />
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/** Closing call-to-action band, shared across pages. */
export function CTASection({
  title = (
    <T
      en={<>Let&apos;s build<br />a better way to work.</>}
      am={<>የተሻለ የአሠራር መንገድ<br />እንገንባ።</>}
    />
  ),
}: {
  title?: React.ReactNode;
}) {
  return (
    <CTARise>
      <div className={`${container} relative max-w-5xl text-center`} data-reveal>
        <h2 className="font-display text-[clamp(30px,6.4vw,92px)] leading-[1.02]">{title}</h2>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <MoveButton href="/contact">
            <T en="Contact us" am="ያግኙን" />
          </MoveButton>
        </div>
      </div>
    </CTARise>
  );
}
