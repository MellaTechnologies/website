import type { Metadata } from "next";

export const locales = ["en", "am"] as const;
export type Lang = (typeof locales)[number];

/** Prefix for each locale. English keeps the original, unprefixed URLs. */
const prefix: Record<Lang, string> = { en: "", am: "/am" };

/** Turn a locale-neutral path ("/about") into the URL for `lang` ("/am/about"). */
export function localizePath(lang: Lang, path: string): string {
  if (!path.startsWith("/")) return path; // mailto:, tel:, external links
  const p = prefix[lang];
  if (!p) return path;
  return path === "/" ? p : `${p}${path}`;
}

/** Read the locale from a URL path. */
export function langFromPath(pathname: string): Lang {
  return pathname === "/am" || pathname.startsWith("/am/") ? "am" : "en";
}

/** Strip the locale prefix and any trailing slash: "/am/about/" → "/about". */
export function stripLocale(pathname: string): string {
  let p = pathname.replace(/^\/am(?=\/|$)/, "") || "/";
  if (p.length > 1 && p.endsWith("/")) p = p.slice(0, -1);
  return p;
}

export const otherLang = (lang: Lang): Lang => (lang === "en" ? "am" : "en");

/** Canonical + hreflang alternates for a locale-neutral path. */
export function pageAlternates(lang: Lang, path: string): Metadata["alternates"] {
  return {
    canonical: localizePath(lang, path),
    languages: {
      en: localizePath("en", path),
      am: localizePath("am", path),
      "x-default": localizePath("en", path),
    },
  };
}
