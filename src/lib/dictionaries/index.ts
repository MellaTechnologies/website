import type { Lang } from "@/lib/i18n";
import { site } from "@/lib/site";
import en, { type CaseStudy, type Dictionary } from "./en";
import am from "./am";

export type { CaseStudy, Dictionary };

const dictionaries: Record<Lang, Dictionary> = { en, am };

export function getDictionary(lang: Lang): Dictionary {
  return dictionaries[lang];
}

/** mailto link for booking, with the subject in the visitor's language. */
export function appointmentHref(lang: Lang): string {
  return `mailto:${site.email}?subject=${encodeURIComponent(dictionaries[lang].appointmentSubject)}`;
}
