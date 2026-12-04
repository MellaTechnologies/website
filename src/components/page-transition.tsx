"use client";

import { useEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import { gsap } from "gsap";
import { CustomEase } from "gsap/CustomEase";

const LABELS: Record<string, { en: string; am: string }> = {
  "/": { en: "Home", am: "መነሻ" },
  "/about": { en: "About", am: "ስለ እኛ" },
  "/contact": { en: "Contact", am: "ያግኙን" },
  "/portfolio": { en: "Work", am: "ሥራዎች" },
};
const GLYPHS = { en: "ABCDEFGHIJKLMNOPQRSTUVWXYZ", am: "ሀለሐመሠረሰሸቀበተቸነኘአከኸወዐዘዠየደጀገጠጨጰጸፀፈፐ" };

const norm = (p: string) => p.replace(/\/+$/, "") || "/";

// "Page uncovered" signal: entrance animations (heading rise, lib/rise.ts) wait while the curtain is up.
let covered = false;
const uncoverWaiters: (() => void)[] = [];
const uncover = () => {
  covered = false;
  uncoverWaiters.splice(0).forEach((f) => f());
};
/** Runs cb now, or once the transition curtain starts to lift off the new page. */
export function whenUncovered(cb: () => void) {
  if (covered) uncoverWaiters.push(cb);
  else cb();
}

/**
 * Curtain page transition (cloned from auge-xp.com, timings in .reanimate/pagetransition/spec.md):
 * an internal link click raises a terracotta panel over the page while the old page drifts up
 * 40px; the destination's name rises in and scrambles letter by letter beside a 000→100
 * counter; the route changes under full cover; then the panel leaves upward revealing it.
 */
export function PageTransition() {
  const router = useRouter();
  const pathname = usePathname();
  const root = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLDivElement>(null);
  const counter = useRef<HTMLSpanElement>(null);
  const arrival = useRef<{ path: string; resolve: () => void } | null>(null);

  // Resolve the pending transition once the destination route has rendered.
  useEffect(() => {
    if (arrival.current && norm(pathname) === arrival.current.path) {
      arrival.current.resolve();
      arrival.current = null;
    }
  }, [pathname]);

  useEffect(() => {
    gsap.registerPlugin(CustomEase);
    const inOut = CustomEase.create("pt-inout", "M0,0 C0.77,0 0.175,1 1,1");
    const out = CustomEase.create("pt-out", "M0,0 C0.23,1 0.32,1 1,1");
    let busy = false;

    const run = async (href: string, path: string) => {
      busy = true;
      covered = true;
      const ov = root.current!;
      const lab = label.current!;
      const num = counter.current!;
      const lenis = (window as unknown as { lenis?: { stop(): void; start(): void; scrollTo(y: number, o: object): void } }).lenis;
      const ready = new Promise<void>((resolve) => (arrival.current = { path, resolve }));
      router.prefetch(href);
      lenis?.stop();
      gsap.set(ov, { visibility: "visible", pointerEvents: "auto" });

      const go = () => {
        gsap.set("main, footer", { clearProps: "transform" });
        lenis?.scrollTo(0, { immediate: true });
        router.push(href);
      };
      const finish = () => {
        uncover();
        gsap.set(ov, { visibility: "hidden", pointerEvents: "none" });
        lenis?.start();
        busy = false;
      };

      // Reduced motion: a quick cover fade, no movement or scramble.
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        gsap.set([lab, num], { opacity: 0 });
        await gsap.fromTo(ov, { y: 0, opacity: 0 }, { opacity: 1, duration: 0.2 });
        go();
        await ready;
        uncover();
        await gsap.to(ov, { opacity: 0, duration: 0.2 });
        gsap.set([ov, lab, num], { clearProps: "opacity" });
        return finish();
      }

      // Label: one span per letter, each in a randomly chosen face; letters scramble until locked.
      const lang = document.documentElement.dataset.lang === "am" ? "am" : "en";
      const word = [...(LABELS[path] ?? LABELS["/"])[lang]];
      const glyphs = GLYPHS[lang];
      const spans = word.map((ch) => {
        const s = document.createElement("span");
        s.className = Math.random() < 0.5 ? "pt-serif" : "pt-sans";
        s.textContent = ch === " " ? " " : glyphs[(Math.random() * glyphs.length) | 0];
        return s;
      });
      lab.replaceChildren(...spans);
      const locked = word.map((ch) => ch === " ");
      const lock = (i: number) => {
        locked[i] = true;
        spans[i].textContent = word[i];
      };
      const scramble = window.setInterval(() => {
        spans.forEach((s, i) => !locked[i] && (s.textContent = glyphs[(Math.random() * glyphs.length) | 0]));
      }, 75);

      const vh = window.innerHeight + 40;
      const labY = parseFloat(getComputedStyle(lab).fontSize) * 1.77;
      const numY = parseFloat(getComputedStyle(num).fontSize) * 1.33;
      const count = { v: 0 };
      const paint = () => (num.textContent = String(Math.round(count.v)).padStart(3, "0"));
      paint();

      gsap.ticker.tick(); // timelines start at the last tick; sync it to now so a click after a busy frame isn't already ahead
      gsap.set(ov, { y: vh });
      gsap.set(lab, { y: labY });
      gsap.set(num, { y: numY });
      const enter = gsap.timeline();
      enter
        .to(ov, { y: 0, duration: 0.85, ease: inOut }, 0)
        .to("main, footer", { y: -40, duration: 0.85, ease: inOut }, 0)
        .to([lab, num], { y: 0, duration: 0.92, ease: out }, 0.49)
        .to(count, { v: 85, duration: 1, ease: "none", onUpdate: paint }, 0.53)
        .add(go, 0.9);
      word.slice(0, -1).forEach((_, i) => enter.add(() => lock(i), 0.69 + 0.22 * i));

      // Phase 2 starts once the intro has played (≈1.53s) and the new route has rendered.
      await Promise.all([ready, enter.then()]);
      lock(word.length - 1);
      clearInterval(scramble);
      gsap.ticker.tick();
      const leave = gsap.timeline({ onComplete: finish });
      leave
        .to(count, { v: 100, duration: 0.5, ease: out, onUpdate: paint }, 0)
        .to(ov, { y: -vh, duration: 0.87, ease: inOut }, 1.2)
        .add(uncover, 1.45) // the panel is a third of the way off: headings start rising as they come out
        .to(lab, { y: -labY, duration: 0.72, ease: inOut }, 1.2)
        .to(num, { y: -numY, duration: 0.72, ease: inOut }, 1.2);
    };

    // Capture phase so we run before next/link: preventDefault makes Link skip its own navigation,
    // while other onClick handlers (closing the menu) still run.
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || (a.target && a.target !== "_self") || a.hasAttribute("download")) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin) return;
      const path = norm(url.pathname);
      if (path === norm(location.pathname)) return; // same page (hash links, logo-to-top)
      e.preventDefault();
      if (!busy) void run(url.pathname + url.search + url.hash, path);
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [router]);

  return (
    <div ref={root} className="pt" aria-hidden>
      <div className="pt-panel" />
      <div className="pt-mask">
        <div ref={label} className="pt-label" />
      </div>
      <div className="pt-count">
        <span ref={counter}>000</span>
      </div>
    </div>
  );
}
