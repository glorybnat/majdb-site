"use client";
import { useEffect, useRef, useState } from "react";
import type { TocItem } from "@/lib/toc";

interface Props {
  items: TocItem[];
}

export function TableOfContents({ items }: Props) {
  const visible = items.filter((i) => i.depth === 2 || i.depth === 3);
  const [activeId, setActiveId] = useState<string>(visible[0]?.id ?? "");
  const observerRef = useRef<IntersectionObserver | null>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const [rail, setRail] = useState<{ y: number; h: number } | null>(null);
  const railMeasured = useRef(false);
  const idKey = visible.map((v) => v.id).join(",");

  useEffect(() => {
    if (visible.length === 0) return;
    const intersecting = new Set<string>();
    const pick = () => {
      for (const item of visible) {
        if (intersecting.has(item.id)) { setActiveId(item.id); return; }
      }
    };
    observerRef.current?.disconnect();
    observerRef.current = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) intersecting.add(e.target.id);
          else intersecting.delete(e.target.id);
        }
        pick();
      },
      { rootMargin: "0px 0px -60% 0px", threshold: 0 }
    );
    for (const item of visible) {
      const el = document.getElementById(item.id);
      if (el) observerRef.current.observe(el);
    }
    return () => observerRef.current?.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idKey]);

  // Single accent rail that slides to the active item
  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const active = list.querySelector<HTMLElement>('[data-active="true"]');
    if (!active) { setRail(null); return; }
    setRail({ y: active.offsetTop, h: active.offsetHeight });
    railMeasured.current = true;
  }, [activeId, idKey]);

  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>, id: string) => {
    e.preventDefault();
    const el = document.getElementById(id);
    if (!el) return;
    setActiveId(id);
    history.pushState(null, "", `#${id}`);
    el.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  if (visible.length === 0) return null;

  return (
    <nav aria-label="Table of contents" className="select-none">
      <p className="meta mb-3 text-[11px]">On this page</p>

      <ul ref={listRef} className="relative" style={{ borderLeft: "1px solid var(--border)" }}>
        {/* Sliding accent rail */}
        <span
          aria-hidden
          className="pointer-events-none absolute -left-px w-[2px] rounded-full"
          style={{
            background: "var(--accent)",
            top: 0,
            height: rail ? `${rail.h}px` : 0,
            transform: rail ? `translateY(${rail.y}px)` : undefined,
            opacity: rail ? 1 : 0,
            // Ref read is deliberate: no transition on the first measure, so the
            // rail appears in place instead of sliding in from the top.
            // eslint-disable-next-line react-hooks/refs
            transition: railMeasured.current
              ? "transform 0.25s cubic-bezier(0.16, 1, 0.3, 1), height 0.25s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.15s ease"
              : "none",
          }}
        />
        {visible.map((item) => {
          const isActive = activeId === item.id;
          const isH3 = item.depth === 3;
          return (
            <li key={item.id}>
              <a
                href={`#${item.id}`}
                onClick={(e) => handleClick(e, item.id)}
                title={item.text}
                data-active={isActive}
                className={[
                  "block truncate text-[12.5px] leading-[1.4] py-[5px] transition-colors duration-150",
                  isActive
                    ? "text-[color:var(--foreground)] font-medium"
                    : "text-[color:var(--fg-muted)] hover:text-[color:var(--foreground)]",
                ].join(" ")}
                style={{ paddingLeft: isH3 ? "1.5rem" : "0.75rem" }}
              >
                {item.text}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
