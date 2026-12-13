import { BANNED, numbersIn, domainsIn } from "@/lib/outreach/check";

// Tasks and deal plans: the shared shapes and the small rules that need no server.
// Pure code, so it can be tested on its own and used in the browser.

export const TASK_KINDS = [
  { id: "email", label: "E-mail" },
  { id: "call", label: "Bellen" },
  { id: "linkedin", label: "LinkedIn" },
  { id: "meeting", label: "Afspraak" },
  { id: "proposal", label: "Voorstel" },
  { id: "visit", label: "Langsgaan" },
  { id: "other", label: "Overig" },
] as const;
export type TaskKind = (typeof TASK_KINDS)[number]["id"];
export const kindLabel = (k: string) => TASK_KINDS.find((x) => x.id === k)?.label ?? "Overig";
export const isTaskKind = (k: unknown): k is TaskKind => TASK_KINDS.some((x) => x.id === k);

export type Task = {
  id: string;
  leadId: string | null;
  companyName: string | null;
  planId: string | null;
  position: number;
  title: string;
  kind: TaskKind;
  dueOn: string | null; // yyyy-mm-dd
  doneAt: string | null;
  note: string | null;
  draftSubject: string | null;
  draftBody: string | null;
  inPlanning: boolean; // false: a stappenplan step not yet put in the Planning
};

// ---------- Dates (always the Dutch calendar day, yyyy-mm-dd) ----------

export const amsterdamDay = (d = new Date()) => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Amsterdam" }).format(d);

const toDate = (day: string) => new Date(`${day}T12:00:00Z`);
const fromDate = (d: Date) => d.toISOString().slice(0, 10);

export function addDays(day: string, n: number) {
  const d = toDate(day);
  d.setUTCDate(d.getUTCDate() + n);
  return fromDate(d);
}

// Easter Sunday (Gregorian calendar, the "anonymous" method).
function easter(y: number) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31), day = ((h + l - 7 * m + 114) % 31) + 1;
  return `${y}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

// Dutch public holidays on which most companies are closed.
export function isHoliday(day: string) {
  const y = Number(day.slice(0, 4));
  const e = easter(y);
  const kings = toDate(`${y}-04-27`).getUTCDay() === 0 ? `${y}-04-26` : `${y}-04-27`;
  return [`${y}-01-01`, addDays(e, -2), addDays(e, 1), kings, `${y}-05-05`, addDays(e, 39), addDays(e, 50), `${y}-12-25`, `${y}-12-26`].includes(day);
}

// A step planned on a weekend or a Dutch public holiday moves to the next working day.
export function workday(day: string) {
  let d = day;
  for (let i = 0; i < 10; i++) {
    const w = toDate(d).getUTCDay();
    if (w !== 0 && w !== 6 && !isHoliday(d)) return d;
    d = addDays(d, 1);
  }
  return d;
}

// The date of a plan step: "day" days after the start, never in a weekend or on a public holiday.
export const stepDate = (start: string, day: number) => workday(addDays(start, Math.max(0, Math.min(120, Math.round(day)))));

export const isDay = (v: unknown): v is string => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(toDate(v).getTime());

// Monday of the week a day falls in.
export function weekStart(day: string) {
  const w = toDate(day).getUTCDay();
  return addDays(day, w === 0 ? -6 : 1 - w);
}

// Groups open tasks for the to-do list.
export type Bucket = "late" | "today" | "week" | "later" | "none";
export const BUCKETS: { id: Bucket; label: string }[] = [
  { id: "late", label: "Te laat" },
  { id: "today", label: "Vandaag" },
  { id: "week", label: "Deze week" },
  { id: "later", label: "Later" },
  { id: "none", label: "Zonder datum" },
];
export function bucketOf(dueOn: string | null, today: string): Bucket {
  if (!dueOn) return "none";
  if (dueOn < today) return "late";
  if (dueOn === today) return "today";
  return dueOn <= addDays(weekStart(today), 6) ? "week" : "later";
}

// The days shown in a month calendar: whole weeks, Monday first.
export function monthGrid(month: string): string[] {
  const first = `${month}-01`;
  const start = weekStart(first);
  const nextMonth = fromDate(new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 1, 12)));
  const days: string[] = [];
  for (let d = start; d < nextMonth || days.length % 7 !== 0; d = addDays(d, 1)) days.push(d);
  return days;
}

// ---------- Deal plan from the AI ----------

export type PlanStepInput = { title: string; kind: string; day: number; why: string; tip?: string | null; email?: { subject: string; body: string } | null; call_script?: string | null };
export type PlanStep = { title: string; kind: TaskKind; dueOn: string; note: string; draftSubject: string | null; draftBody: string | null };

const clip = (s: string | null | undefined, max: number) => (s ?? "").replace(/[ \t]+/g, " ").trim().slice(0, max);
// Small mechanical fixes (as for outreach): no exclamation marks, emoji or long dashes.
export const tidyText = (t: string) => t.replace(/\s+[—–]\s+/g, ", ").replace(/—/g, ", ").replace(/!+/g, ".").replace(/\p{Extended_Pictographic}️?/gu, "").replace(/\n{3,}/g, "\n\n").trim();
const PLACEHOLDER = /\[[^\]]{1,40}\]|\{[^}]{1,40}\}|<[a-z ]{1,30}>/i;

// Turns the AI's steps into tasks: known kinds only, dates in order and on workdays, drafts only for
// e-mail steps, at most 10 steps. Returns warnings for things the user should look at.
export function planSteps(steps: PlanStepInput[], start: string): { steps: PlanStep[]; warnings: string[] } {
  const warnings: string[] = [];
  let last = 0;
  const out = steps.slice(0, 10).map((s) => {
    const kind: TaskKind = isTaskKind(s.kind) ? s.kind : "other";
    const day = Math.max(last, Math.round(Number.isFinite(s.day) ? s.day : last));
    last = day;
    const email = kind === "email" && s.email && clip(s.email.body, 4000) ? s.email : null;
    const body = email ? tidyText(clip(email.body, 4000)) : null;
    if (body && PLACEHOLDER.test(body)) warnings.push(`In de e-mail bij "${clip(s.title, 80)}" staat nog een invulveld.`);
    const script = kind === "call" && s.call_script ? `Belscript:\n${clip(s.call_script, 1200)}` : null;
    const note = tidyText([clip(s.why, 600), script, clip(s.tip, 600)].filter(Boolean).join("\n\n"));
    return {
      title: tidyText(clip(s.title, 200)) || kindLabel(kind),
      kind,
      dueOn: stepDate(start, day),
      note,
      draftSubject: email ? tidyText(clip(email.subject, 200)) || null : null,
      draftBody: body,
    };
  }).filter((s) => s.title);
  if (out.length < 3) warnings.push("Het stappenplan is kort. Vul het gerust aan met eigen stappen.");
  return { steps: out, warnings };
}

// ---------- Checks on the drafted e-mails (same rules as outreach, simpler) ----------

const lowerNorm = (s: string) => s.toLowerCase().replace(/[‘’`´]/g, "'").replace(/\s+/g, " ");

