"use client";
import { useEffect } from "react";

/** Feeds the pointer position into any hovered `.ht` element as --mx/--my,
 *  which the CSS uses to centre a halftone dot spotlight under the cursor.
 *  One passive listener for the whole site. */
export function HalftoneSpot() {
  useEffect(() => {
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    let el: HTMLElement | null = null;
    const onMove = (e: PointerEvent) => {
      const t = (e.target as Element | null)?.closest?.<HTMLElement>(".ht") ?? null;
      el = t;
      if (!el) return;
      const r = el.getBoundingClientRect();
      el.style.setProperty("--mx", `${e.clientX - r.left}px`);
      el.style.setProperty("--my", `${e.clientY - r.top}px`);
    };
    document.addEventListener("pointermove", onMove, { passive: true });
    return () => document.removeEventListener("pointermove", onMove);
  }, []);
  return null;
}
