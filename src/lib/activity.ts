// Activity per week for Resultaten: leads moved to Benaderd, Gesprek and Gewonnen, from the status history.
// Pure, so it can be tested without a database.

export type Period = "maand" | "kwartaal" | "jaar";
export const PERIOD_WEEKS: Record<Period, number> = { maand: 5, kwartaal: 13, jaar: 52 };
export const PERIOD_LABELS: Record<Period, string> = { maand: "Maand", kwartaal: "Kwartaal", jaar: "Jaar" };

export type StatusEvent = { lead_id: string; to_value: string | null; created_at: string };
export type Counts = { contacted: number; meeting: number; won: number };
export type Activity = { weeks: { label: string; contacted: number; meeting: number }[]; now: Counts; before: Counts };

const WEEK = 7 * 864e5;
const KEYS = ["contacted", "meeting", "won"] as const;

export function toPeriod(v: string | undefined): Period {
  return v === "maand" || v === "jaar" ? v : "kwartaal";
}

// ISO week number, as Dutch calendars show it.
export function isoWeek(d: Date) {
  const t = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  t.setUTCDate(t.getUTCDate() + 4 - (t.getUTCDay() || 7));
  const jan1 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  return Math.ceil(((t.getTime() - jan1.getTime()) / 864e5 + 1) / 7);
}

// Weeks end at `now`; the window before has the same length, for the small "+N" numbers.
export function activity(events: StatusEvent[], period: Period, now = new Date()): Activity {
  const n = PERIOD_WEEKS[period];
  const end = now.getTime();
  const start = end - n * WEEK;
  const sets = { now: newSets(), before: newSets() };
  const perWeek = Array.from({ length: n }, () => ({ contacted: new Set<string>(), meeting: new Set<string>() }));
  for (const e of events) {
    const key = KEYS.find((k) => k === e.to_value);
    if (!key) continue;
    const at = Date.parse(e.created_at);
    if (!(at <= end) || at < start - n * WEEK) continue;
    if (at >= start) {
      sets.now[key].add(e.lead_id);
      const i = Math.min(n - 1, Math.floor((at - start) / WEEK));
      if (key !== "won") perWeek[i][key].add(e.lead_id);
    } else sets.before[key].add(e.lead_id);
  }
  return {
    weeks: perWeek.map((w, i) => ({ label: `w${isoWeek(new Date(start + (i + 1) * WEEK - 1))}`, contacted: w.contacted.size, meeting: w.meeting.size })),
    now: sizes(sets.now),
    before: sizes(sets.before),
  };
}

function newSets() { return { contacted: new Set<string>(), meeting: new Set<string>(), won: new Set<string>() }; }
function sizes(s: ReturnType<typeof newSets>): Counts { return { contacted: s.contacted.size, meeting: s.meeting.size, won: s.won.size }; }
