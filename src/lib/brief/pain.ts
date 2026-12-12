// Suggested pain points for one lead: what this company may be struggling with that the agency's own
// services solve. They are suggestions, never facts: each one says what it is based on, and a source is
// kept only when it is one of the pages Seinlo read. Pure code, so it can be tested on its own.

// service: the agency's own service that solves it, exactly as the agency lists it.
export type PainPoint = { text: string; why: string; url: string | null; service: string | null };

const tidy = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "");
// No contact details or invented figures in a suggestion.
const risky = (s: string) => /@|\b\d{6,}\b|\+31|\b06[\s-]?\d/.test(s);

// With services given, a pain point is kept only when it names one of them: nothing the agency
// cannot solve itself ends up on the lead page.
export function cleanPainPoints(raw: unknown, urls: string[], services?: string[]): PainPoint[] {
  const list = (raw as { pijnpunten?: unknown } | null)?.pijnpunten;
  if (!Array.isArray(list)) return [];
  const out: PainPoint[] = [];
  for (const item of list) {
    const p = item as { tekst?: unknown; waarom?: unknown; bron?: unknown; dienst?: unknown } | null;
    const text = tidy(p?.tekst, 160);
    const why = tidy(p?.waarom, 220);
    if (text.length < 10 || !why || risky(text) || risky(why)) continue;
    const url = typeof p?.bron === "string" && urls.includes(p.bron) ? p.bron : null;
    const named = typeof p?.dienst === "string" ? p.dienst.trim().toLowerCase() : "";
    const service = services ? services.find((s) => s.trim().toLowerCase() === named) ?? null : null;
    if (services && !service) continue;
    if (out.some((o) => o.text.toLowerCase() === text.toLowerCase())) continue;
    out.push({ text, why, url, service });
    if (out.length === 3) break;
  }
  return out;
}

export function painPointsFromRow(v: unknown): PainPoint[] {
  if (!Array.isArray(v)) return [];
  return v.filter((p): p is PainPoint => !!p && typeof p.text === "string" && typeof p.why === "string").slice(0, 3)
    .map((p) => ({ text: p.text, why: p.why, url: typeof p.url === "string" ? p.url : null, service: typeof p.service === "string" ? p.service : null }));
}
