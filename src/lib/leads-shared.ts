// Lead types, pipeline steps, filtering and the company timeline. Pure: used by server pages,
// client components and tests alike.

import type { SignalType } from "@/components/SignalBadge";

export const STATUSES = ["new", "saved", "contacted", "meeting", "won", "lost"] as const;
export type LeadStatus = (typeof STATUSES)[number];

export const STATUS_LABELS: Record<LeadStatus, string> = { new: "Nieuw", saved: "Bewaard", contacted: "Benaderd", meeting: "Gesprek", won: "Gewonnen", lost: "Verloren" };
// Pill colour per step (version 4 design).
export const STATUS_PILLS: Record<LeadStatus, string> = { new: "sn-st sn-st--blue", saved: "sn-st sn-st--peach", contacted: "sn-st sn-st--sun", meeting: "sn-st sn-st--rose", won: "sn-st sn-st--mint", lost: "sn-st sn-st--grey" };
// Dot colour per step, same as the pipeline tiles on Vandaag.
export const STATUS_DOTS: Record<LeadStatus, string> = { new: "sn-dot", saved: "sn-dot sn-dot--beacon", contacted: "sn-dot sn-dot--sun", meeting: "sn-dot sn-dot--rose", won: "sn-dot sn-dot--mint", lost: "sn-dot sn-dot--muted" };

export type LeadListItem = {
  id: string;
  companyId: string;
  score: number;
  reason: string;
  status: LeadStatus;
  name: string;
  place: string;
  website?: string | null;
  signals: SignalType[];
  shortlistedOn: string;
  statusChangedAt: string;
  assignedTo: string | null;
  dealValueCents: number | null;
};

export const SORTS = { score: "Hoogste score", recent: "Nieuwste eerst", updated: "Laatst bijgewerkt", name: "Naam" } as const;
export type LeadSort = keyof typeof SORTS;

// place: a place name as shown in the list ("" = every place).
export type LeadFilters = { q: string; status: LeadStatus | "open" | "all"; signal: SignalType | "all"; place: string; mine: boolean; sort: LeadSort };

export function parseFilters(p: Record<string, string | string[] | undefined>): LeadFilters {
  const one = (k: string) => (Array.isArray(p[k]) ? p[k]![0] : p[k]) ?? "";
  const status = one("status");
  const signal = one("signaal");
  const sort = one("sort");
  return {
    q: one("q").trim().slice(0, 80),
    status: (STATUSES as readonly string[]).includes(status) || status === "all" ? (status as LeadFilters["status"]) : "open",
    signal: ["job", "speed", "seo", "grow", "tender", "video", "social"].includes(signal) ? (signal as SignalType) : "all",
    place: one("plaats").trim().slice(0, 80),
    mine: one("van") === "mij",
    sort: sort in SORTS ? (sort as LeadSort) : "score",
  };
}

// The query string for a set of filters, leaving out defaults so links stay short.
export function filterHref(base: string, f: LeadFilters, change: Partial<LeadFilters> = {}) {
  const n = { ...f, ...change };
  const p = new URLSearchParams();
  if (n.q) p.set("q", n.q);
  if (n.status !== "open") p.set("status", n.status);
  if (n.signal !== "all") p.set("signaal", n.signal);
  if (n.place) p.set("plaats", n.place);
  if (n.mine) p.set("van", "mij");
  if (n.sort !== "score") p.set("sort", n.sort);
  const s = p.toString();
  return s ? `${base}?${s}` : base;
}

const fold = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "");

export function applyFilters(items: LeadListItem[], f: LeadFilters, userId: string | null): LeadListItem[] {
  const words = fold(f.q).split(/\s+/).filter(Boolean);
  const out = items.filter((l) => {
    if (f.status === "open" ? l.status === "won" || l.status === "lost" : f.status !== "all" && l.status !== f.status) return false;
    if (f.signal !== "all" && !l.signals.includes(f.signal)) return false;
    if (f.place && l.place !== f.place) return false;
    if (f.mine && (!userId || l.assignedTo !== userId)) return false;
    if (words.length) {
      const hay = fold(`${l.name} ${l.place} ${l.reason}`);
      if (!words.every((w) => hay.includes(w))) return false;
    }
    return true;
  });
  const by: Record<LeadSort, (a: LeadListItem, b: LeadListItem) => number> = {
    // Leads with a real signal first, then the rest (test report 13 December 2026).
    score: (a, b) => Number(b.signals.length > 0) - Number(a.signals.length > 0) || b.score - a.score || b.shortlistedOn.localeCompare(a.shortlistedOn),
    recent: (a, b) => b.shortlistedOn.localeCompare(a.shortlistedOn) || b.score - a.score,
    updated: (a, b) => b.statusChangedAt.localeCompare(a.statusChangedAt),
    name: (a, b) => a.name.localeCompare(b.name, "nl"),
  };
  return out.sort(by[f.sort]);
}

