import Link from "next/link";
import { Mail, Phone } from "lucide-react";
import { Logo } from "./logo";
import { container } from "./ui";
import { FooterArt } from "./footer-art";
import { site } from "@/lib/site";
import { T, type Dict } from "@/lib/i18n";

const nav: { href: string; label: Dict }[] = [
  { href: "/about", label: { en: "About", am: "ስለ እኛ" } },
  // { href: "/portfolio", label: {...} }, // temporarily hidden — no projects yet
  { href: "/contact", label: { en: "Contact", am: "ያግኙን" } },
];

const link = "text-onaccent/75 transition-colors duration-200 hover:text-onaccent";

/** Footer laid over the sunset: the scene fills the top, its water deepens into the ground the links sit on. */
export function Footer() {
  return (
    <footer className="relative bg-ink text-sm text-onaccent/75">
      <FooterArt />

      <div className="relative -mt-[clamp(72px,14vw,210px)]">
        <div className={`${container} flex flex-wrap justify-between gap-10`}>
          <nav aria-label="Footer / የግርጌ">
            <h2 className="ftr-heading">
              <T en="Pages" am="ገጾች" />
            </h2>
            <ul className="flex flex-col gap-2">
              {nav.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className={link}>
                    <T en={l.label.en} am={l.label.am} />
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="sm:text-right">
            <h2 className="ftr-heading sm:ml-auto">
              <T en="Get in touch" am="ያግኙን" />
            </h2>
            <address className="flex flex-col gap-2 not-italic sm:items-end">
              {site.phones.map((p) => (
                <a key={p.tel} href={`tel:${p.tel}`} className={`inline-flex items-center gap-2 ${link}`}>
                  <Phone className="size-4 sm:order-last" aria-hidden /> {p.display}
                </a>
              ))}
              <a href={`mailto:${site.email}`} className={`inline-flex items-center gap-2 ${link}`}>
                <Mail className="size-4 sm:order-last" aria-hidden /> {site.email}
              </a>
            </address>
          </div>
        </div>

        <div className={`${container} mt-12 flex flex-wrap items-center justify-between gap-x-8 gap-y-3 border-t border-onaccent/15 py-6`}>
          <Link href="/" aria-label="Mella Technologies — መነሻ" className="text-onaccent">
            <Logo className="!text-onaccent" markClassName="h-[29px] w-6" wordClassName="text-[22px]" />
          </Link>
          <p>
            © {new Date().getFullYear()} {site.name}
            <T en=". All rights reserved." am="። መብቱ በሕግ የተጠበቀ ነው።" />
          </p>
          <p>
            <T en="Customer first · Manual to digital" am="ደንበኛ ቀዳሚ · ከእጅ ወደ ዲጂታል" />
          </p>
        </div>
      </div>
    </footer>
  );
}
