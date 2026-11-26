"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { AreaChart } from "dither-kit/area-chart";
import { Area } from "dither-kit/Area";
import type { Day } from "@/lib/github";

/*
 * Last 7 days on GitHub as a dithered area chart (dither-kit, one Bayer-dither
 * canvas). The chart mounts when the section scrolls into view so its
 * entrance sweep plays then; the total counts up alongside. A handwritten
 * note marks the busiest day, and scrubbing the chart reads out each day.
 */

// dither-kit takes hex; the site accent is an oklch() sampled from the
// portrait, so resolve it through a 1px canvas.
function cssToHex(value: string): string | null {
  const c = document.createElement("canvas");
  c.width = c.height = 1;
  const ctx = c.getContext("2d");
  if (!ctx || !value) return null;
  ctx.fillStyle = value;
  ctx.fillRect(0, 0, 1, 1);
  const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
  return `#${[r, g, b].map((n) => n.toString(16).padStart(2, "0")).join("")}`;
}

const dayName = (iso: string, style: "short" | "long") =>
  new Intl.DateTimeFormat("en", { weekday: style, timeZone: "UTC" }).format(new Date(`${iso}T12:00:00Z`));

export function GithubWeek({ days, profile }: { days: Day[]; profile: string }) {
  const total = days.reduce((n, d) => n + d.count, 0);
  const peak = days.reduce((best, d, i) => (d.count > days[best].count ? i : best), 0);
  const data = useMemo(() => days.map((d) => ({ day: dayName(d.date, "short"), count: d.count })), [days]);

  const rootRef = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);
  const [color, setColor] = useState<string | null>(null);
  const [shown, setShown] = useState(total);
  const [hover, setHover] = useState<number | null>(null);

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    setColor(cssToHex(getComputedStyle(el).getPropertyValue("--accent").trim()) ?? "#9db0e0");
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        setInView(true);
        if (still) return;
        const t0 = performance.now();
        const tick = (now: number) => {
          const t = Math.min(1, (now - t0) / 1400);
          setShown(Math.round(total * (1 - Math.pow(1 - t, 3))));
          if (t < 1) raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
      },
      { threshold: 0.4 }
    );
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [total]);

  const config = useMemo(() => (color ? { count: { label: "Contributions", color } } : null), [color]);
  const peakX = `${(peak / (days.length - 1)) * 100}%`;

  return (
    <div ref={rootRef} className="gh-week" data-ascii="skip">
      <div className="gh-plot">
        {inView && config && (
          <AreaChart
            data={data}
            config={config}
            margins={{ top: 8, right: 4, bottom: 4, left: 4 }}
            seed={7}
            interactive
            crosshair
            hoverLift
            onHoverChange={setHover}
            aria-label={`${total} GitHub contributions in the last 7 days`}
          >
            <Area dataKey="count" variant="gradient" />
          </AreaChart>
        )}
        <span
          className="gh-peak"
          data-flip={peak > days.length / 2 || undefined}
          data-hide={hover !== null || undefined}
          style={{ left: peakX }}
          aria-hidden="true"
        >
          {days[peak].count} on {dayName(days[peak].date, "long")}
        </span>
      </div>

      <ol className="gh-days" aria-hidden="true">
        {days.map((d, i) => (
          <li key={d.date} style={{ left: `${(i / (days.length - 1)) * 100}%` }} data-on={hover === i || undefined} data-today={i === days.length - 1 || undefined}>
            {dayName(d.date, "short").slice(0, 3)}
          </li>
        ))}
      </ol>

      <div className="gh-foot">
        <span className="gh-count" aria-live="polite">
          {hover === null ? shown : days[hover].count}
        </span>
        <span className="gh-sub">
          {hover === null ? "contributions · last 7 days" : `on ${dayName(days[hover].date, "long")}`}
        </span>
        <a className="gh-link link-draw" href={profile} target="_blank" rel="noreferrer">
          github ↗
        </a>
      </div>
    </div>
  );
}