// ---------- Company timeline ----------

export type EvidenceLink = { label: string; value?: string; url?: string };

export type DetailSignal = {
  id: string;
  type: SignalType;
  summary: string;
  confidence: number;
  sourceName: string;
  sourceUrl: string;
  detectedAt: string;
  lastSeenAt: string;
  resolvedAt: string | null;
  evidence: EvidenceLink[];
};

export type FieldChange = { field: string; oldValue: unknown; newValue: unknown; changedAt: string; source: string };
export type LeadEvent = { kind: "status" | "assigned" | "deal"; from: string | null; to: string | null; at: string; who: string | null };

export type TimelineItem = { at: string; text: string; kind: "signal" | "resolved" | "change" | "crm" | "start"; url?: string };

const FIELD_LABELS: Record<string, string> = {
  name: "Naam", employees: "Aantal medewerkers", city: "Plaats", municipality: "Gemeente", street: "Straat", house_number: "Huisnummer",
  postcode: "Postcode", province: "Provincie", website_domain: "Website", websites: "Websites", legal_form: "Rechtsvorm", is_active: "Actief",
  size_band: "Grootte", sector_group: "Sectorgroep",
};

// Small changes that say nothing to a person (a map point moved a few metres) stay out of the timeline.
const HIDDEN_FIELDS = new Set(["latitude", "longitude", "name_normalized"]);

// The name of a data source as people know it.
export const SOURCE_LABELS: Record<string, string> = {
  osm: "OpenStreetMap (oude koppeling)", pdok: "PDOK", website: "Website van het bedrijf", seinlo: "Seinlo", gleif: "GLEIF", tenderned: "TenderNed", kvk: "KVK (oude koppeling)",
};
export const sourceLabel = (id: string) => SOURCE_LABELS[id] ?? id;

const show = (v: unknown) => (v === null || v === undefined || v === "" ? "leeg" : Array.isArray(v) ? v.join(", ") : typeof v === "boolean" ? (v ? "ja" : "nee") : String(v));

export function euroText(cents: number) {
  return new Intl.NumberFormat("nl-NL", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(cents / 100);
}

export function buildTimeline(input: { leadCreatedAt: string; signals: DetailSignal[]; changes: FieldChange[]; events: LeadEvent[]; people: Record<string, string> }): TimelineItem[] {
  const items: TimelineItem[] = [];
  for (const s of input.signals) {
    items.push({ at: s.detectedAt, kind: "signal", text: s.summary, url: s.sourceUrl });
    if (s.resolvedAt) items.push({ at: s.resolvedAt, kind: "resolved", text: `Niet meer gezien: ${s.summary.replace(/\.$/, "")}.` });
  }
  for (const c of input.changes) {
    if (HIDDEN_FIELDS.has(c.field)) continue;
    const label = FIELD_LABELS[c.field] ?? c.field;
    items.push({ at: c.changedAt, kind: "change", text: `${label}: ${show(c.oldValue)} werd ${show(c.newValue)} (bron: ${sourceLabel(c.source)}).` });
  }
  const who = (id: string | null) => (id ? input.people[id] ?? "een collega" : null);
  for (const e of input.events) {
    const by = who(e.who);
    const suffix = by ? ` (${by})` : "";
    if (e.kind === "status") items.push({ at: e.at, kind: "crm", text: `Van ${STATUS_LABELS[e.from as LeadStatus] ?? e.from} naar ${STATUS_LABELS[e.to as LeadStatus] ?? e.to}${suffix}.` });
    if (e.kind === "assigned") items.push({ at: e.at, kind: "crm", text: e.to ? `Opgepakt door ${who(e.to)}${by && by !== who(e.to) ? `, toegewezen door ${by}` : ""}.` : `Niet meer toegewezen${suffix}.` });
    if (e.kind === "deal") items.push({ at: e.at, kind: "crm", text: e.to ? `Opdrachtwaarde ${euroText(Number(e.to))}${suffix}.` : `Opdrachtwaarde verwijderd${suffix}.` });
  }
  items.push({ at: input.leadCreatedAt, kind: "start", text: "Seinlo zette dit bedrijf op je lijst." });
  return items.sort((a, b) => b.at.localeCompare(a.at));
}

// "11 december 2026" or "vandaag" / "gisteren".
export function dayText(iso: string, now = new Date(), short = false) {
  const tz = "Europe/Amsterdam";
  const d = (x: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: tz }).format(x);
  const day = d(new Date(iso));
  if (day === d(now)) return "Vandaag";
  if (day === d(new Date(now.getTime() - 864e5))) return "Gisteren";
  if (short) {
    const sameYear = day.slice(0, 4) === d(now).slice(0, 4);
    return new Intl.DateTimeFormat("nl-NL", { day: "numeric", month: "short", ...(sameYear ? {} : { year: "numeric" }), timeZone: tz }).format(new Date(iso));
  }
  return new Intl.DateTimeFormat("nl-NL", { day: "numeric", month: "long", year: "numeric", timeZone: tz }).format(new Date(iso));
}

