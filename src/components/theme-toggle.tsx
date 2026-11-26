"use client";

import React from "react";
import { LuSun, LuMoon, LuMonitor } from "react-icons/lu";
import { REDECODE_EVENT, type RedecodeDetail } from "@/components/site-reveal";

type Pref = "light" | "system" | "dark";

const OPTIONS: { value: Pref; label: string; Icon: React.ElementType }[] = [
  { value: "light",  label: "Light mode",  Icon: LuSun },
  { value: "system", label: "System theme", Icon: LuMonitor },
  { value: "dark",   label: "Dark mode",   Icon: LuMoon },
];

const PILL_PX = 28; // matches w-7
const PAD_PX  = 2;  // matches p-0.5 (inset-y-0.5 = 2px each side)

function applyTheme(pref: Pref) {
  const resolved = pref === "system"
    ? (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light")
    : pref;
  document.documentElement.setAttribute("data-theme", resolved);
}

export function ThemeToggle() {
  const [pref, setPref] = React.useState<Pref | null>(null);

  // Read stored preference, or fall back to "system"
  React.useEffect(() => {
    const stored = localStorage.getItem("theme") as Pref | null;
    const initial: Pref =
      stored === "light" || stored === "dark" ? stored : "system";
    // Hydrate from storage after mount (the server cannot know it)
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPref(initial);

    // When in system mode, keep in sync if OS pref changes live
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onOsChange = () => {
      setPref(prev => {
        if (prev === "system") applyTheme("system");
        return prev;
      });
    };
    mq.addEventListener("change", onOsChange);
    return () => mq.removeEventListener("change", onOsChange);
  }, []);

  const pick = React.useCallback((next: Pref, origin?: RedecodeDetail) => {
    const before = document.documentElement.getAttribute("data-theme");
    applyTheme(next);
    // Re-decode the page in the new palette, from the button that was pressed
    if (document.documentElement.getAttribute("data-theme") !== before) {
      window.dispatchEvent(new CustomEvent<RedecodeDetail>(REDECODE_EVENT, { detail: origin }));
    }
    try {
      if (next === "system") localStorage.removeItem("theme");
      else localStorage.setItem("theme", next);
    } catch { /* ignore */ }
    setPref(next);
  }, []);

  // Don't render until pref is known — avoids SSR mismatch
  if (pref === null) return null;

  const idx = OPTIONS.findIndex(o => o.value === pref);
  const pillLeft = PAD_PX + idx * PILL_PX;

  return (
    <div
      role="group"
      aria-label="Theme switcher"
      className="fixed bottom-5 right-5 z-[1200] flex items-center rounded-full p-0.5"
      style={{
        background: "var(--surface)",
        border: "1px solid var(--border)",
        boxShadow: "0 2px 8px hsl(var(--shadow-tint) / 0.15)",
        backdropFilter: "blur(12px) saturate(1.4)",
        WebkitBackdropFilter: "blur(12px) saturate(1.4)",
      }}
    >
      {/* Sliding pill */}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-y-0.5 rounded-full transition-transform duration-200 ease-out"
        style={{
          width: `${PILL_PX}px`,
          background: "var(--background)",
          border: "1px solid var(--border-strong)",
          left: 0,
          transform: `translateX(${pillLeft}px)`,
        }}
      />

      {OPTIONS.map(({ value, label, Icon }) => (
        <button
          key={value}
          type="button"
          onClick={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            pick(value, { x: r.left + r.width / 2, y: r.top + r.height / 2 });
          }}
          aria-label={label}
          aria-pressed={pref === value}
          className="relative z-10 flex h-7 w-7 items-center justify-center rounded-full transition-colors duration-150"
          style={{ color: pref === value ? "var(--foreground)" : "var(--fg-muted)" }}
        >
          <Icon size={14} />
        </button>
      ))}
    </div>
  );
}
