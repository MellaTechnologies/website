"use client";

import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { T, type Dict } from "@/lib/i18n";

const WORDS: Dict[] = [
  { en: "MELLA", am: "ሜላ" },
  { en: "RECORDS", am: "መዛግብት" },
  { en: "INVENTORY", am: "የዕቃ ክምችት" },
  { en: "BOOKINGS", am: "ቀጠሮዎች" },
  { en: "RECEIPTS", am: "ደረሰኞች" },
  { en: "PAYROLL", am: "ደመወዝ" },
  { en: "REPORTS", am: "ሪፖርቶች" },
  { en: "SALES", am: "ሽያጭ" },
  { en: "CUSTOMERS", am: "ደንበኞች" },
  { en: "ORDERS", am: "ትዕዛዞች" },
  { en: "SCHEDULES", am: "መርሐ ግብሮች" },
  { en: "CLINICS", am: "ክሊኒኮች" },
  { en: "SHOPS", am: "ሱቆች" },
  { en: "SCHOOLS", am: "ትምህርት ቤቶች" },
  { en: "TRAINING", am: "ስልጠና" },
  { en: "SUPPORT", am: "ድጋፍ" },
  { en: "DASHBOARDS", am: "ዳሽቦርዶች" },
  { en: "PAPERWORK", am: "የወረቀት ሥራ" },
  { en: "SPREADSHEETS", am: "ስፕረድሺት" },
  { en: "DIGITAL", am: "ዲጂታል" },
];

// uilora.com GravityPills (matter-js): body settings and gravity as in their source
const BODY = { restitution: 0.6, friction: 0.1, frictionAir: 0.01 };
const G = 0.001; // matter's gravity.scale × gravity 1
const GAP = 16; // px between the heading/button and the ring the pills land on
const HOVER = 36; // px around a pill that the cursor kicks it from
const KICK = [9, 15]; // px per 60 Hz step, random in range
const REST_MS = 500; // a pill can be kicked again after this
const SPILL = 160; // px the pills may hang below the section (.cta-rise clip-path), so the ring is never cut

/**
 * Word pills around the CTA (uilora.com hero "gravity pills", turned inwards). Each word is a
 * matter-js capsule with their body settings; instead of falling down onto a floor, gravity pulls it
 * towards the heading and button, so the words come in from all four sides and pile on an invisible
 * ellipse around them. Gravity acts along the ellipse's normal, so a pill stays where it lands rather
 * than sliding to the ends. The cursor kicks nearby pills away with a random sideways share and spin:
 * they scatter and fall back onto a new spot on the ring. Starts as the CTA comes into view; sm and up
 * (as uilora); off under reduced motion. Decorative (aria-hidden), and pointer-events never reach it.
 */
