"use client";
import { useEffect, useLayoutEffect, useRef } from "react";
import type { PropsWithChildren } from "react";
import { usePathname } from "next/navigation";
import { createAsciiReveal } from "ascii-reveal/core";
import type { AsciiRevealController, Preset } from "ascii-reveal/core";

/**
 * Site-wide decode: text arrives through the `terminal` scramble (binary-ish
 * glyphs led by a block cursor), images resolve through the `dither` block
 * ramp in their own colours. One preset object carries both, because the
 * engine reads `scramble`/`cursor` for text and `ramp`/`color`/`cells` for media.
 */
export const SITE_PRESET: Preset = {
  ramp: " ░▒▓█",
  scramble: "01<>/\\{}[]|_=+-;:",
  mode: "random",
  color: "source",
  cells: [20, 14, 10, 7, 5],
  tick: 40,
  cursor: "█",
};

/** Fired by the theme switcher so the page re-decodes in the new palette. */
export const REDECODE_EVENT = "site:redecode";
export type RedecodeDetail = { x: number; y: number };

const useIsoLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

/** A page that runs its own entrance (the home intro) calls this from a
 *  layout effect; child layout effects run before SiteReveal's, so the next
 *  route reveal is skipped and the page triggers REDECODE_EVENT itself. */
let deferNext = false;
export function deferNextReveal() {
  deferNext = true;
}

export function SiteReveal({ children }: PropsWithChildren) {
  const pathname = usePathname();
  const rootRef = useRef<HTMLElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const ctrlRef = useRef<AsciiRevealController | null>(null);

  // One controller for the lifetime of the layout; every reveal re-measures
  // whatever page is currently mounted inside <main>.
  useIsoLayoutEffect(() => {
    const root = rootRef.current;
    const overlay = overlayRef.current;
    if (!root || !overlay) return;
    ctrlRef.current = createAsciiReveal(root, {
      overlay,
      preset: SITE_PRESET,
      duration: "fast",
      origin: "top-left",
      surfaces: '[data-ascii="surface"], .card',
      fades: '[data-ascii="fade"], .pressable',
      lazy: true,
    });
    return () => {
      ctrlRef.current?.destroy();
      ctrlRef.current = null;
    };
  }, []);

  // Decode on first load and on every route change. Runs before paint, so the
  // freshly committed page never flashes in its final state first. The boot
  // attribute (server-rendered, hidden by CSS) is dropped right before the
  // reveal measures, in the same frame.
  useIsoLayoutEffect(() => {
    const root = rootRef.current;
    const ctrl = ctrlRef.current;
    if (!root) return;
    root.removeAttribute("data-site-boot");
    if (deferNext) {
      deferNext = false;
      return;
    }
    ctrl?.reveal({ origin: "top-left" });
  }, [pathname]);

  // Theme switch: re-decode from the button that was pressed.
  useEffect(() => {
    const onRedecode = (e: Event) => {
      const d = (e as CustomEvent<RedecodeDetail>).detail;
      ctrlRef.current?.reveal(d ? { origin: { x: d.x, y: d.y } } : undefined);
    };
    window.addEventListener(REDECODE_EVENT, onRedecode);
    return () => window.removeEventListener(REDECODE_EVENT, onRedecode);
  }, []);

  return (
    <main
      ref={rootRef}
      id="main-content"
      className="pt-6"
      style={{ position: "relative" }}
      data-site-boot=""
    >
      {children}
      <div ref={overlayRef} className="ar-overlay" aria-hidden="true" />
    </main>
  );
}
