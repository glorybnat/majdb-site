import React from "react";

type CalloutProps = {
  type?: "info" | "warn" | "error" | "success";
  title?: string;
  children?: React.ReactNode;
};

/* Each callout is a tinted hairline box in its own ink. */
const inks: Record<NonNullable<CalloutProps["type"]>, { ink: string; mark: string; label: string }> = {
  info:    { ink: "var(--accent)",             mark: "i",  label: "Note" },
  warn:    { ink: "oklch(0.72 0.15 75)",       mark: "!",  label: "Heads up" },
  error:   { ink: "oklch(0.62 0.2 25)",        mark: "×",  label: "Careful" },
  success: { ink: "oklch(0.66 0.14 155)",      mark: "✓",  label: "Nice" },
};

export function Callout({ type = "info", title, children }: CalloutProps) {
  const s = inks[type] || inks.info; // Fallback to info style if type is invalid
  return (
    <div
      className="callout not-prose my-7 rounded-[var(--radius)] px-4 pt-3 pb-3.5"
      style={{
        background: `color-mix(in oklab, ${s.ink} 7%, transparent)`,
        border: `1px solid color-mix(in oklab, ${s.ink} 22%, transparent)`,
      }}
    >
      <div className="mb-1 flex items-center gap-2" style={{ color: s.ink }}>
        <span
          aria-hidden="true"
          className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full font-mono text-[11px] leading-none"
          style={{ border: `1px solid color-mix(in oklab, ${s.ink} 55%, transparent)` }}
        >
          {s.mark}
        </span>
        <span className="text-sm font-semibold">{title ?? s.label}</span>
      </div>
      <div className="text-sm leading-relaxed text-foreground/80">{children}</div>
    </div>
  );
}

export function Badge({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-block rounded-full border border-black/20 bg-black/5 px-2 py-0.5 text-xs font-medium text-foreground/70">
      {children}
    </span>
  );
}

export function YouTube({ id, title }: { id: string; title?: string }) {
  return (
    <div className="my-4 aspect-video w-full overflow-hidden rounded-[var(--radius)] border border-black/10 bg-black/5">
      <iframe
        className="h-full w-full"
        src={`https://www.youtube.com/embed/${id}`}
        title={title ?? "YouTube video"}
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
        allowFullScreen
      />
    </div>
  );
}