// allowedText: the fact sheet, the company profile and the agency's own details. Returns warnings
// shown above the plan (the steps stay editable, so the user decides).
export function checkPlanEmails(steps: PlanStep[], allowedText: string, formality: "je" | "u"): string[] {
  const allowed = lowerNorm(allowedText);
  const nums = new Set(numbersIn(allowed));
  const doms = new Set(domainsIn(allowed));
  const out = new Set<string>();
  for (const s of steps) {
    const text = [s.draftSubject ?? "", s.draftBody ?? ""].join("\n");
    if (!text.trim()) continue;
    const where = `"${s.title.slice(0, 60)}"`;
    for (const n of numbersIn(text)) if (!nums.has(n)) out.add(`Het getal ${n.replace(".", ",")} in ${where} komt niet uit de gevonden gegevens. Controleer het.`);
    for (const d of domainsIn(text)) if (!doms.has(d)) out.add(`De website ${d} in ${where} komt niet uit de gevonden gegevens.`);
    const lower = lowerNorm(text);
    for (const b of BANNED) if (lower.includes(b)) out.add(`${where} bevat "${b}". Dat klinkt als een standaard verkoopmail of belooft te veel.`);
    if (formality === "je" && /\b(u|uw)\b/i.test(text)) out.add(`${where} spreekt het bedrijf ook aan met u.`);
    if (formality === "u" && /\b(je|jij|jouw|jullie)\b/i.test(text)) out.add(`${where} spreekt het bedrijf ook aan met je.`);
  }
  return [...out];
}

// "ma 14 dec", or "Vandaag" / "Morgen" / "Gisteren".
export function dayLabel(day: string, today: string) {
  if (day === today) return "Vandaag";
  if (day === addDays(today, 1)) return "Morgen";
  if (day === addDays(today, -1)) return "Gisteren";
  const sameYear = day.slice(0, 4) === today.slice(0, 4);
  return new Intl.DateTimeFormat("nl-NL", { weekday: "short", day: "numeric", month: "short", ...(sameYear ? {} : { year: "numeric" }), timeZone: "UTC" }).format(toDate(day));
}
