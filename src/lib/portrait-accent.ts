import path from "node:path";
import sharp from "sharp";

/**
 * Site accent, sampled from the portrait (public/me.jpg) at build time.
 *
 * Takes the dominant blue in the photo, keeps its hue, and rebuilds it at a
 * lightness and chroma that read well as a UI accent (a photo's blues are
 * usually pale sky tones). Replace me.jpg and the accent follows on the next
 * build. No blue in the photo: falls back to the original electric blue.
 */

const PORTRAIT = path.join(process.cwd(), "public", "me.jpg");
const FALLBACK_HUE = 258;

type OKLCH = { l: number; c: number; h: number };

function srgbToOklch(r8: number, g8: number, b8: number): OKLCH {
  const lin = (v: number) => {
    const s = v / 255;
    return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  const r = lin(r8);
  const g = lin(g8);
  const b = lin(b8);
  const l_ = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m_ = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s_ = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l_ + 0.793617785 * m_ - 0.0040720468 * s_;
  const A = 1.9779984951 * l_ - 2.428592205 * m_ + 0.4505937099 * s_;
  const B = 0.0259040371 * l_ + 0.7827717662 * m_ - 0.808675766 * s_;
  return { l: L, c: Math.hypot(A, B), h: ((Math.atan2(B, A) * 180) / Math.PI + 360) % 360 };
}

type Blue = { l: number; c: number; h: number };

/** The portrait's dominant blue: pixel-count-weighted mean over every clearly
 *  blue pixel (OKLCH hue 200–290 with some chroma). In me.jpg this lands on
 *  the navy lanyard, a dusty denim blue. */
async function portraitBlue(): Promise<Blue | null> {
  const { data } = await sharp(PORTRAIT)
    .resize(128, 128, { fit: "cover" })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  let sx = 0;
  let sy = 0;
  let sl = 0;
  let sc = 0;
  let n = 0;
  for (let i = 0; i < data.length; i += 3) {
    const { l, c, h } = srgbToOklch(data[i], data[i + 1], data[i + 2]);
    if (c < 0.03 || l < 0.15 || l > 0.95 || h < 200 || h > 290) continue;
    sx += Math.cos((h * Math.PI) / 180);
    sy += Math.sin((h * Math.PI) / 180);
    sl += l;
    sc += c;
    n++;
  }
  if (n < 40) return null; // essentially no blue in the photo
  return { l: sl / n, c: sc / n, h: ((Math.atan2(sy, sx) * 180) / Math.PI + 360) % 360 };
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export type AccentTokens = { hue: number; css: string };

let cached: Promise<AccentTokens> | null = null;

/** CSS that overrides the accent tokens in globals.css (both themes). */
export function getPortraitAccent(): Promise<AccentTokens> {
  cached ??= (async () => {
    let blue: Blue | null = null;
    try {
      blue = await portraitBlue();
    } catch {
      /* unreadable image: keep the fallback */
    }
    const hue = blue?.h ?? FALLBACK_HUE;
    const h = hue.toFixed(1);
    // Keep the photo's own character (its blues are muted, so the chroma
    // stays moderate) while pinning lightness for WCAG AA text contrast on
    // the light (#FAFAFA) and dark (#0B0B0E) backgrounds.
    const cL = blue ? clamp(blue.c * 1.9, 0.08, 0.15) : 0.17;
    const cD = blue ? clamp(blue.c * 1.6, 0.07, 0.13) : 0.14;
    const lL = blue ? clamp(blue.l + 0.08, 0.42, 0.5) : 0.52;
    const tok = (l: number, c: number, bg: number, tape: number, edge: number) => {
      const col = `${l.toFixed(3)} ${c.toFixed(3)} ${h}`;
      return `--accent: oklch(${col}); --accent-bg: oklch(${col} / ${bg}); --tape: oklch(${col} / ${tape}); --tape-edge: oklch(${col} / ${edge});`;
    };
    const light = tok(lL, cL, 0.08, 0.16, 0.22);
    const dark = tok(0.76, cD, 0.1, 0.18, 0.26);
    // html-qualified selectors outrank the plain ones in globals.css, so this
    // wins regardless of stylesheet order.
    const css =
      `html:root{${light}}` +
      `html[data-theme="dark"]{${dark}}` +
      `@media (prefers-color-scheme: dark){html:root:not([data-theme="light"]){${dark}}}`;
    return { hue, css };
  })();
  return cached;
}
