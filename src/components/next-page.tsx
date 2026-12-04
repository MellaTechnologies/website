"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { CornerRightDown } from "lucide-react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { T, type Dict } from "@/lib/i18n";
import { container } from "./ui";

const ORDER: { href: string; label: Dict }[] = [
  { href: "/", label: { en: "Home", am: "መነሻ" } },
  { href: "/about", label: { en: "About", am: "ስለ እኛ" } },
  { href: "/contact", label: { en: "Contact", am: "ያግኙን" } },
];
// Constants read from emotion-agency.com's source (.reanimate/emotion/footer/spec.md).
const THRESHOLD = 700; // px of wheel past the end to fill the ring
const THRESHOLD_TOUCH = 200;
const IDLE_MS = 90; // after this long without input the ring drains…
const DECAY = 0.9; // …emptying a full ring in 0.9s
const FILL = 0.18; // once the threshold is hit, the ring completes in 0.18s
const PREVIEW = 0.15; // while filling, the window grows 15% of the way to full screen
const OVERSHOOT = -0.05; // full screen = window top at −5% of the viewport
const EXPAND = 1; // s, power2.inOut
const DELAY = 0.1; // s before navigating
const RING = 2 * Math.PI * 48;

type LenisLike = { isStopped: boolean; progress: number; velocity: number };

/**
 * Next-page reveal under the footer (cloned from emotion-agency.com). The last R px of scroll uncover
 * a panel that holds still at the bottom of the screen while the footer slides off it (y = −R·(1−g),
 * clip from the top). Scrolling on past the end fills the ring (drains if you stop); when full, the
 * window opens to the whole screen and the site's curtain transition takes you to the next page.
 * Reduced motion: the reveal stays (nothing moves on screen), the ring and auto-navigation are off;
 * the ring is a plain link either way.
 */
export function NextPage() {
  const pathname = usePathname();
  const space = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const bar = useRef<SVGCircleElement>(null);
  const link = useRef<HTMLAnchorElement>(null);
  const path = pathname.replace(/\/+$/, "") || "/";
  const i = ORDER.findIndex((r) => r.href === path);
  const next = i < 0 ? ORDER[ORDER.length - 1] : ORDER[(i + 1) % ORDER.length]; // portfolio pages lead to contact (last)

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const sp = space.current!, np = panel.current!, ring = bar.current!;
    let g = 0; // reveal progress (scroll)
    let p = 0; // ring progress (overscroll)
    let open = -1; // expansion value once fired

    const paint = () => {
      const r = sp.offsetHeight, H = np.offsetHeight, vh = window.innerHeight;
      // in panel coordinates (its bottom sits on the screen's bottom): the footer's edge, and full screen
      const edge = H - g * r, full = OVERSHOOT * vh + H - vh;
      const v = open >= 0 ? open : p * PREVIEW;
      gsap.set(np, { y: -r * (1 - g), clipPath: `inset(${Math.max(0, edge + (full - edge) * v)}px 0px 0px 0px)` });
      ring.style.strokeDashoffset = String(RING * (1 - p));
    };

    const st = ScrollTrigger.create({
      start: () => ScrollTrigger.maxScroll(window) - sp.offsetHeight,
      end: () => ScrollTrigger.maxScroll(window),
      invalidateOnRefresh: true,
      onUpdate: (s) => ((g = s.progress), paint()),
      onRefresh: (s) => ((g = s.progress), paint()),
      onToggle: (s) => (np.style.willChange = s.isActive ? "transform, clip-path" : ""),
    });

    const reset = () => {
      st.kill();
      gsap.killTweensOf(np);
      gsap.set(np, { clearProps: "transform,clipPath" });
      delete np.dataset.fading;
    };
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return reset;

    // Overscroll meter: wheel/touch input once the page sits at its very end.
    const t = window.matchMedia("(pointer: coarse)").matches ? THRESHOLD_TOUCH : THRESHOLD;
    let o = 0, n = 0, armed = false, complete = false, fired = false, last = 0, ty = 0;
    const add = (d: number) => {
      if (!armed || fired || d <= 0) return;
      o = Math.min(t, o + d);
      last = performance.now();
    };
    const wheel = (e: WheelEvent) => add(e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? window.innerHeight : 1));
    const touchStart = (e: TouchEvent) => (ty = e.touches[0]?.clientY ?? 0);
    const touchMove = (e: TouchEvent) => {
      const y = e.touches[0]?.clientY ?? ty;
      add(ty - y);
      ty = y;
    };
    const fire = () => {
      np.dataset.fading = "";
      const s = { v: p * PREVIEW };
      open = s.v;
      gsap.to(s, {
        v: 1,
        duration: EXPAND,
        ease: "power2.inOut",
        onUpdate: () => ((open = s.v), paint()),
        onComplete: () => void gsap.delayedCall(DELAY, () => link.current?.click()), // → PageTransition
      });
    };
    const tick = (_: number, ms: number) => {
      const dt = (ms || 1000 / 60) / 1000;
      const l = (window as unknown as { lenis?: LenisLike }).lenis;
      armed = !!l && !l.isStopped && l.progress >= 0.999 && Math.abs(l.velocity) <= 0.5;
      if (!complete && o >= t) {
        complete = true;
        o = t;
      }
      if (complete) n = Math.min(t, n + (t / FILL) * dt);
      else {
        if (!armed || performance.now() - last > IDLE_MS) o = Math.max(0, o - (t / DECAY) * dt);
        n += (o - n) * (1 - Math.exp(-14 * dt));
      }
      const q = Math.min(1, Math.max(0, n / t));
      if (q !== p) {
        p = q;
        paint();
      }
      if (!fired && n >= t) {
        fired = true;
        fire();
      }
    };
    window.addEventListener("wheel", wheel, { passive: true });
    window.addEventListener("touchstart", touchStart, { passive: true });
    window.addEventListener("touchmove", touchMove, { passive: true });
    gsap.ticker.add(tick);
    return () => {
      window.removeEventListener("wheel", wheel);
      window.removeEventListener("touchstart", touchStart);
      window.removeEventListener("touchmove", touchMove);
      gsap.ticker.remove(tick);
      ring.style.strokeDashoffset = String(RING);
      reset();
    };
  }, [pathname]);

  return (
    <div ref={space} data-np-space className="np-space">
      <div ref={panel} className="np">
        <div className={`${container} np-inner`}>
          <Link ref={link} href={next.href} className="np-link">
            <span className="np-ring" aria-hidden>
              <svg className="np-ring-svg" viewBox="0 0 100 100">
                <circle className="np-track" cx="50" cy="50" r="48" />
                <circle ref={bar} className="np-bar" cx="50" cy="50" r="48" strokeDasharray={RING} strokeDashoffset={RING} />
              </svg>
              <CornerRightDown className="size-5" />
            </span>
            <span className="sr-only">
              <T en={`Next page: ${next.label.en}`} am={`ቀጣይ ገጽ: ${next.label.am}`} />
            </span>
          </Link>
          <p className="np-title" aria-hidden>
            <T en={next.label.en} am={next.label.am} />
          </p>
        </div>
      </div>
    </div>
  );
}
