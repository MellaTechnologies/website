import { gsap } from "gsap";
import { SplitText } from "gsap/SplitText";

/**
 * Heading "rotation" (emotion-agency's WebGL headline transition, in DOM): every character is
 * placed on a drum — a vertical-axis cylinder (horizontal wrap and spin) crossed with a
 * horizontal-axis arc (lines arch and tip) — with an RGB fringe that grows with the motion.
 *   in:  swings in around the vertical axis from one side while the drum flattens out.
 *   out: rolls back and up around the horizontal axis, curls and fades.
 * The visible language is split when the move starts and reverted at the end, so the resting
 * text is plain, crisp DOM.
 */
// sx/sy: offset along the drum surface in px (not an angle, so a flattening drum converges to the
// plain layout instead of flinging letters off-screen); k/kv: curvature (1/radius).
type Drum = { sx: number; k: number; sy: number; kv: number; chroma: number; fade: number };

function visibleTarget(el: HTMLElement) {
  return ([...el.children].find((c) => (c as HTMLElement).offsetParent !== null) as HTMLElement | undefined) ?? el;
}

function mount(el: HTMLElement) {
  gsap.registerPlugin(SplitText);
  const target = visibleTarget(el);
  // the language span is inline (not transformable): make it the 3D stage while moving
  Object.assign(target.style, { display: "block", perspective: "1100px", transformStyle: "preserve-3d" });
  // data-drum="lines": the heading sets its own lines (about hero's stepped layout), don't re-flow them
  const type = el.dataset.drum === "lines" ? "words,chars" : "lines,words,chars";
  const split = SplitText.create(target, { type, linesClass: "drum-line", wordsClass: "drum-word", charsClass: "drum-char" });
  const box = target.getBoundingClientRect();
  const cx = box.left + box.width / 2, cy = box.top + box.height / 2;
  const chars = (split.chars as HTMLElement[]).map((c) => {
    const r = c.getBoundingClientRect();
    return { c, x: r.left + r.width / 2 - cx, y: r.top + r.height / 2 - cy };
  });
  el.classList.add("drum");
  const s: Drum = { sx: 0, k: 1e-6, sy: 0, kv: 1e-6, chroma: 0, fade: 1 };
  const render = () => {
    for (const { c, x, y } of chars) {
      const a = (x + s.sx) * s.k, b = (y + s.sy) * s.kv;
      const X = Math.sin(a) / s.k, Zx = (Math.cos(a) - 1) / s.k;
      const Y = Math.sin(b) / s.kv, Zy = (Math.cos(b) - 1) / s.kv;
      c.style.transform = `translate3d(${X - x}px,${Y - y}px,${Zx + Zy}px) rotateY(${a}rad) rotateX(${-b}rad)`;
      c.style.opacity = String(s.fade * Math.min(1, Math.max(0, Math.cos(a) * 2.5)) * Math.min(1, Math.max(0, Math.cos(b) * 2.5)));
    }
    const ch = s.chroma;
    el.style.textShadow = ch > 0.15 ? `${-ch}px 0 rgb(64 220 150 / .7), ${ch}px 0 rgb(90 120 255 / .7)` : "";
  };
  const done = () => {
    split.revert();
    Object.assign(target.style, { display: "", perspective: "", transformStyle: "" });
    el.classList.remove("drum");
    el.style.textShadow = "";
  };
  return { s, render, done, w: box.width, h: box.height };
}

/** Swing a heading in. dir 1 = from the left (scrolling down), -1 = from the right. */
export function drumIn(el: HTMLElement, dir = 1, duration = 1.05, ease = "power3.out") {
  gsap.set(el, { autoAlpha: 1 });
  const d = mount(el);
  Object.assign(d.s, { sx: -0.95 * d.w * dir, k: 1 / (0.5 * d.w), kv: 1 / (1.2 * d.h), chroma: 7, fade: 1 });
  d.render();
  return gsap.to(d.s, {
    sx: 0,
    k: 1e-6,
    kv: 1e-6,
    chroma: 0,
    duration,
    ease,
    onUpdate: d.render,
    onComplete: d.done,
    onInterrupt: d.done,
  });
}

/** Tip a heading out backwards, then hide it. */
export function drumOut(el: HTMLElement, duration = 0.6) {
  const d = mount(el);
  return gsap.to(d.s, {
    sy: -0.5 * d.h,
    kv: 1 / (0.5 * d.h),
    k: 1 / (1.4 * d.w),
    chroma: 7,
    fade: 0,
    duration,
    ease: "power1.in",
    onUpdate: d.render,
    onComplete: () => {
      d.done();
      gsap.set(el, { autoAlpha: 0 });
    },
    onInterrupt: () => {
      d.done();
      gsap.set(el, { autoAlpha: 0 });
    },
  });
}
