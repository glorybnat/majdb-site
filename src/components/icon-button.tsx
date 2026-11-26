import type { ReactNode } from "react";

/** Plain icon link: no background shape, just the glyph with a color/lift
 *  hover state (see .icon-btn in globals.css). */
export function IconButton({
  href,
  label,
  children,
}: {
  href: string;
  label: string;
  children: ReactNode;
}) {
  return (
    <a href={href} target="_blank" rel="noreferrer" aria-label={label} title={label} className="icon-btn">
      {children}
    </a>
  );
}
