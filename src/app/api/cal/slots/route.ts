import { getEventTypes, getSlots } from "@/lib/cal";
import { clientIp, isValidTimeZone, rateLimited } from "@/lib/request-guard";

export const dynamic = "force-dynamic";

const DAY = /^\d{4}-\d{2}-\d{2}$/;

export async function GET(req: Request) {
  if (rateLimited(`slots:${clientIp(req)}`, 60, 60_000)) {
    return Response.json({ error: "Too many requests" }, { status: 429 });
  }
  const url = new URL(req.url);
  const event = url.searchParams.get("event") ?? "";
  const start = url.searchParams.get("start") ?? "";
  const end = url.searchParams.get("end") ?? "";
  const tz = url.searchParams.get("tz") ?? "";

  if (!DAY.test(start) || !DAY.test(end) || !isValidTimeZone(tz)) {
    return Response.json({ error: "Bad request" }, { status: 400 });
  }
  const span = (Date.parse(end) - Date.parse(start)) / 86_400_000;
  if (!(span >= 0 && span <= 42)) return Response.json({ error: "Range too long" }, { status: 400 });

  const events = await getEventTypes();
  if (!events.some((e) => e.slug === event)) return Response.json({ error: "Unknown event" }, { status: 404 });

  try {
    const slots = await getSlots(event, start, end, tz);
    return Response.json({ slots }, { headers: { "Cache-Control": "private, max-age=30" } });
  } catch {
    return Response.json({ error: "Calendar unavailable" }, { status: 502 });
  }
}
