import { createBooking, getEventTypes } from "@/lib/cal";
import { clientIp, isValidTimeZone, rateLimited, sameOrigin } from "@/lib/request-guard";

export const dynamic = "force-dynamic";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

type Body = {
  eventTypeId?: unknown;
  start?: unknown;
  name?: unknown;
  email?: unknown;
  notes?: unknown;
  timeZone?: unknown;
  company?: unknown; // honeypot: real people never see or fill it
};

const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

export async function POST(req: Request) {
  if (!sameOrigin(req)) return Response.json({ error: "Forbidden" }, { status: 403 });
  if (rateLimited(`book:${clientIp(req)}`, 5, 10 * 60_000)) {
    return Response.json({ error: "Too many booking attempts. Try again in a few minutes." }, { status: 429 });
  }

  let body: Body;
  try {
    body = (await req.json()) as Body;
  } catch {
    return Response.json({ error: "Bad request" }, { status: 400 });
  }

  // Bots that fill every field get a quiet fake success and no booking
  if (str(body.company, 200)) return Response.json({ booking: null }, { status: 200 });

  const name = str(body.name, 100);
  const email = str(body.email, 254);
  const notes = str(body.notes, 1500);
  const timeZone = str(body.timeZone, 64);
  const start = str(body.start, 40);
  const eventTypeId = typeof body.eventTypeId === "number" ? body.eventTypeId : NaN;

  if (!name) return Response.json({ error: "Add your name" }, { status: 400 });
  if (!EMAIL.test(email)) return Response.json({ error: "That email doesn't look right" }, { status: 400 });
  if (!isValidTimeZone(timeZone)) return Response.json({ error: "Bad time zone" }, { status: 400 });
  const startMs = Date.parse(start);
  if (!Number.isFinite(startMs) || startMs < Date.now()) {
    return Response.json({ error: "Pick a time in the future" }, { status: 400 });
  }
  const events = await getEventTypes();
  if (!events.some((e) => e.id === eventTypeId)) return Response.json({ error: "Unknown meeting type" }, { status: 400 });

  const result = await createBooking({ eventTypeId, start, name, email, notes, timeZone });
  if (result.ok) return Response.json({ booking: result.booking });

  // 409/400 from Cal usually means the slot was just taken
  const taken = /not available|already|taken|busy|no available/i.test(result.message);
  return Response.json(
    { error: taken ? "That time was just taken. Pick another one." : "Couldn't book that. Try another time.", taken },
    { status: taken ? 409 : 502 }
  );
}
