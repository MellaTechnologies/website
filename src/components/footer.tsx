import Link from "next/link";
import Image from "next/image";
import { Mail, Phone } from "lucide-react";
import { Logo } from "./logo";
import { container } from "./ui";
import { site } from "@/lib/site";
import { getDictionary } from "@/lib/dictionaries";
import { localizePath, type Lang } from "@/lib/i18n";

export function Footer({ lang }: { lang: Lang }) {
  const t = getDictionary(lang);
  const nav = [
    { href: "/about", label: t.nav.about },
    { href: "/services", label: t.nav.services },
    // { href: "/portfolio", label: t.nav.portfolio }, // temporarily hidden — no projects yet
    { href: "/contact", label: t.nav.contact },
  ];

  return (
    <footer className="border-t border-line bg-sand pt-14 text-sm text-muted">
      <div className={`${container} grid gap-10 md:grid-cols-[1.4fr_1fr_1fr]`}>
        <div>
          <Link href={localizePath(lang, "/")} aria-label={t.nav.homeAria}>
            <Logo markClassName="h-[29px] w-6" wordClassName="text-[22px]" />
          </Link>
          <p className="mt-4 max-w-xs leading-relaxed">{t.footer.blurb}</p>
        </div>

        <nav aria-label={t.nav.footer}>
          <h2 className="mb-3 font-semibold text-ink">{t.footer.pages}</h2>
          <ul className="flex flex-col gap-2">
            {nav.map((l) => (
              <li key={l.href}>
                <Link href={localizePath(lang, l.href)} className="hover-accent">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div>
          <h2 className="mb-3 font-semibold text-ink">{t.footer.getInTouch}</h2>
          <address className="flex flex-col gap-2 not-italic">
            {site.phones.map((p) => (
              <a key={p.tel} href={`tel:${p.tel}`} className="inline-flex items-center gap-2 hover-accent">
                <Phone className="size-4" aria-hidden /> {p.display}
              </a>
            ))}
            <a href={`mailto:${site.email}`} className="inline-flex items-center gap-2 hover-accent">
              <Mail className="size-4" aria-hidden /> {site.email}
            </a>
          </address>
        </div>
      </div>

      <div className={`${container} mt-12 flex flex-wrap justify-between gap-2 border-t border-line py-6`}>
        <p>
          © {new Date().getFullYear()} {t.brand}. {t.footer.rights}
        </p>
        <p>{t.footer.tagline}</p>
      </div>

      {/* Sunset illustration — a quiet closing moment, fading up into the cream footer. */}
      <div
        aria-hidden
        className="relative mt-12 h-[clamp(160px,22vw,300px)] w-full overflow-hidden [mask-image:linear-gradient(to_bottom,transparent,black_22%)]"
      >
        <Image src="/footer-sunset.png" alt="" fill sizes="100vw" className="object-cover object-[center_72%]" />
      </div>
    </footer>
  );
}
