// The fact sheet Seinlo hands to the AI when it writes outreach for one lead.
// Every fact gets a short id (C = company, S = signal, E = evidence). The AI must cite the ids it
// used, and the checks in check.ts compare the text it wrote against these facts only.
// Pure code: no server or database imports, so it can be tested on its own.

import type { DetailSignal } from "@/lib/leads-shared";
import type { PainPoint } from "@/lib/brief/pain";
import { sectorName } from "@/lib/scoring/dictionaries";
import { FIT, fitMapFor, type FitMap, type FitType } from "@/lib/scoring/fit";

export type Fact = { id: string; text: string; url?: string };

export type FactInput = {
  company: { name: string; place: string; province: string | null; sectors: string[]; website: string | null };
  signals: DetailSignal[];
  // The agency's services: signals that fit them come first, signals that do not fit are left out.
  services?: string[];
  // Which signals fit the agency (from fitMapFor). Without it, the services are used.
  fit?: FitMap;
  // Why this company may fit the agency (from the search) and suggested pain points. Suggestions only.
  lead?: { buyerType: string | null; need: string | null; painPoints: PainPoint[] };
};

const TYPE_NAMES: Record<string, string> = {
  speed: "Websiteprobleem",
  seo: "Vindbaarheid",
  job: "Marketingvacature",
  grow: "Groei",
  tender: "Aanbesteding",
  video: "Geen video",
  social: "Social media",
};

const MONTHS = ["januari", "februari", "maart", "april", "mei", "juni", "juli", "augustus", "september", "oktober", "november", "december"];
const longDate = (iso: string) => {
  const d = new Date(iso);
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
};

const clean = (s: string, max = 300) => s.replace(/\s+/g, " ").trim().slice(0, max);

export function buildFacts(input: FactInput): Fact[] {
  const { company } = input;
  const facts: Fact[] = [];
  const add = (id: string, text: string, url?: string) => facts.push(url ? { id, text: clean(text), url } : { id, text: clean(text) });

  add("C1", `Bedrijfsnaam: ${company.name}`);
  const place = [...new Set([company.place, company.province].filter(Boolean))].join(", ");
  if (place) add("C2", `Vestigingsplaats: ${place}`);
  // The kind of business, from public map data or the company's website. Never a guess.
  if (company.sectors.length) add("C3", `Soort bedrijf: ${company.sectors.slice(0, 3).map(sectorName).join(", ")}`);
  if (company.website) add("C4", `Website: ${company.website}`);

  // Signals that fit the agency's work first, then the strongest and most recent; at most four, so the
  // message stays focused. A signal that does not fit the agency's services is left out when others fit.
  const map = input.fit ?? fitMapFor({ services: input.services ?? [] });
  const fit = (s: DetailSignal) => map[s.type as FitType] ?? 0;
  // Only signals that fit the agency's services: nothing it cannot solve itself goes into a message.
  const open = input.signals.filter((s) => !s.resolvedAt && fit(s) >= FIT)
    .sort((a, b) => fit(b) * b.confidence - fit(a) * a.confidence || b.lastSeenAt.localeCompare(a.lastSeenAt))
    .slice(0, 4);

  open.forEach((s, i) => {
    const sid = `S${i + 1}`;
    add(sid, `Signaal "${TYPE_NAMES[s.type] ?? s.type}", voor het laatst gezien op ${longDate(s.lastSeenAt)}: ${s.summary}`, s.sourceUrl || undefined);
    s.evidence.slice(0, 6).forEach((e, j) => {
      add(`E${i + 1}.${j + 1}`, e.value ? `${e.label}: ${e.value}` : e.label, e.url);
    });
  });

  // K = the kind of client, P = a suggested pain point. These are Seinlo's suggestions, not facts: the
  // text says so, and the writer is told to phrase them as a question or a careful observation.
  const l = input.lead;
  if (l?.buyerType) add("K1", `Soort klant voor het bureau: ${l.buyerType}${l.need ? `. Inschatting van Seinlo, geen vastgesteld feit: ${l.need}` : ""}`);
  (l?.painPoints ?? []).slice(0, 3).forEach((p, i) => {
    add(`P${i + 1}`, `Mogelijk pijnpunt (vermoeden van Seinlo, geen vastgesteld feit)${p.service ? `, past bij de dienst "${p.service}"` : ""}: ${p.text} Gebaseerd op: ${p.why}`, p.url ?? undefined);
  });
  return facts;
}

// The facts a message can be built on: a signal, its evidence or a suggested pain point.
export function signalFactIds(facts: Fact[]) {
  return facts.filter((f) => /^[SEP]/.test(f.id)).map((f) => f.id);
}

// The fact sheet as the AI sees it.
export function factSheet(facts: Fact[]) {
  return facts.map((f) => `[${f.id}] ${f.text}${f.url ? ` (bron: ${f.url})` : ""}`).join("\n");
}
