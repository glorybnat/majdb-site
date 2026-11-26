"use client";
import { useEffect, useId, useRef, useState } from "react";
import { IconDownload } from "@/components/icons";

import { siteConfig } from "@/config/site";

/** The PDFs to offer, from siteConfig.cvs (files live in public/) */
const CVS = siteConfig.cvs;

/** "Download CV" button with a small menu of both PDFs. Keyboard: Enter /
 *  Space / ArrowDown open it, arrows move, Escape closes and refocuses. */
export function CvMenu() {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const itemsRef = useRef<(HTMLAnchorElement | null)[]>([]);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;
    itemsRef.current[0]?.focus();
    const onDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  const onMenuKey = (e: React.KeyboardEvent) => {
    const items = itemsRef.current.filter(Boolean) as HTMLAnchorElement[];
    const i = items.indexOf(document.activeElement as HTMLAnchorElement);
    if (e.key === "Escape") {
      e.preventDefault();
      setOpen(false);
      btnRef.current?.focus();
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      items[(i + 1) % items.length]?.focus();
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      items[(i - 1 + items.length) % items.length]?.focus();
    } else if (e.key === "Tab") {
      setOpen(false);
    }
  };

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={btnRef}
        type="button"
        className="btn-secondary"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((o) => !o)}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setOpen(true);
          }
        }}
      >
        <IconDownload style={{ width: 14, height: 14 }} />
        Download CV
        <svg className="cv-chevron" data-open={open || undefined} aria-hidden="true" width="10" height="10" viewBox="0 0 10 10">
          <path d="M2 3.5 5 6.5 8 3.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      {open && (
        <div id={menuId} role="menu" aria-label="Choose a CV" className="cv-menu" onKeyDown={onMenuKey}>
          {CVS.map((cv, i) => (
            <a
              key={cv.href}
              ref={(el) => {
                itemsRef.current[i] = el;
              }}
              role="menuitem"
              href={cv.href}
              download
              className="cv-item"
              onClick={() => setOpen(false)}
            >
              <span className="min-w-0">
                <span className="block text-sm font-medium">{cv.label}</span>
                <span className="block text-xs" style={{ color: "var(--fg-muted)" }}>
                  {cv.hint}
                </span>
              </span>
              <span className="meta shrink-0">PDF</span>
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
