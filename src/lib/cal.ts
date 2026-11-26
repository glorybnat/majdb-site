import { siteConfig } from "@/config/site";

/**
 * Server-side Cal.com API v2 client for the booking card.
 *
 * Public event types, slots and attendee bookings need no API key. If
 * CAL_API_KEY is set it is sent anyway (higher rate limits). Responses are
 * reduced to whitelisted fields before they reach the browser: the raw
 * event-type payload also carries account metadata (billing ids etc.).
 */

const API = "https://api.cal.com/v2";

function headers(version: string): HeadersInit {
  const h: Record<string, string> = { "cal-api-version": version };
  const key = process.env.CAL_API_KEY;
  if (key) h.Authorization = `Bearer ${key}`;
  return h;
}

export type CalEvent = {
  id: number;
  slug: string;
  title: string;
  length: number;
  description: string;
  /** e.g. "Google Meet" */
  where: string;
};

const LOCATION_NAMES: Record<string, string> = {
  "google-meet": "Google Meet",
  zoom: "Zoom",
  "cal-video": "Cal Video",
  "daily-video": "Cal Video",
  "office365-video": "Microsoft Teams",
};

type RawEvent = {
  id: number;
  slug: string;
  title: string;
  lengthInMinutes: number;
  description?: string;
  hidden?: boolean;
  locations?: { type: string; integration?: string }[];
};

/** Public event types, shortest first. Cached for an hour; [] on failure. */
export async function getEventTypes(): Promise<CalEvent[]> {
  if (!siteConfig.cal.username) return [];
  try {
    const res = await fetch(`${API}/event-types?username=${encodeURIComponent(siteConfig.cal.username)}`, {
      headers: headers("2024-06-14"),
      next: { revalidate: 3600 },
    });
    if (!res.ok) return [];
    const json = (await res.json()) as { data?: RawEvent[] };
    return (json.data ?? [])
      .filter((e) => !e.hidden)
      .map((e) => {
        const loc = e.locations?.[0];
        return {
          id: e.id,
          slug: e.slug,
          title: e.title,
          length: e.lengthInMinutes,
          description: e.description ?? "",
          where: (loc?.integration && LOCATION_NAMES[loc.integration]) || "Online",
        };
      })
      .sort((a, b) => a.length - b.length);
  } catch {
    return [];
  }
}

/** Available start times (ISO strings) grouped by YYYY-MM-DD in `timeZone`. */
export async function getSlots(slug: string, start: string, end: string, timeZone: string) {
  const qs = new URLSearchParams({
    eventTypeSlug: slug,
    username: siteConfig.cal.username,
    start,
    end,
    timeZone,
  });
  const res = await fetch(`${API}/slots?${qs}`, { headers: headers("2024-09-04"), cache: "no-store" });
  if (!res.ok) throw new Error(`slots ${res.status}`);
  const json = (await res.json()) as { data?: Record<string, { start: string }[]> };
  const out: Record<string, string[]> = {};
  for (const [day, list] of Object.entries(json.data ?? {})) out[day] = list.map((s) => s.start);
  return out;
}

export type BookingInput = {
  eventTypeId: number;
  start: string;
  name: string;
  email: string;
  notes: string;
  timeZone: string;
};

export type BookingResult =
  | { ok: true; booking: { uid: string; start: string; end: string } }
  | { ok: false; status: number; message: string };

export async function createBooking(b: BookingInput): Promise<BookingResult> {
  const res = await fetch(`${API}/bookings`, {
    method: "POST",
    headers: { ...headers("2024-08-13"), "Content-Type": "application/json" },
    cache: "no-store",
    body: JSON.stringify({
      start: new Date(b.start).toISOString(),
      eventTypeId: b.eventTypeId,
      attendee: { name: b.name, email: b.email, timeZone: b.timeZone, language: "en" },
      bookingFieldsResponses: b.notes ? { notes: b.notes } : {},
      metadata: { source: new URL(siteConfig.url).host },
    }),
  });
  const json = (await res.json().catch(() => ({}))) as {
    data?: { uid: string; start: string; end: string };
    error?: { message?: string };
  };
  if (res.ok && json.data) {
    const { uid, start, end } = json.data;
    return { ok: true, booking: { uid, start, end } };
  }
  return { ok: false, status: res.status, message: json.error?.message ?? "Booking failed" };
}
