"use client";
import { useEffect, useRef, useSyncExternalStore } from "react";
import type { MutableRefObject } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import type { StackGroup, StackItem } from "@/config/stack";
import { HandNote, SketchArrow } from "@/components/sketch";

gsap.registerPlugin(useGSAP);

/*
 * Home "Tech I use": a full-bleed wall of hand-drawn stickers.
 *  - two rows drift in opposite directions forever (seamless: the track is
 *    rendered twice and wrapped at half its width)
 *  - page scroll speeds them up and leans them (skew from scroll velocity)
 *  - grab a row and throw it; it coasts back to its drift speed
 *  - hovering a row slows it to a crawl; a pen note follows the cursor
 *  - stickers slap onto the page when the section scrolls into view
 * Reduced motion: no drift, no entrance; the stickers simply wrap.
 */

/** visible: the wall is on screen; every loop idles when it is not. */
type Shared = { scrollV: number; skew: number; visible: boolean };

const REDUCED = "(prefers-reduced-motion: reduce)";
const subscribeReducedMotion = (cb: () => void) => {
  const mq = window.matchMedia(REDUCED);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};
const readReducedMotion = () => window.matchMedia(REDUCED).matches;


function Glyph({ item }: { item: StackItem }) {
  if (item.icon) {
    const Icon = item.icon;
    return <Icon aria-hidden="true" style={{ width: 20, height: 20 }} />;
  }
  if (item.img) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={item.img} alt="" aria-hidden="true" draggable={false} className="stack-logo" style={{ width: 24, height: 24 }} />
    );
  }
  return (
    <span aria-hidden="true" className="stack-mono relative inline-flex h-7 w-7 items-center justify-center text-[0.8rem] leading-none">
      {item.mono ?? item.name.slice(0, 2)}
    </span>
  );
}

function Sticker({ item, clone }: { item: StackItem; clone?: boolean }) {
  const body = (
    <>
      <Glyph item={item} />
      <span>{item.name}</span>
      {item.mine && (
        <HandNote rotate={-8} className="sticker-mine">
          mine
        </HandNote>
      )}
    </>
  );
  const common = {
    className: "sticker-body ht",
    "data-note": item.note,
    draggable: false,
    tabIndex: clone ? -1 : undefined,
  };
  return (
    <li className="sticker" aria-hidden={clone || undefined}>
      <span className="sticker-pop">
        {item.href ? (
          <a href={item.href} target="_blank" rel="noreferrer" {...common}>
            {body}
          </a>
        ) : (
          <span {...common}>{body}</span>
        )}
      </span>
    </li>
  );
}

