"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Logo } from "./logo";
import { MoveButton } from "./move-button";
import { LangToggle } from "./lang-toggle";
import { appointmentHref, site } from "@/lib/site";
import { T, type Dict } from "@/lib/i18n";

const links: { href: string; label: Dict }[] = [
  { href: "/", label: { en: "Home", am: "መነሻ" } },
  { href: "/about", label: { en: "About", am: "ስለ እኛ" } },
  // { href: "/portfolio", label: {...} }, // temporarily hidden — no projects yet
  { href: "/contact", label: { en: "Contact", am: "ያግኙን" } },
];

const stagger = (i: number) => ({ "--i": i }) as CSSProperties;

/** Hover letter-roll: each glyph slides up to reveal its copy below. The roll is
 *  visual only; screen readers get the plain sr-only twin. */
function Roll({ text }: { text: string }) {
  return (
    <>
      <span className="sr-only">{text}</span>
      <span className="roll" aria-hidden="true">
        {Array.from(text).map((c, i) => (
          <span key={i} style={stagger(i)}>
            {c}
          </span>
        ))}
      </span>
    </>
  );
}

export function Header() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const navRef = useRef<HTMLDivElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);

  // While open: Escape or a press outside the nav closes it.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      toggleRef.current?.focus();
    };
    const onDown = (e: PointerEvent) => {
      if (!navRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [open]);

  // Logo always goes to the home hero: scroll up if already home, else navigate (lands at top).
  const onLogoClick = (e: React.MouseEvent) => {
    setOpen(false);
    if (pathname !== "/") return;
    e.preventDefault();
    const lenis = (window as unknown as { lenis?: { scrollTo: (t: number) => void } }).lenis;
    if (lenis) lenis.scrollTo(0);
    else window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const close = () => setOpen(false);

  return (
    <header className="fixed inset-x-0 top-4 z-30 grid grid-cols-[auto_auto] items-start justify-between px-4 md:grid-cols-[1fr_auto_1fr] md:px-6">
      <Link href="/" aria-label="Mella Technologies — መነሻ" onClick={onLogoClick} data-intro="top" className="flex h-11 items-center justify-self-start">
        <Logo />
      </Link>

      <div ref={navRef} className="nav-anchor" data-open={open} data-intro="top">
        <div id="site-menu" className="nav-panel" inert={!open}>
          <nav aria-label="Main / ዋና">
            <p className="nav-item nav-label" style={stagger(0)}>
              <T en="Menu" am="ምናሌ" />
            </p>
            <ul>
              {links.map((l, i) => (
                <li key={l.href} className="nav-item" style={stagger(i + 1)}>
                  <Link
                    href={l.href}
                    onClick={close}
                    aria-current={(pathname.replace(/\/+$/, "") || "/") === l.href ? "page" : undefined}
                    className="nav-link"
                  >
                    <T en={<Roll text={l.label.en} />} am={<Roll text={l.label.am} />} />
                  </Link>
                </li>
              ))}
            </ul>

            <hr className="nav-item my-5 border-line" style={stagger(links.length + 1)} />

            <div className="nav-item" style={stagger(links.length + 2)}>
              <p className="nav-label">
                <T en="Get in touch" am="ያግኙን" />
              </p>
              <ul className="space-y-1.5 text-[15px] text-ink">
                {site.phones.map((p) => (
                  <li key={p.tel}>
                    <a href={`tel:${p.tel}`} onClick={close} className="hover-accent">
                      {p.display}
                    </a>
                  </li>
                ))}
                <li>
                  <a href={`mailto:${site.email}`} onClick={close} className="hover-accent">
                    {site.email}
                  </a>
                </li>
              </ul>
            </div>

            <div className="nav-item mt-6 md:hidden" style={stagger(links.length + 3)}>
              <MoveButton href={appointmentHref} onClick={close} variant="primary" showArrow={false} className="w-full">
                <T en="Make an appointment" am="ቀጠሮ ይያዙ" />
              </MoveButton>
            </div>
          </nav>
        </div>

        <div className="nav-pill">
          <button
            ref={toggleRef}
            type="button"
            className="nav-toggle"
            aria-expanded={open}
            aria-controls="site-menu"
            onClick={() => setOpen((v) => !v)}
          >
            <span className="nav-burger" aria-hidden="true">
              <span />
              <span />
            </span>
            <span className="nav-swap">
              <span>
                <T en="Menu" am="ምናሌ" />
              </span>
              <span aria-hidden="true">
                <T en="Close" am="ዝጋ" />
              </span>
            </span>
          </button>
          <LangToggle />
        </div>
      </div>

      <div data-intro="top" className="hidden justify-self-end md:block">
        <MoveButton href={appointmentHref} variant="primary" showArrow={false} size="sm" className="h-11">
          <T en="Make an appointment" am="ቀጠሮ ይያዙ" />
        </MoveButton>
      </div>
    </header>
  );
}
