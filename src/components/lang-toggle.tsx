"use client";

import { useSyncExternalStore } from "react";
import { DEFAULT_LANG, LANG_STORAGE_KEY, type Lang } from "@/lib/i18n";
import { MorphingSwitch } from "./morphing-switch";

// The language lives on <html data-lang> (set before paint by langBootScript); subscribe to it
// so the switch follows it without owning a second copy of the state.
const subscribe = (cb: () => void) => {
  const mo = new MutationObserver(cb);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-lang"] });
  return () => mo.disconnect();
};
const getLang = () => (document.documentElement.getAttribute("data-lang") === "am" ? "am" : "en");

/** EN / አማ morphing switch. Flips <html data-lang> and persists it; every <T> on the
 *  page reveals the matching language instantly via CSS. */
export function LangToggle({ className = "" }: { className?: string }) {
  const lang = useSyncExternalStore<Lang>(subscribe, getLang, () => DEFAULT_LANG);

  const set = (l: Lang) => {
    const root = document.documentElement;
    root.setAttribute("data-lang", l);
    root.lang = l;
    try {
      localStorage.setItem(LANG_STORAGE_KEY, l);
    } catch {}
  };

  return (
    <MorphingSwitch
      checked={lang === "am"}
      onCheckedChange={(am) => set(am ? "am" : "en")}
      offLabel="EN"
      onLabel="አማ"
      aria-label="አማርኛ / Amharic"
      className={`lang-switch ${className}`}
    />
  );
}