function Row({
  items,
  row,
  dir,
  speed,
  shared,
}: {
  items: StackItem[];
  row: number;
  dir: 1 | -1;
  speed: number;
  shared: MutableRefObject<Shared>;
}) {
  const viewRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const view = viewRef.current;
    const track = trackRef.current;
    if (!view || !track) return;

    const st = { x: 0, v: 0, slow: 1, hover: false, focus: false, drag: false, moved: 0, lastX: 0, lastT: 0, id: -1 };
    let half = track.scrollWidth / 2;
    const ro = new ResizeObserver(() => (half = track.scrollWidth / 2));
    ro.observe(track);
    // start somewhere different per row so the two rows don't line up
    st.x = -half * (row ? 0.37 : 0.11);

    const tick = (_t: number, dtMs: number) => {
      if (!shared.current.visible && !st.drag) return;
      const dt = Math.min(dtMs, 50) / 1000;
      st.slow += ((st.hover || st.focus ? 0.12 : 1) - st.slow) * Math.min(1, dt * 6);
      const boost = 1 + Math.min(Math.abs(shared.current.scrollV) * 0.045, 7);
      if (!st.drag) {
        st.x += (dir * speed * st.slow * boost + st.v) * dt;
        st.v *= Math.pow(0.05, dt); // throw momentum fades over ~1s
      }
      if (half > 0) st.x = gsap.utils.wrap(-half, 0, st.x);
      track.style.transform = `translate3d(${st.x.toFixed(2)}px,0,0) skewX(${shared.current.skew.toFixed(2)}deg)`;
    };
    gsap.ticker.add(tick);

    // ── grab & throw ──
    const down = (e: PointerEvent) => {
      if (e.button !== 0) return;
      st.drag = true;
      st.moved = 0;
      st.lastX = e.clientX;
      st.lastT = performance.now();
      st.v = 0;
      st.id = e.pointerId;
    };
    const move = (e: PointerEvent) => {
      if (!st.drag || e.pointerId !== st.id) return;
      const now = performance.now();
      const dx = e.clientX - st.lastX;
      st.moved += Math.abs(dx);
      if (st.moved > 6 && !view.classList.contains("is-dragging")) {
        try {
          view.setPointerCapture(e.pointerId);
        } catch {
          /* pointer already gone; the drag still works without capture */
        }
        view.classList.add("is-dragging");
      }
      st.x += dx;
      const dtt = Math.max(1, now - st.lastT) / 1000;
      st.v = gsap.utils.clamp(-4000, 4000, st.v * 0.6 + (dx / dtt) * 0.4);
      st.lastX = e.clientX;
      st.lastT = now;
    };
    const up = (e: PointerEvent) => {
      if (e.pointerId !== st.id) return;
      st.drag = false;
      view.classList.remove("is-dragging");
      try {
        if (view.hasPointerCapture(e.pointerId)) view.releasePointerCapture(e.pointerId);
      } catch {
        /* ignore */
      }
      if (performance.now() - st.lastT > 80) st.v = 0; // held still before letting go: no throw
    };
    // a drag must not also open the link under the pointer
    const click = (e: MouseEvent) => {
      if (st.moved > 6) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    const enter = () => (st.hover = true);
    const leave = () => (st.hover = false);
    const fin = () => (st.focus = true);
    const fout = () => (st.focus = false);

    view.addEventListener("pointerdown", down);
    view.addEventListener("pointermove", move);
    view.addEventListener("pointerup", up);
    view.addEventListener("pointercancel", up);
    view.addEventListener("click", click, true);
    view.addEventListener("pointerenter", enter);
    view.addEventListener("pointerleave", leave);
    view.addEventListener("focusin", fin);
    view.addEventListener("focusout", fout);
    return () => {
      gsap.ticker.remove(tick);
      ro.disconnect();
      view.removeEventListener("pointerdown", down);
      view.removeEventListener("pointermove", move);
      view.removeEventListener("pointerup", up);
      view.removeEventListener("pointercancel", up);
      view.removeEventListener("click", click, true);
      view.removeEventListener("pointerenter", enter);
      view.removeEventListener("pointerleave", leave);
      view.removeEventListener("focusin", fin);
      view.removeEventListener("focusout", fout);
    };
  }, [dir, speed, row, shared]);


  return (
    <div ref={viewRef} className="marquee-view">
      <ul ref={trackRef} className="marquee-track">
        {items.map((it) => (
          <Sticker key={it.name} item={it} />
        ))}
        {items.map((it) => (
          <Sticker key={`c-${it.name}`} item={it} clone />
        ))}
      </ul>
    </div>
  );
}

/** Giant handwritten line drifting behind the stickers. */
function Backdrop({ shared }: { shared: MutableRefObject<Shared> }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let x = 0;
    const tick = (_t: number, dtMs: number) => {
      if (!shared.current.visible) return;
      const half = el.scrollWidth / 2;
      x -= (14 + Math.abs(shared.current.scrollV) * 0.6) * (Math.min(dtMs, 50) / 1000);
      if (half > 0) x = gsap.utils.wrap(-half, 0, x);
      el.style.transform = `translate3d(${x.toFixed(2)}px,-50%,0) skewX(${(shared.current.skew * 0.5).toFixed(2)}deg)`;
    };
    gsap.ticker.add(tick);
    return () => gsap.ticker.remove(tick);
  }, [shared]);
  // Serif italic words that alternate solid / outlined, with a star between
  const words = ["build it", "break it", "ship it"];
  const run = (k: string) => (
    <span key={k} className="marquee-run">
      {[0, 1, 2].flatMap((r) =>
        words.map((w, i) => (
          <span key={`${r}-${i}`} className="marquee-word">
            <em className={(r * words.length + i) % 2 ? "is-outline" : "is-solid"}>{w}</em>
            <span className="marquee-star">✳</span>
          </span>
        )),
      )}
    </span>
  );
  return (
    <div ref={ref} className="marquee-backdrop" aria-hidden="true">
      {run("a")}
      {run("b")}
    </div>
  );
}

