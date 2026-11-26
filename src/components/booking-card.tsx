"use client";
import { siteConfig } from "@/config/site";
import { useEffect, useMemo, useRef, useState } from "react";
import type { CalEvent } from "@/lib/cal";
import { HandNote } from "@/components/sketch";
import { StretchArrow } from "@/components/stretch-arrow";

/*
 * Book a call: a hand-drawn booking flow on top of Cal.com (API routes in
 * app/api/cal). Length → day → time → details → done. Times are shown and
 * requested in the visitor's own time zone.
 */

type Slots = Record<string, string[]>;
type Step = "pick" | "details" | "done";

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

const pad = (n: number) => String(n).padStart(2, "0");
const key = (y: number, m: number, d: number) => `${y}-${pad(m + 1)}-${pad(d)}`;

/** Today's YYYY-MM-DD in a given time zone */
function todayIn(tz: string) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
}

function useTimeZone() {
  const [tz, setTz] = useState("UTC");
  useEffect(() => {
    // The server cannot know the visitor's zone; read it once after mount
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setTz(Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC");
  }, []);
  return tz;
}

export function BookingCard({ events }: { events: CalEvent[] }) {
  const tz = useTimeZone();
  const [event, setEvent] = useState<CalEvent | undefined>(events[events.length - 1]);
  const [month, setMonth] = useState<{ y: number; m: number } | null>(null);
  const [slots, setSlots] = useState<Slots>({});
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [day, setDay] = useState<string | null>(null);
  const [time, setTime] = useState<string | null>(null);
  const [step, setStep] = useState<Step>("pick");
  const [sending, setSending] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [booked, setBooked] = useState<{ start: string; email: string } | null>(null);
  const cache = useRef(new Map<string, Slots>());
  const formRef = useRef<HTMLFormElement>(null);

  const today = useMemo(() => todayIn(tz), [tz]);

  // Start on the current month in the visitor's zone
  useEffect(() => {
    const [y, m] = today.split("-").map(Number);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMonth((cur) => cur ?? { y, m: m - 1 });
  }, [today]);

  // Fetch the visible month's slots (cached per event + month + zone)
  useEffect(() => {
    if (!event || !month) return;
    const first = key(month.y, month.m, 1);
    const last = key(month.y, month.m, new Date(month.y, month.m + 1, 0).getDate());
    const start = first < today ? today : first;
    const cacheKey = `${event.slug}|${first}|${tz}`;
    const hit = cache.current.get(cacheKey);
    if (hit) {
      setSlots(hit);
      return;
    }
    const ctrl = new AbortController();
    setLoading(true);
    setLoadError(false);
    const qs = new URLSearchParams({ event: event.slug, start, end: last, tz });
    fetch(`/api/cal/slots?${qs}`, { signal: ctrl.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((j: { slots: Slots }) => {
        cache.current.set(cacheKey, j.slots);
        setSlots(j.slots);
      })
      .catch((e) => {
        if (e?.name !== "AbortError") setLoadError(true);
      })
      .finally(() => setLoading(false));
    return () => ctrl.abort();
  }, [event, month, tz, today]);

  // Keep a sensible day selected: the first one with times this month
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDay((d) => (d && slots[d]?.length ? d : Object.keys(slots).sort().find((k) => slots[k].length) ?? null));
    setTime(null);
  }, [slots]);

  const fmtTime = useMemo(
    () => new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit", timeZone: tz }),
    [tz]
  );
  const fmtDay = useMemo(
    () => new Intl.DateTimeFormat(undefined, { weekday: "long", month: "long", day: "numeric", timeZone: "UTC" }),
    []
  );
  const fmtFull = useMemo(
    () => new Intl.DateTimeFormat(undefined, { weekday: "long", month: "long", day: "numeric", hour: "numeric", minute: "2-digit", timeZone: tz }),
    [tz]
  );
  const dayLabel = (k: string) => fmtDay.format(new Date(`${k}T12:00:00Z`));

  if (!events.length || !event) {
    return (
      <div className="booking card p-6 text-sm" style={{ color: "var(--fg-muted)" }}>
        Booking is unavailable right now. Email <a className="link-draw" href={`mailto:${siteConfig.email}`}>{siteConfig.email}</a> instead.
      </div>
    );
  }

  const monthLabel = month
    ? new Intl.DateTimeFormat(undefined, { month: "long", year: "numeric", timeZone: "UTC" }).format(Date.UTC(month.y, month.m, 1))
    : "";
  const [ty, tm] = today.split("-").map(Number);
  const atCurrentMonth = !!month && month.y === ty && month.m === tm - 1;
  const shiftMonth = (by: number) =>
    setMonth((cur) => {
      if (!cur) return cur;
      const d = new Date(Date.UTC(cur.y, cur.m + by, 1));
      return { y: d.getUTCFullYear(), m: d.getUTCMonth() };
    });

  const cells: (string | null)[] = [];
  if (month) {
    const lead = new Date(Date.UTC(month.y, month.m, 1)).getUTCDay();
    const days = new Date(Date.UTC(month.y, month.m + 1, 0)).getUTCDate();
    for (let i = 0; i < lead; i++) cells.push(null);
    for (let d = 1; d <= days; d++) cells.push(key(month.y, month.m, d));
  }

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!time || sending) return;
    const f = new FormData(e.currentTarget);
    setSending(true);
    setFormError(null);
    try {
      const res = await fetch("/api/cal/book", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          eventTypeId: event.id,
          start: time,
          name: f.get("name"),
          email: f.get("email"),
          notes: f.get("notes"),
          company: f.get("company"),
          timeZone: tz,
        }),
      });
      const j = (await res.json().catch(() => ({}))) as { error?: string; taken?: boolean };
      if (!res.ok) {
        setFormError(j.error ?? "Couldn't book that. Try another time.");
        if (j.taken) {
          // The slot is gone: drop the cached month and send them back to pick again
          cache.current.clear();
          setMonth((m) => (m ? { ...m } : m));
          setStep("pick");
        }
        return;
      }
      setBooked({ start: time, email: String(f.get("email") ?? "") });
      setStep("done");
    } catch {
      setFormError("Network error. Check your connection and try again.");
    } finally {
      setSending(false);
    }
  };

  const daySlots = day ? slots[day] ?? [] : [];

  return (
    <div className="booking card" data-ascii="skip">
      {/* Ticket header: who, how long, and where you are in the flow */}
      <div className="booking-head">
        <div className="flex min-w-0 items-baseline gap-3">
          <span className="booking-title">A call with {siteConfig.author.split(" ")[0]}</span>
          <span className="meta truncate">{event.length} min · {event.where}</span>
        </div>
        <ol className="booking-steps" aria-label="Booking steps">
          {(["pick", "details", "done"] as const).map((s, i) => {
            const at = ["pick", "details", "done"].indexOf(step);
            return (
              <li key={s} data-on={i === at || undefined} data-past={i < at || undefined} aria-current={i === at ? "step" : undefined}>
                <span className="booking-step-n">{String(i + 1).padStart(2, "0")}</span>
                {s === "pick" ? "Time" : s === "details" ? "Details" : "Booked"}
              </li>
            );
          })}
        </ol>
      </div>

      {step === "pick" && (
        <div className="booking-step">
          {/* Meeting length + where */}
          <div className="flex flex-wrap items-center justify-between gap-3 px-5 pt-5 sm:px-6">
            <div className="flex items-center gap-2" role="radiogroup" aria-label="Meeting length">
              {events.map((ev) => (
                <button
                  key={ev.id}
                  type="button"
                  role="radio"
                  aria-checked={ev.id === event.id}
                  onClick={() => {
                    setEvent(ev);
                    setTime(null);
                  }}
                  className="booking-chip"
                  data-on={ev.id === event.id || undefined}
                >
                  {ev.length} min
                </button>
              ))}
            </div>
            <p className="meta">
              Times in {tz.replace(/_/g, " ")}
            </p>
          </div>

          <div className="grid gap-6 px-5 pb-6 pt-5 sm:px-6 md:grid-cols-[minmax(0,1fr)_13rem]">
            {/* Calendar */}
            <div>
              <div className="mb-3 flex items-center justify-between">
                <span className="relative text-sm font-medium">
                  {monthLabel}
                </span>
                <div className="flex items-center gap-1">
                  <button type="button" className="booking-nav" onClick={() => shiftMonth(-1)} disabled={atCurrentMonth} aria-label="Previous month">
                    <StretchArrow dir="left" size="sm" />
                  </button>
                  <button type="button" className="booking-nav" onClick={() => shiftMonth(1)} aria-label="Next month">
                    <StretchArrow size="sm" />
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-7 gap-1 text-center" role="grid" aria-label={monthLabel} aria-busy={loading}>
                {WEEKDAYS.map((w) => (
                  <span key={w} className="meta pb-1 text-[11px]" aria-hidden="true">
                    {w}
                  </span>
                ))}
                {cells.map((k, i) => {
                  if (!k) return <span key={`e${i}`} />;
                  const open = (slots[k]?.length ?? 0) > 0;
                  const selected = k === day;
                  return (
                    <button
                      key={k}
                      type="button"
                      disabled={!open}
                      onClick={() => {
                        setDay(k);
                        setTime(null);
                      }}
                      aria-pressed={selected}
                      aria-label={`${dayLabel(k)}${open ? `, ${slots[k].length} times` : ", no times"}`}
                      className="booking-day"
                      data-open={open || undefined}
                      data-today={k === today || undefined}
                      data-on={selected || undefined}
                    >
                      {Number(k.slice(-2))}
                    </button>
                  );
                })}
              </div>
              <p className="meta mt-3 min-h-5" aria-live="polite">
                {loading ? "Checking the calendar…" : loadError ? "Couldn't load times. Try again in a moment." : ""}
              </p>
            </div>

            {/* Times for the selected day */}
            <div className="min-w-0">
              <p className="mb-3 text-sm font-medium">{day ? dayLabel(day) : "Pick a day"}</p>
              <ul className="booking-times" aria-label="Available times">
                {daySlots.map((s) => (
                  <li key={s}>
                    <button
                      type="button"
                      className="booking-time"
                      data-on={s === time || undefined}
                      onClick={() => {
                        setTime(s);
                        setFormError(null);
                        setStep("details");
                      }}
                    >
                      {fmtTime.format(new Date(s))}
                    </button>
                  </li>
                ))}
                {day && !loading && daySlots.length === 0 && <li className="meta">No times left this day</li>}
              </ul>
            </div>
          </div>
        </div>
      )}

      {step === "details" && time && (
        <form ref={formRef} onSubmit={submit} className="booking-step px-5 py-6 sm:px-6" noValidate={false}>
          <button type="button" className="crumb-back mb-5 inline-flex items-center gap-2 text-sm font-medium" onClick={() => setStep("pick")}>
            <StretchArrow dir="left" size="sm" /> Change time
          </button>
          <p className="booking-date">
            {fmtFull.format(new Date(time))}
          </p>
          <p className="meta mt-1">
            {event.length} min · {event.where} · {tz.replace(/_/g, " ")}
          </p>

          <div className="mt-6 grid gap-5 sm:grid-cols-2">
            <label className="booking-field">
              <span>Name</span>
              <input name="name" required maxLength={100} autoComplete="name" />
            </label>
            <label className="booking-field">
              <span>Email</span>
              <input name="email" type="email" required maxLength={254} autoComplete="email" />
            </label>
            <label className="booking-field sm:col-span-2">
              <span>What should we talk about?</span>
              <textarea name="notes" rows={3} maxLength={1500} placeholder="A project, an idea, or just hello" />
            </label>
            {/* Honeypot: hidden from people and screen readers */}
            <input name="company" tabIndex={-1} autoComplete="off" aria-hidden="true" className="booking-hp" />
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-4">
            <button type="submit" className="booking-submit" disabled={sending}>
              {sending ? "Booking…" : "Confirm booking"}
            </button>
            <p className="meta" role="alert">
              {formError}
            </p>
          </div>
        </form>
      )}

      {step === "done" && booked && (
        <div className="booking-step flex flex-col items-start gap-3 px-5 py-8 sm:px-6" role="status">
          <svg className="booking-check" viewBox="0 0 52 52" aria-hidden="true">
            <circle cx="26" cy="26" r="23" />
            <path d="M15 27.5l7.5 7L37.5 19" />
          </svg>
          <span className="booking-date">
            See you {fmtFull.format(new Date(booked.start))}
          </span>
          <p className="text-sm" style={{ color: "var(--fg-muted)" }}>
            {booked.email ? `The ${event.where} invite is on its way to ${booked.email}.` : "The invite is on its way."}
          </p>
          <HandNote rotate={-3} className="text-[1.25rem]" style={{ color: "var(--accent)" }}>
            talk soon
          </HandNote>
        </div>
      )}
    </div>
  );
}
