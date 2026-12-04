import { SplitText } from "gsap/SplitText";

/**
 * The cursor's wake on DOM text (the hero's WebGL wake distorts only the canvas): letters near
 * the pointer's path are pushed along its motion with an RGB fringe, then spring back. Same feel
 * as wake.ts — brush width 0.063·vh, speed capped at 1000 px/s, ~0.4 s relaxation.
 * Fine pointers only; idles (no frame loop) once every letter has settled.
 */
const PUSH = 0.16; // letter velocity gained per px/s of pointer speed, at the brush centre
const K = 70, C = 11; // spring back home: stiffness, damping (slightly under-damped)

type Char = { el: HTMLElement; x: number; y: number; ox: number; oy: number; vx: number; vy: number };

export function attachTextWake(els: HTMLElement[]) {
  if (!window.matchMedia("(pointer: fine)").matches) return () => {};
  const splits = els.map((el) => SplitText.create(el, { type: "words,chars", wordsClass: "tw-word", charsClass: "tw-char" }));
  const chars: Char[] = splits.flatMap((s) => (s.chars as HTMLElement[]).map((el) => ({ el, x: 0, y: 0, ox: 0, oy: 0, vx: 0, vy: 0 })));
  let measured = false, raf = 0, last = 0, lx = 0, ly = 0, lt = 0, hasLast = false;

  // home positions (viewport px); taken when a burst starts, so scroll, resize and a language switch are picked up
  const measure = () => {
    for (const c of chars) {
      const r = c.el.getBoundingClientRect();
      c.x = r.left + r.width / 2 - c.ox;
      c.y = r.top + r.height / 2 - c.oy;
    }
    measured = true;
  };

  const step = (now: number) => {
    const dt = Math.min((now - last) / 1000, 1 / 30);
    last = now;
    let busy = false;
    for (const c of chars) {
      if (!c.ox && !c.oy && !c.vx && !c.vy) continue;
      c.vx += (-K * c.ox - C * c.vx) * dt;
      c.vy += (-K * c.oy - C * c.vy) * dt;
      c.ox += c.vx * dt;
      c.oy += c.vy * dt;
      const d = Math.hypot(c.ox, c.oy);
      if (d < 0.05 && Math.hypot(c.vx, c.vy) < 1) {
        c.ox = c.oy = c.vx = c.vy = 0;
        c.el.style.transform = c.el.style.textShadow = "";
        continue;
      }
      busy = true;
      const f = Math.min(d * 0.35, 6), ux = c.ox / (d || 1), uy = c.oy / (d || 1);
      c.el.style.transform = `translate(${c.ox.toFixed(2)}px,${c.oy.toFixed(2)}px) rotate(${(c.ox * 0.35).toFixed(2)}deg)`;
      c.el.style.textShadow =
        f > 0.3 ? `${(-ux * f).toFixed(1)}px ${(-uy * f).toFixed(1)}px rgb(64 220 150 / .55), ${(ux * f).toFixed(1)}px ${(uy * f).toFixed(1)}px rgb(90 120 255 / .55)` : "";
    }
    if (busy) raf = requestAnimationFrame(step);
    else {
      raf = 0;
      measured = false;
    }
  };

  const onMove = (e: PointerEvent) => {
    const now = performance.now(), x = e.clientX, y = e.clientY;
    if (!hasLast || now - lt > 100) {
      hasLast = true;
      lx = x;
      ly = y;
      lt = now;
      return;
    }
    const dt = Math.max((now - lt) / 1000, 1 / 240);
    let vx = (x - lx) / dt, vy = (y - ly) / dt;
    const sp = Math.hypot(vx, vy);
    if (sp > 1000) {
      vx *= 1000 / sp;
      vy *= 1000 / sp;
    }
    const sx = lx, sy = ly, segx = x - lx, segy = y - ly, len2 = segx * segx + segy * segy || 1e-6;
    lx = x;
    ly = y;
    lt = now;
    if (sp < 12) return;
    if (!measured) measure();
    const R = 0.063 * window.innerHeight * 1.2;
    let hit = false;
    for (const c of chars) {
      if (!c.x && !c.y) continue; // hidden language
      const t = Math.max(0, Math.min(1, ((c.x - sx) * segx + (c.y - sy) * segy) / len2));
      const dx = c.x - sx - segx * t, dy = c.y - sy - segy * t, d2 = dx * dx + dy * dy;
      if (d2 > 9 * R * R) continue;
      const w = Math.exp(-d2 / (R * R));
      c.vx += vx * PUSH * w;
      c.vy += vy * PUSH * w;
      hit = true;
    }
    if (hit && !raf) {
      last = performance.now();
      raf = requestAnimationFrame(step);
    }
  };
  window.addEventListener("pointermove", onMove, { passive: true });

  return () => {
    window.removeEventListener("pointermove", onMove);
    cancelAnimationFrame(raf);
    splits.forEach((s) => s.revert());
  };
}