export function StackMarquee({ groups }: { groups: StackGroup[] }) {
  const rows: [StackItem[], StackItem[]] = [
    groups.filter((g) => g.id === "build" || g.id === "data").flatMap((g) => g.items),
    groups.filter((g) => g.id !== "build" && g.id !== "data").flatMap((g) => g.items),
  ];
  const rootRef = useRef<HTMLDivElement>(null);
  const tipRef = useRef<HTMLDivElement>(null);
  const shared = useRef<Shared>({ scrollV: 0, skew: 0, visible: false });
  const still = useSyncExternalStore(subscribeReducedMotion, readReducedMotion, () => false);

  // Scroll velocity → speed boost + lean, eased so it settles smoothly
  useEffect(() => {
    if (still) return;
    let lastY = window.scrollY;
    const root = rootRef.current;
    const io = new IntersectionObserver((entries) => {
      shared.current.visible = entries.some((e) => e.isIntersecting);
    });
    if (root) io.observe(root);
    const tick = (_t: number, dtMs: number) => {
      if (!shared.current.visible) {
        lastY = window.scrollY;
        return;
      }
      const dt = Math.max(1, Math.min(dtMs, 50));
      const y = window.scrollY;
      const v = ((y - lastY) / dt) * 16; // px per ~frame
      lastY = y;
      const s = shared.current;
      s.scrollV += (v - s.scrollV) * 0.18;
      const targetSkew = gsap.utils.clamp(-9, 9, -s.scrollV * 0.35);
      s.skew += (targetSkew - s.skew) * 0.12;
    };
    gsap.ticker.add(tick);
    return () => {
      gsap.ticker.remove(tick);
      io.disconnect();
    };
  }, [still]);

  // Entrance: stickers slap onto the page, then the note scribbles in
  useGSAP(
    () => {
      const root = rootRef.current;
      if (!root || still) return;
      const pops = root.querySelectorAll<HTMLElement>(".sticker-pop");
      gsap.set(pops, { opacity: 0, yPercent: 60, rotation: () => gsap.utils.random(-6, 6) });
      const io = new IntersectionObserver(
        (entries) => {
          if (!entries.some((e) => e.isIntersecting)) return;
          io.disconnect();
          gsap.to(pops, {
            opacity: 1,
            yPercent: 0,
            rotation: 0,
            duration: 0.7,
            ease: "power3.out",
            stagger: { each: 0.012, from: "random" },
            clearProps: "transform,opacity",
          });
        },
        { rootMargin: "0px 0px -15% 0px" }
      );
      io.observe(root);
      return () => io.disconnect();
    },
    { scope: rootRef, dependencies: [still] }
  );

  // Pen note that trails the cursor with the hovered tool's one-liner
  useEffect(() => {
    const root = rootRef.current;
    const tip = tipRef.current;
    if (!root || !tip || still) return;
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const xTo = gsap.quickTo(tip, "x", { duration: 0.45, ease: "power3.out" });
    const yTo = gsap.quickTo(tip, "y", { duration: 0.45, ease: "power3.out" });
    const rTo = gsap.quickTo(tip, "rotation", { duration: 0.6, ease: "power3.out" });
    let lastX = 0;
    const move = (e: PointerEvent) => {
      xTo(e.clientX + 18);
      yTo(e.clientY + 22);
      rTo(gsap.utils.clamp(-10, 10, (e.clientX - lastX) * 0.6) - 3);
      lastX = e.clientX;
      const s = (e.target as HTMLElement).closest<HTMLElement>("[data-note]");
      if (s && !root.querySelector(".is-dragging")) {
        if (tip.dataset.for !== s.dataset.note) {
          tip.dataset.for = s.dataset.note ?? "";
          tip.querySelector("span")!.textContent = s.dataset.note ?? "";
        }
        tip.classList.add("is-on");
      } else {
        tip.classList.remove("is-on");
      }
    };
    const leave = () => tip.classList.remove("is-on");
    root.addEventListener("pointermove", move);
    root.addEventListener("pointerleave", leave);
    return () => {
      root.removeEventListener("pointermove", move);
      root.removeEventListener("pointerleave", leave);
    };
  }, [still]);

  if (still) {
    return (
      <ul className="flex flex-wrap gap-3.5">
        {[...rows[0], ...rows[1]].map((it) => (
          <Sticker key={it.name} item={it} />
        ))}
      </ul>
    );
  }

  return (
    <div ref={rootRef} className="marquee-wall" data-ascii="skip">
      {/* rows and the giant line share one box, so the line sits centred on them */}
      <div className="marquee-rows">
        <Backdrop shared={shared} />
        <Row items={rows[0]} row={0} dir={-1} speed={34} shared={shared} />
        <Row items={rows[1]} row={1} dir={1} speed={26} shared={shared} />
      </div>
      <span className="marquee-hint" aria-hidden="true">
        <SketchArrow w={48} h={30} from={[44, 6]} to={[6, 22]} bend={-0.35} seed="grab-arrow" tone="accent" delay={900} />
        <HandNote rotate={-5} className="text-[1.25rem]" style={{ color: "var(--accent)" }}>
          grab &amp; throw me
        </HandNote>
      </span>
      <div ref={tipRef} className="marquee-tip" aria-hidden="true">
        <span />
      </div>
    </div>
  );
}
