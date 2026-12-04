import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { whenUncovered } from "@/components/page-transition";

// rikoutaku.work's "rise" (source constants and measurements in .reanimate/riko/spec.md)
const SNAP = "cubic-bezier(.19, 1, .22, 1)";
const SETTLE = "cubic-bezier(.5, 0, .25, 1)";
const GAP = 110; // ms between lines that play together
const MAX_WAIT = 350; // a line never waits longer than this for the one before

let next = 0; // when the next line may start, on the frame clock: shared by every heading on the page

function play(line: HTMLElement) {
  line.querySelectorAll(".rise-g").forEach((g) => g.getAnimations().forEach((a) => a.cancel())); // a replay restarts
  const now = Number(document.timeline.currentTime ?? performance.now());
  const start = Math.max(now, Math.min(next, now + MAX_WAIT));
  next = start + GAP;
  line.dataset.on = "";
  const glyphs = [...line.querySelectorAll<HTMLElement>(".rise-g")];
  const o = glyphs.length, span = Math.min(38 * o, 360);
  glyphs.forEach((g, a) => {
    const fan = ((a - (o - 1) / 2) * 0.08).toFixed(3);
    const stagger = o < 2 ? 0 : span * (1 - (1 - a / (o - 1)) ** 2);
    g.animate(
      [
        { transform: `translate(${fan}em, 120%) rotate(${6 + (a % 3) * 3}deg)`, easing: SNAP },
        { transform: "translate(0, -6%) rotate(-1.2deg)", offset: 0.6, easing: SETTLE },
        { transform: "none" },
      ],
      { duration: 900, delay: start - now + stagger, fill: "backwards" },
    );
  });
}

/**
 * Letter rise (rikoutaku.work) on one heading. Every visual line plays as its top passes 98% of the
 * viewport: its letters come up out of their masks from 120% below, tilted 6–12° and fanned out from
 * the line's centre, overshoot 6% and settle (900ms), staggered over min(38ms × letters, 360ms) on an
 * ease-out curve. Lines that play together follow each other 110ms apart, across headings. While the
 * page-transition curtain is up, lines wait for it to lift. Splits only the visible language and
 * re-splits on a language switch, resize or font load. Inside [data-rise-replay], the mouse entering
 * that container plays the lines that already played again. Returns the undo. Styles: .rise-* in globals.css.
 */
export function rise(el: HTMLElement) {
  gsap.registerPlugin(ScrollTrigger, SplitText);
  let played = false;
  let triggers: ScrollTrigger[] = [];
  let seen: IntersectionObserver | null = null;
  // inside content held still by a scroll tween (the CTA): ScrollTrigger measures it where it would be
  // without the hold, so watch where it really is on screen (and unclipped) instead
  const onScreen = !!el.closest("[data-on-screen]");

  const arm = (s: SplitText) => {
    triggers.forEach((t) => t.kill());
    triggers = [];
    seen?.disconnect();
    const lines = s.lines as HTMLElement[];
    lines.forEach((l) => l.classList.add("rise-line"));
    if (played) return lines.forEach((l) => (l.dataset.on = "")); // re-split after it played: just show it
    const go = (l: HTMLElement) => {
      played = true;
      whenUncovered(() => l.isConnected && !l.dataset.on && play(l));
    };
    if (onScreen) {
      seen = new IntersectionObserver(
        (es) => es.forEach((e) => e.isIntersecting && (seen!.unobserve(e.target), go(e.target as HTMLElement))),
        { rootMargin: "0px 0px -2% 0px" }, // = top 98%
      );
      return lines.forEach((l) => seen!.observe(l));
    }
    triggers = lines.map((l) => ScrollTrigger.create({ trigger: l, start: "top 98%", once: true, onEnter: () => go(l) }));
  };

  let split: SplitText | null = null;
  const splitVisible = () => {
    split?.revert();
    const langs = [...el.querySelectorAll<HTMLElement>("[data-lang-text]")];
    const target = langs.length ? langs.find((s) => s.offsetParent !== null) : el;
    split = target
      ? SplitText.create(target, { type: "lines,words,chars", mask: "chars", charsClass: "rise-g", autoSplit: true, onSplit: arm })
      : null;
  };
  el.dataset.rise = "";
  splitVisible();
  const host = el.closest<HTMLElement>("[data-rise-replay]");
  const replay = (e: PointerEvent) => {
    if (e.pointerType !== "mouse" || !split) return;
    for (const l of split.lines as HTMLElement[]) if (l.dataset.on !== undefined) play(l);
  };
  host?.addEventListener("pointerenter", replay);
  const mo = new MutationObserver(splitVisible);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-lang"] });

  return () => {
    triggers.forEach((t) => t.kill());
    seen?.disconnect();
    mo.disconnect();
    host?.removeEventListener("pointerenter", replay);
    split?.revert();
    delete el.dataset.rise;
  };
}

