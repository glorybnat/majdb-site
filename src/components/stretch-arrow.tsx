/**
 * Thin line arrow that stretches when its link / button is hovered or
 * focused. One SVG: the shaft scales from its tail and the open chevron
 * head slides with the tip, so they always meet cleanly (transform only,
 * fixed box, the surrounding text never moves). Styles: .sarrow in globals.css
 */
export function StretchArrow({
  dir = "right",
  size = "md",
  anchor = "tail",
  className = "",
}: {
  dir?: "right" | "left";
  size?: "sm" | "md";
  /** "tail": the tip travels out (default). "tip": the tip stays put and the
   *  shaft grows back toward the text, which slides away (pair with a
   *  .stretch-text sibling). */
  anchor?: "tail" | "tip";
  className?: string;
}) {
  return (
    <svg
      className={`sarrow sarrow-${size} ${dir === "left" ? "sarrow-left" : ""} ${anchor === "tip" ? "sarrow-tip" : ""} ${className}`}
      viewBox="0 0 34 10"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <line className="sarrow-shaft" x1="1" y1="5" x2="32.4" y2="5" />
      <path className="sarrow-head" d="M28.6 1.4 L32.4 5 L28.6 8.6" />
    </svg>
  );
}
