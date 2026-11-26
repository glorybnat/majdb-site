"use client";
import { useEffect, useId, useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { SIGNATURE_PATH, SIGNATURE_VIEWBOX } from "./signature-path";
import { siteConfig } from "@/config/site";

gsap.registerPlugin(useGSAP);

function prefersReduced() {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

// Wide enough to fully cover the glyph strokes as it travels, so the reveal
// reads as solid ink flowing along the path rather than a hollow outline.
const MASK_STROKE_WIDTH = 30;

// The handwritten path traces the pen route forward, then retraces it
// backward to close the filled outline. The full signature is therefore
// visible once the mask has drawn roughly the first half of the path.
const FORWARD_PASS_END = 0.45;

/** Real handwritten signature: solid ink reveals along the pen's own
 *  trajectory, triggered once when it scrolls into view. */
export function Signature() {
  const maskPathRef = useRef<SVGPathElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const maskId = useId();

  // Pre-paint state (useGSAP runs before first paint, so this never flashes)
  const { contextSafe } = useGSAP(() => {
    const path = maskPathRef.current;
    if (!path) return;
    const length = path.getTotalLength();
    // The round linecap overshoots the dash boundary by ~half the stroke
    // width, so padding the "fully hidden" offset keeps nothing peeking out
    // before the reveal starts, while still drawing to a clean 0 at the end.
    const hiddenOffset = length + MASK_STROKE_WIDTH;
    gsap.set(path, {
      attr: {
        "stroke-dasharray": length,
        "stroke-dashoffset": prefersReduced() ? 0 : hiddenOffset,
      },
    });
  }, []);

  // The reveal fires later, async, from an IntersectionObserver callback —
  // contextSafe() keeps that tween tracked by the same context so React 19's
  // dev-mode double-invoke (mount/cleanup/mount) can't orphan it mid-flight.
  useEffect(() => {
    const path = maskPathRef.current;
    const svg = svgRef.current;
    if (!path || !svg || prefersReduced()) return;

    const draw = contextSafe(() => {
      const length = path.getTotalLength();
      gsap
        .timeline()
        // Writing pass: reveal along the pen's forward trajectory
        .to(path, {
          attr: { "stroke-dashoffset": length * FORWARD_PASS_END },
          duration: 2,
          ease: "power1.inOut",
        })
        // Sweep out the (already-covered) return pass so the mask is complete
        .to(path, { attr: { "stroke-dashoffset": 0 }, duration: 0.35, ease: "power1.out" });
    });

    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        io.disconnect();
        draw();
      },
      { threshold: 0.4 }
    );
    io.observe(path);
    return () => io.disconnect();
  }, [contextSafe]);

  // No signature generated yet (see signature-path.ts)
  if (!SIGNATURE_PATH) return null;

  return (
    <svg
      ref={svgRef}
      viewBox={SIGNATURE_VIEWBOX}
      // Desktop width = mobile width × golden ratio (150 × 1.618 ≈ 243)
      className="w-[150px] sm:w-[243px] h-auto"
      aria-label={`${siteConfig.author} signature`}
      role="img"
    >
      <defs>
        <mask id={maskId}>
          <path
            ref={maskPathRef}
            d={SIGNATURE_PATH}
            fill="none"
            stroke="white"
            strokeWidth={MASK_STROKE_WIDTH}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </mask>
      </defs>
      <path d={SIGNATURE_PATH} fill="var(--foreground)" mask={`url(#${maskId})`} />
    </svg>
  );
}