// ---------- Phase 9: reasons ----------
export const LOST_REASONS = {
  no_reply: "Geen reactie",
  no_budget: "Geen budget",
  chose_other: "Koos een ander bureau",
  not_now: "Nu niet, misschien later",
  not_a_fit: "Past niet bij ons",
  other: "Iets anders",
} as const;
export type LostReason = keyof typeof LOST_REASONS;

export const FEEDBACK_REASONS = {
  wrong_sector: "Verkeerde branche",
  too_small: "Te klein",
  too_big: "Te groot",
  too_far: "Te ver weg",
  has_agency: "Heeft al een bureau",
  signal_wrong: "Signaal klopt niet",
  other: "Iets anders",
} as const;
export type FeedbackReason = keyof typeof FEEDBACK_REASONS;

// "op 3 december", or "vandaag" / "gisteren" (no "op" before those).
export function onDayText(iso: string, now = new Date()) {
  const d = dayText(iso, now);
  return d === "Vandaag" || d === "Gisteren" ? d.toLowerCase() : `op ${d}`;
}

// A heading from a company's site that reads like a service ("Thuisleveringen"), not like a question,
// an invitation or a sentence ("Interesse? Vraag vrijblijvend een offerte aan").
export function looksLikeService(heading: string) {
  const h = heading.trim();
  if (h.length < 3 || h.length > 60 || /[?!]/.test(h)) return false;
  if (h.split(/\s+/).length > 7) return false;
  return !/\b(vraag|vragen|bel|neem|offerte|interesse|interres|ontdek|lees meer|welkom|wie zijn|waarom|klik|bekijk|meer weten|aanmelden|inschrijven)\b/i.test(h);
}

// Every place in a list of leads, for the "Plaats" filter, most leads first.
export function placesOf(items: LeadListItem[]): string[] {
  const n = new Map<string, number>();
  for (const l of items) if (l.place) n.set(l.place, (n.get(l.place) ?? 0) + 1);
  return [...n.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "nl")).map(([p]) => p);
}

// The leads as a CSV file for Excel or Google Sheets: semicolons, as Dutch Excel expects.
export function leadsCsv(items: LeadListItem[], statusLabel: (s: LeadStatus) => string, signalLabel: (s: SignalType) => string): string {
  const cell = (v: string | number) => {
    const t = String(v);
    // A cell starting with = + - or @ could run as a formula in a spreadsheet: put a quote in front.
    const safe = /^[=+\-@]/.test(t) ? `'${t}` : t;
    return /[;"\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
  };
  const head = ["Bedrijf", "Website", "Plaats", "Score", "Signalen", "Waarom", "Status", "Gevonden op"];
  const rows = items.map((l) => [l.name, l.website ?? "", l.place, l.score, l.signals.map(signalLabel).join(", "), l.reason, statusLabel(l.status), l.shortlistedOn]);
  return [head, ...rows].map((r) => r.map(cell).join(";")).join("\r\n");
}
