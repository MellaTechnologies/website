"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Languages, Menu, X } from "lucide-react";
import { Logo } from "./logo";
import { MoveButton } from "./move-button";
import { appointmentHref, getDictionary } from "@/lib/dictionaries";
import { localizePath, otherLang, stripLocale, type Lang } from "@/lib/i18n";

export function Header({ lang }: { lang: Lang }) {
  const t = getDictionary(lang);
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const path = stripLocale(pathname); // locale-neutral, e.g. "/about"
  const isActive = (href: string) => path === href;
  const home = localizePath(lang, "/");
  const switchHref = localizePath(otherLang(lang), path);
  const booking = appointmentHref(lang);

  const links = [
    { href: "/about", label: t.nav.about },
    { href: "/services", label: t.nav.services },
    // { href: "/portfolio", label: t.nav.portfolio }, // temporarily hidden — no projects yet
    { href: "/contact", label: t.nav.contact },
  ];

  // Logo always goes to the home hero: scroll up if already home, else navigate (lands at top).
  const onLogoClick = (e: React.MouseEvent) => {
    setOpen(false);
    if (path !== "/") return;
    e.preventDefault();
    const lenis = (window as unknown as { lenis?: { scrollTo: (t: number) => void } }).lenis;
    if (lenis) lenis.scrollTo(0);
    else window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const switcher = (className: string) => (
    <a
      href={switchHref}
      hrefLang={otherLang(lang)}
      lang={otherLang(lang)}
      aria-label={t.nav.switchAria}
      className={`inline-flex items-center gap-1.5 hover-accent ${className}`}
    >
      <Languages className="size-4" aria-hidden />
      {t.nav.switchLabel}
    </a>
  );

  return (
    <header className="fixed inset-x-0 top-4 z-30 px-4">
      <div className="mx-auto max-w-5xl">
        <div className="flex h-14 items-center justify-between rounded-full border border-line/60 bg-paper/30 pl-6 pr-2.5 shadow-[0_12px_34px_-12px_rgb(44_28_18/0.28)] backdrop-blur-md">
          <Link href={home} aria-label={t.nav.homeAria} onClick={onLogoClick}>
            <Logo />
          </Link>

          <nav aria-label={t.nav.main} className="hidden items-center gap-7 text-[15px] md:flex">
            {links.map((l) => (
              <Link
                key={l.href}
                href={localizePath(lang, l.href)}
                className={`hover-accent ${isActive(l.href) ? "text-accent" : "text-muted"}`}
              >
                {l.label}
              </Link>
            ))}
            {switcher("text-muted")}
            <MoveButton href={booking} variant="primary" showArrow={false} size="sm">
              {t.appointment}
            </MoveButton>
          </nav>

          <div className="flex items-center gap-3 md:hidden">
            {switcher("text-[15px] text-muted")}
            <button
              type="button"
              className="grid size-10 place-items-center rounded-full border border-line text-accent"
              aria-label={open ? t.nav.closeMenu : t.nav.openMenu}
              aria-expanded={open}
              onClick={() => setOpen((v) => !v)}
            >
              {open ? <X className="size-5" /> : <Menu className="size-5" />}
            </button>
          </div>
        </div>

        {open && (
          <nav aria-label={t.nav.mobile} className="mobile-menu mt-2 rounded-2xl border border-line bg-paper px-4 py-3 shadow-xl md:hidden">
            <ul className="flex flex-col gap-1">
              {links.map((l) => (
                <li key={l.href}>
                  <Link
                    href={localizePath(lang, l.href)}
                    onClick={() => setOpen(false)}
                    className={`block rounded-lg px-3 py-2.5 ${isActive(l.href) ? "bg-sand text-accent" : "text-muted hover-accent"}`}
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
            <MoveButton
              href={booking}
              onClick={() => setOpen(false)}
              variant="primary"
              showArrow={false}
              className="mt-3 w-full"
            >
              {t.appointment}
            </MoveButton>
          </nav>
        )}
      </div>
    </header>
  );
}
