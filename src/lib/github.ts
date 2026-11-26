/**
 * Last 7 days of GitHub contributions for the hero widget.
 *
 * Read from the public contributions fragment (the same data as the graph
 * on a GitHub profile, private work included when the profile shows it).
 * The REST events API no longer carries commit counts, and GraphQL needs a
 * token. Cached for an hour; any failure returns null and the widget hides.
 */

export type Day = { date: string; count: number };

import { siteConfig } from "@/config/site";

const USER = siteConfig.github.username;

export async function getLastSevenDays(): Promise<Day[] | null> {
  if (!USER) return null;
  try {
    const res = await fetch(`https://github.com/users/${USER}/contributions`, {
      headers: { "User-Agent": new URL(siteConfig.url).host },
      next: { revalidate: 3600 },
    });
    if (!res.ok) return null;
    const html = await res.text();

    // day cells: id + date
    const cells = new Map<string, string>();
    for (const m of html.matchAll(/data-date="(\d{4}-\d{2}-\d{2})"[^>]*?id="([^"]+)"|id="([^"]+)"[^>]*?data-date="(\d{4}-\d{2}-\d{2})"/g)) {
      const date = m[1] ?? m[4];
      const id = m[2] ?? m[3];
      cells.set(id, date);
    }
    // tooltips: "12 contributions on …" / "No contributions on …"
    const counts = new Map<string, number>();
    for (const m of html.matchAll(/for="([^"]+)"[^>]*>(No|\d+) contributions? on/g)) {
      const date = cells.get(m[1]);
      if (date) counts.set(date, m[2] === "No" ? 0 : Number(m[2]));
    }
    if (counts.size === 0) return null;

    const dates = [...counts.keys()].sort();
    const last = dates[dates.length - 1];
    const end = new Date(`${last}T00:00:00Z`);
    const days: Day[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(end);
      d.setUTCDate(end.getUTCDate() - i);
      const key = d.toISOString().slice(0, 10);
      days.push({ date: key, count: counts.get(key) ?? 0 });
    }
    return days;
  } catch {
    return null;
  }
}