export function CtaPills() {
  const layer = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const box = layer.current!;
    const sec = box.parentElement!;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !window.matchMedia("(min-width: 40rem)").matches) return;
    gsap.registerPlugin(ScrollTrigger);
    let stop = () => {};
    let dead = false;

    const start = async () => {
      const [{ default: M }] = await Promise.all([import("matter-js"), document.fonts.ready]); // sized by the loaded face
      if (dead) return;
      const els = [...box.querySelectorAll<HTMLElement>(".cta-pill")];
      const engine = M.Engine.create({ gravity: { x: 0, y: 0 } });

      // the ellipse around heading and button, in layer coordinates: encloses their box (a = w·√2)
      let cx = 0, cy = 0, a = 1, b = 1;
      let core: Matter.Body | null = null;
      const measure = () => {
        const o = box.getBoundingClientRect();
        const h = sec.querySelector("h2"), btn = sec.querySelector(".move-btn");
        const r = [h, btn].filter(Boolean).map((e) => e!.getBoundingClientRect());
        if (h) {
          // the text itself, narrower than the heading block (and its split lines, as wide as the block):
          // the letter masks once the rise has split it (they stay put while the letters move), else the text
          const masks = [...h.querySelectorAll(".rise-g-mask")].map((m) => m.getBoundingClientRect());
          const range = document.createRange();
          range.selectNodeContents(h);
          const q = (masks.length ? masks : [...range.getClientRects()]).filter((x) => x.width > 0);
          if (q.length) {
            const l = Math.min(...q.map((x) => x.left)), rr = Math.max(...q.map((x) => x.right));
            r[0] = new DOMRect(l, r[0].top, rr - l, r[0].height);
          }
        }
        const l = Math.min(...r.map((q) => q.left)), rt = Math.max(...r.map((q) => q.right));
        const t = Math.min(...r.map((q) => q.top)), bt = Math.max(...r.map((q) => q.bottom));
        cx = (l + rt) / 2 - o.left;
        cy = (t + bt) / 2 - o.top;
        // the ellipse through the box's corners that clears it by the same g at the sides and at top and
        // bottom: (w/(w+g))² + (h/(h+g))² = 1, solved by halving
        const w = (rt - l) / 2, hh = (bt - t) / 2;
        let lo = 0, hi = w + hh;
        for (let k = 0; k < 40; k++) {
          const g = (lo + hi) / 2;
          if ((w / (w + g)) ** 2 + (hh / (hh + g)) ** 2 > 1) lo = g;
          else hi = g;
        }
        a = w + hi + GAP;
        b = hh + hi + GAP;
        if (core) M.Composite.remove(engine.world, core);
        core = M.Bodies.circle(cx, cy, b, { isStatic: true }, 64);
        M.Body.scale(core, a / b, 1);
        M.Composite.add(engine.world, core);
      };
      measure();

      // one capsule per word, sized to the word as shown (the language switch rebuilds them)
      const capsule = (el: HTMLElement, x: number, y: number, angle = 0) => {
        const w = el.offsetWidth, h = el.offsetHeight;
        const body = M.Bodies.rectangle(x, y, w, h, { ...BODY, chamfer: { radius: h / 2 }, angle });
        return { el, body, w, h, kicked: 0 };
      };
      // spots evenly spaced along the ring (by arc length: even angles would crowd the narrow ends), in
      // random order; each word starts off the edge on its spot's side, 50–550px out (uilora drops
      // theirs from 50–550px above the top)
      const W = box.clientWidth, H = box.clientHeight;
      const arc = [0];
      for (let k = 1; k <= 360; k++) {
        const t0 = ((k - 1) / 360) * Math.PI * 2, t1 = (k / 360) * Math.PI * 2;
        arc.push(arc[k - 1] + Math.hypot(a * (Math.cos(t1) - Math.cos(t0)), b * (Math.sin(t1) - Math.sin(t0))));
      }
      const at = (f: number) => {
        const want = (((f % 1) + 1) % 1) * arc[360], k = arc.findIndex((v) => v >= want);
        return (Math.max(k, 1) / 360) * Math.PI * 2;
      };
      const spots = gsap.utils.shuffle(els.map((_, i) => at((i + (Math.random() - 0.5) * 0.4) / els.length)));
      const pills = els.map((el, i) => {
        const dx = Math.cos(spots[i]) * a, dy = Math.sin(spots[i]) * b, len = Math.hypot(dx, dy);
        const ux = dx / len, uy = dy / len;
        const edge = Math.min(ux ? (ux > 0 ? W - cx : cx) / Math.abs(ux) : Infinity, uy ? (uy > 0 ? H - cy : cy) / Math.abs(uy) : Infinity);
        const d = edge + el.offsetWidth / 2 + 50 + Math.random() * 500 + (uy > 0 ? SPILL : 0); // out of sight below too
        return capsule(el, cx + ux * d, cy + uy * d, Math.random() * Math.PI * 2);
      });
      M.Composite.add(engine.world, pills.map((p) => p.body));

      M.Events.on(engine, "beforeUpdate", () => {
        for (const { body } of pills) {
          const gx = (body.position.x - cx) / (a * a), gy = (body.position.y - cy) / (b * b);
          const l = Math.hypot(gx, gy) || 1;
          M.Body.applyForce(body, body.position, { x: (-gx / l) * body.mass * G, y: (-gy / l) * body.mass * G });
        }
      });

      const paint = () => {
        for (const p of pills) {
          const { x, y } = p.body.position;
          p.el.style.transform = `translate(${x - p.w / 2}px, ${y - p.h / 2}px) rotate(${p.body.angle}rad)`;
        }
      };
      const runner = M.Runner.create();
      M.Events.on(runner, "afterTick", paint);
      M.Runner.run(runner, engine);
      paint();
      box.dataset.on = "";

      // the cursor scatters the pills it touches: away from it, partly sideways, spinning
      const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
      const move = (e: PointerEvent) => {
        const o = box.getBoundingClientRect(), mx = e.clientX - o.left, my = e.clientY - o.top, now = performance.now();
        for (const p of pills) {
          if (now - p.kicked < REST_MS) continue;
          // distance from the cursor to the capsule's core segment, in its own frame
          const { x, y } = p.body.position, c = Math.cos(-p.body.angle), s = Math.sin(-p.body.angle);
          const lx = (mx - x) * c - (my - y) * s, ly = (mx - x) * s + (my - y) * c;
          const half = Math.max(0, p.w / 2 - p.h / 2);
          if (Math.hypot(lx - Math.max(-half, Math.min(half, lx)), ly) > p.h / 2 + HOVER) continue;
          p.kicked = now;
          const dx = x - mx, dy = y - my, l = Math.hypot(dx, dy) || 1, side = (Math.random() - 0.5) * 2;
          const v = gsap.utils.random(KICK[0], KICK[1]);
          M.Body.setVelocity(p.body, { x: (dx / l - (dy / l) * side) * v, y: (dy / l + (dx / l) * side) * v });
          M.Body.setAngularVelocity(p.body, (Math.random() - 0.5) * 0.4);
        }
      };
      if (fine) sec.addEventListener("pointermove", move);

      // a language switch resizes the heading and the words: refit the ring, and swap each capsule for
      // one of the new size in the same pose
      const relang = () =>
        requestAnimationFrame(() => {
          measure();
          pills.forEach((p, i) => {
            const n = capsule(p.el, p.body.position.x, p.body.position.y, p.body.angle);
            M.Body.setVelocity(n.body, p.body.velocity);
            M.Composite.remove(engine.world, p.body);
            M.Composite.add(engine.world, n.body);
            pills[i] = n;
          });
        });
      const mo = new MutationObserver(relang);
      mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-lang"] });
      // the ring follows the layout; the engine sleeps while the CTA is off screen
      let raf = 0;
      const ro = new ResizeObserver(() => (cancelAnimationFrame(raf), (raf = requestAnimationFrame(measure))));
      ro.observe(box);
      const io = new IntersectionObserver(([e]) => (runner.enabled = e.isIntersecting));
      io.observe(sec);

      stop = () => {
        sec.removeEventListener("pointermove", move);
        mo.disconnect();
        ro.disconnect();
        io.disconnect();
        cancelAnimationFrame(raf);
        M.Runner.stop(runner);
        M.Events.off(runner, "afterTick", paint);
        M.Engine.clear(engine);
        els.forEach((el) => (el.style.transform = ""));
        delete box.dataset.on;
      };
    };

    const st = ScrollTrigger.create({ trigger: sec, start: "top 30%", once: true, onEnter: () => void start() });
    return () => {
      dead = true;
      st.kill();
      stop();
    };
  }, []);

  return (
    <div ref={layer} aria-hidden className="cta-pills">
      {WORDS.map((w) => (
        <span key={w.en} className="cta-pill">
          <T en={w.en} am={w.am} />
        </span>
      ))}
    </div>
  );
}
