"use client";
import { useEffect, useMemo, useRef } from "react";
import type { CSSProperties, ReactNode } from "react";
import { hashSeed, sketchArrow, type Pt } from "@/lib/sketch";

/*
 * The handwriting layer: short skewed notes in Caveat, and the one pen
 * arrow that points the hero note at the portrait. Both aria-hidden.
 */

type Tone = "muted" | "accent";
const toneVar: Record<Tone, string> = { muted: "var(--fg-muted)", accent: "var(--accent)" };

/** Draws the arrow once it scrolls into view. */
function useDrawOnView(ref: React.RefObject<Element | null>, delay = 0) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      el.setAttribute("data-drawn", "");
      return;
    }
    let t: ReturnType<typeof setTimeout> | undefined;
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        t = setTimeout(() => el.setAttribute("data-drawn", ""), delay);
        io.disconnect();
      }
    });
    io.observe(el);
    return () => {
      io.disconnect();
      if (t) clearTimeout(t);
    };
  }, [ref, delay]);
}

/** Fixed-size pen arrow, drawn inside a w×h box from `from` to `to`. */
export function SketchArrow({
  w,
  h,
  from,
  to,
  bend = 0.3,
  wobble = 1,
  seed = "arrow",
  tone = "muted",
  delay = 0,
  strokeWidth = 1.5,
  className = "",
  style,
}: {
  w: number;
  h: number;
  from: Pt;
  to: Pt;
  bend?: number;
  /** hand jitter on the shaft; 0 draws one smooth curve */
  wobble?: number;
  seed?: string | number;
  tone?: Tone;
  delay?: number;
  strokeWidth?: number;
  className?: string;
  style?: CSSProperties;
}) {
  const ref = useRef<SVGSVGElement>(null);
  useDrawOnView(ref, delay);
  const d = useMemo(() => sketchArrow(from, to, hashSeed(seed), bend, wobble), [from, to, seed, bend, wobble]);
  return (
    <svg
      ref={ref}
      aria-hidden="true"
      focusable="false"
      width={w}
      height={h}
      viewBox={`0 0 ${w} ${h}`}
      className={`sketch sketch-arrow ${className}`}
      data-trigger="view"
      style={{ color: toneVar[tone], ...style }}
    >
      {d.map((p, i) => (
        <path key={i} d={p} pathLength={1} strokeWidth={i === 0 ? strokeWidth : strokeWidth * 0.8} style={{ "--i": i } as CSSProperties} />
      ))}
    </svg>
  );
}

/** Handwritten aside. Decorative by default (the same words exist nearby or add nothing essential). */
export function HandNote({
  children,
  className = "",
  rotate = -3,
  decorative = true,
  style,
}: {
  children: ReactNode;
  className?: string;
  rotate?: number;
  decorative?: boolean;
  style?: CSSProperties;
}) {
  return (
    <span
      className={`hand-note ${className}`}
      aria-hidden={decorative || undefined}
      style={{ transform: `rotate(${rotate}deg)`, ...style }}
    >
      {children}
    </span>
  );
}
