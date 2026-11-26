import type { ImgHTMLAttributes, VideoHTMLAttributes } from "react";

/* MDX media. Entrance is handled by the site-wide ASCII decode (images
   resolve through the dither ramp), so there is no per-element fade here. */

const frame = "rounded-[var(--radius)] border border-[color:var(--border)]";

/** Local raster images go through Next's image optimizer (resized, WebP or
 *  AVIF; animated images are passed through untouched). */
const OPTIMIZABLE = /^\/[^?#]+\.(jpe?g|png|webp)$/i;
const WIDTHS = [640, 750, 828, 1080, 1200, 1920];
const optimized = (src: string, w: number) => `/_next/image?url=${encodeURIComponent(src)}&w=${w}&q=75`;

export function RevealImg({ title, ...props }: ImgHTMLAttributes<HTMLImageElement>) {
  const src = typeof props.src === "string" ? props.src : undefined;
  const responsive =
    src && OPTIMIZABLE.test(src)
      ? {
          src: optimized(src, 1080),
          srcSet: WIDTHS.map((w) => `${optimized(src, w)} ${w}w`).join(", "),
          // the reading column is at most 736px wide
          sizes: "(min-width: 800px) 736px, 100vw",
        }
      : {};
  // Lazy: images further down an article load as you approach them, and
  // React does not preload lazy images when a page is prefetched
  const img = (
    // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text
    <img
      loading="lazy"
      decoding="async"
      {...props}
      {...responsive}
      className={(props.className ? props.className + " " : "") + frame}
    />
  );
  if (!title) return img;
  // Markdown title (`![alt](src "caption")`) becomes a visible caption.
  // Spans, not <figure>, because MDX wraps images in <p>.
  return (
    <span className="block">
      {img}
      <span className="mt-2 mb-6 block text-sm text-[color:var(--fg-muted)]">{title}</span>
    </span>
  );
}

export function RevealVideo(props: VideoHTMLAttributes<HTMLVideoElement>) {
  return <video {...props} className={(props.className ? props.className + " " : "") + frame} />;
}
