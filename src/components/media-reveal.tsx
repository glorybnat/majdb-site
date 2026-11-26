import type { ImgHTMLAttributes, VideoHTMLAttributes } from "react";

/* MDX media. Entrance is handled by the site-wide ASCII decode (images
   resolve through the dither ramp), so there is no per-element fade here. */

const frame = "rounded-[var(--radius)] border border-[color:var(--border)]";

export function RevealImg({ title, ...props }: ImgHTMLAttributes<HTMLImageElement>) {
  // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text
  const img = <img {...props} className={(props.className ? props.className + " " : "") + frame} />;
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
