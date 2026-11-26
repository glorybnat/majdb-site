"use client";
import { useEffect, useRef, useState } from "react";
import type { RefObject } from "react";
import Image from "next/image";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { AsciiReveal, AsciiSkeleton } from "ascii-reveal";
import { SITE_PRESET, REDECODE_EVENT } from "@/components/site-reveal";

gsap.registerPlugin(useGSAP);

/**
 * First-visit intro. Portrait and name paint as ASCII skeletons straight from
 * the server HTML (shown only when the head script set `html.intro`), decode
 * in once the portrait and webfont are ready, then fly into the hero while the
 * rest of the page decodes in underneath.
 *
 * phase: "skeleton" → "decode" (real content decoding) → "fly" → onDone()
 * The fly is letter by letter: each glyph of the name travels to its twin
 * in the hero (same font), so the word moves rather than morphs.
 */
export function HomeIntro({
  author,
  heroPicRef,
  heroNameRef,
  sectionRef,
  onDone,
}: {
  author: string;
  heroPicRef: RefObject<HTMLDivElement | null>;
  heroNameRef: RefObject<HTMLSpanElement | null>;
  sectionRef: RefObject<HTMLElement | null>;
  onDone: () => void;
}) {
  const [phase, setPhase] = useState<"skeleton" | "decode" | "fly">("skeleton");
  const bgRef = useRef<HTMLDivElement>(null);
  const picRef = useRef<HTMLDivElement>(null);
  const nameRef = useRef<HTMLDivElement>(null);
  const flewRef = useRef(false);

  // Hold the skeleton until the portrait (same URL as the hero's priority
  // image) and the webfont are ready, and long enough to read as a state.
  useEffect(() => {
    let cancelled = false;
    const minShown = new Promise((r) => setTimeout(r, 900));
    const img = heroPicRef.current?.querySelector("img");
    const imgReady = new Promise<void>((resolve) => {
      if (!img || (img.complete && img.naturalWidth > 0)) return resolve();
      img.addEventListener("load", () => resolve(), { once: true });
      img.addEventListener("error", () => resolve(), { once: true });
    });
    const fontsReady = document.fonts ? document.fonts.ready.then(() => undefined) : Promise.resolve();
    Promise.all([minShown, imgReady, fontsReady]).then(() => {
      if (!cancelled) setPhase((p) => (p === "skeleton" ? "decode" : p));
    });
    // Never let a slow image hang the page behind the intro
    const safety = setTimeout(() => setPhase((p) => (p === "skeleton" ? "decode" : p)), 2800);
    const hardStop = setTimeout(() => setPhase((p) => (p === "fly" ? p : "fly")), 5200);
    return () => {
      cancelled = true;
      clearTimeout(safety);
      clearTimeout(hardStop);
    };
  }, [heroPicRef]);

  // Decoded: hold the finished wordmark a beat before it travels
  const onDecoded = () => {
    setTimeout(() => setPhase((p) => (p === "fly" ? p : "fly")), 380);
  };

  useGSAP(() => {
    if (phase !== "fly" || flewRef.current) return;
    flewRef.current = true;
    const bg = bgRef.current;
    const picEl = picRef.current;
    const nameEl = nameRef.current;
    const picDst = heroPicRef.current;
    const nameDst = heroNameRef.current;
    const section = sectionRef.current;
    const heroImg = picDst?.querySelector("img");
    const text = nameDst?.firstChild;
    const chars = nameEl ? Array.from(nameEl.querySelectorAll<HTMLElement>("[data-ch]")) : [];
    if (!bg || !picEl || !nameEl || !picDst || !nameDst || !section || !heroImg || !text || text.nodeType !== Node.TEXT_NODE || !chars.length) {
      onDone();
      return;
    }

    // Glyph boxes, measured the same way on both sides (a Range over one
    // character), so a letter lands exactly on its twin in the hero. Both
    // wordmarks share the hero's font, size and tracking: letters only move.
    const range = document.createRange();
    const glyph = (node: Node, i: number) => {
      range.setStart(node, i);
      range.setEnd(node, i + 1);
      return range.getBoundingClientRect();
    };
    const moves = chars.map((el) => {
      const i = Number(el.dataset.ch);
      const from = glyph(el.firstChild!, 0);
      const to = glyph(text, i);
      return { el, dx: to.left - from.left, dy: to.top - from.top };
    });

    const ps = picEl.getBoundingClientRect();
    const pd = heroImg.getBoundingClientRect();
    const scale = pd.width / ps.width;
    const centre = (b: DOMRect) => [b.left + b.width / 2, b.top + b.height / 2];
    const [psx, psy] = centre(ps), [pdx, pdy] = centre(pd);
    // Counter-scale the corner so it lands on the hero portrait's radius
    const endRadius = parseFloat(getComputedStyle(heroImg).borderTopLeftRadius) / scale;

    // The real hero stays hidden until every letter has landed on it
    gsap.set([nameDst, picDst], { opacity: 0 });

    // Only once every letter has landed does the rest of the page decode in:
    // the decode is heavy main-thread work and would stall letters mid-air
    const land = () => {
      gsap.set(section, { opacity: 1 });
      window.dispatchEvent(new CustomEvent(REDECODE_EVENT));
      gsap.set([nameDst, picDst], { clearProps: "opacity" });
      gsap.set([picEl, nameEl], { opacity: 0 });
      onDone();
    };
    const tl = gsap.timeline({ onComplete: land });
    const TRAVEL = 1.25;
    const STAGGER = 0.05;

    // Portrait leads, swinging in on a slight tilt
    tl.to(picEl, { x: pdx - psx, y: pdy - psy, scale, borderRadius: endRadius, duration: TRAVEL + 0.1, ease: "expo.inOut" }, 0);
    tl.to(picEl, { keyframes: { "0%": { rotation: 0 }, "50%": { rotation: -5 }, "100%": { rotation: 0 } }, duration: TRAVEL + 0.1, ease: "sine.inOut" }, 0);

    // Each letter travels on its own: a wave of small hops and tilts,
    // with a touch of motion blur at full speed
    moves.forEach(({ el, dx, dy }, k) => {
      const at = 0.12 + k * STAGGER;
      const tilt = (k % 2 ? 1 : -1) * (5 + (k % 3) * 3);
      tl.to(el, { x: dx, y: dy, duration: TRAVEL, ease: "expo.inOut" }, at);
      tl.to(el, {
        keyframes: {
          "0%": { rotation: 0, yPercent: 0, filter: "blur(0px)" },
          "50%": { rotation: tilt, yPercent: -22, filter: "blur(1.5px)" },
          "100%": { rotation: 0, yPercent: 0, filter: "blur(0px)" },
        },
        duration: TRAVEL,
        ease: "sine.inOut",
      }, at);
    });

    // The cover lifts off the live background while everything is in the air
    tl.to(bg, { opacity: 0, duration: 1, ease: "power2.inOut" }, 0.4);

    // rAF pauses in hidden windows and would strand the intro mid-flight
    const watchdog = setTimeout(() => {
      if (tl.progress() < 1) tl.progress(1);
    }, 4000);
    return () => clearTimeout(watchdog);
  }, { dependencies: [phase] });

  return (
    <div className="home-intro" aria-hidden="true" data-ascii={phase === "fly" ? "skip" : undefined}>
      {/* Opaque cover under the live background (lifted above it while
          html.intro is set), so the intro sits on the site's own field */}
      <div ref={bgRef} className="fixed inset-0 z-[49] pointer-events-none" style={{ background: "var(--background)" }} />
      <div className="fixed inset-0 z-[51] flex flex-col items-center justify-center gap-4 pointer-events-none">
        <AsciiReveal
          loading={phase === "skeleton"}
          preset={SITE_PRESET}
          shimmer={false}
          lazy={false}
          onRevealComplete={onDecoded}
          className="flex flex-col items-center gap-4"
        >
          <div ref={picRef} className="rounded-[var(--radius)] overflow-hidden" style={{ width: 96, height: 96, boxShadow: "0 0 0 1px var(--border-strong)" }}>
            {phase === "skeleton" ? (
              <AsciiSkeleton rows={7} width={96} height={96} variant="dither" />
            ) : (
              <Image src="/me.jpg" alt="" width={160} height={160} className="w-24 h-24 object-cover rounded-[inherit]" priority />
            )}
          </div>
          {/* Same font, size and tracking as the hero name, split into letters
              that each fly to their twin */}
          <div ref={nameRef} className="hero-name" style={{ whiteSpace: "nowrap" }}>
            {phase === "skeleton" ? (
              <AsciiSkeleton rows={3} width={300} height={72} variant="dither" seed={7} />
            ) : (
              Array.from(author).map((c, i) =>
                c === " " ? (
                  <span key={i}> </span>
                ) : (
                  <span key={i} data-ch={i} className="inline-block will-change-transform">
                    {c}
                  </span>
                ),
              )
            )}
          </div>
        </AsciiReveal>
      </div>
    </div>
  );
}
