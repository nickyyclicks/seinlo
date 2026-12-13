// The audit and proposal for a prospect: what the agency saw on the company's website, what it may
// mean for the company, and what the agency can do about it with its own services. Written by AI from
// facts Seinlo checked and the company's own pages; this file checks what comes back.
// Pure code: no server imports, so it can be tested on its own.

import { numbersIn } from "@/lib/outreach/check";
import type { AuditResult } from "./build";

// imageKey points to a picture the agency added in the editor (in `images`).
export type ProposalFinding = { title: string; seen: string; meaning: string; url: string | null; imageKey?: string | null };
export type ProposalOffer = { service: string; approach: string; imageKey?: string | null };

export type ProposalResult = {
  version: 2;
  url: string;
  finalUrl: string;
  madeAt: string;
  formality: "je" | "u";
  title: string;
  intro: string;
  findings: ProposalFinding[];
  offer: ProposalOffer[];
  nextStep: string;
  // Only for agencies that sell website or SEO work: the measured technical check.
  technical: AuditResult | null;
  // Set by the editor: pictures the agency added (hero replaces the screenshot at the top), and when it last edited.
  images?: Record<string, string>;
  editedAt?: string;
};

type Raw = {
  titel?: unknown; inleiding?: unknown; volgende_stap?: unknown;
  bevindingen?: { titel?: unknown; gezien?: unknown; betekenis?: unknown; bron?: unknown }[];
  aanbod?: { dienst?: unknown; aanpak?: unknown }[];
} | null;

const tidy = (v: unknown, max: number) =>
  typeof v === "string" ? v.replace(/\s+/g, " ").replace(/!/g, ".").replace(/\p{Extended_Pictographic}/gu, "").trim().slice(0, max) : "";

// Keeps only what can be trusted: findings without numbers that are not in the facts or pages, sources
// that are pages Seinlo read, and offers that name one of the agency's own services. Null when nothing
// useful is left (no finding or no fitting service).
export function cleanProposal(raw: unknown, ctx: {
  services: string[]; urls: string[]; allowedText: string; url: string; finalUrl: string; formality: "je" | "u"; technical: AuditResult | null; now?: Date;
}): ProposalResult | null {
  const r = raw as Raw;
  if (!r) return null;
  const allowed = new Set(numbersIn(ctx.allowedText));
  const numbersOk = (t: string) => numbersIn(t).every((n) => allowed.has(n));

  const findings: ProposalFinding[] = [];
  for (const f of r.bevindingen ?? []) {
    const title = tidy(f?.titel, 120), seen = tidy(f?.gezien, 400), meaning = tidy(f?.betekenis, 400);
    if (!title || !seen || !meaning || !numbersOk(`${title} ${seen} ${meaning}`)) continue;
    findings.push({ title, seen, meaning, url: typeof f?.bron === "string" && ctx.urls.includes(f.bron) ? f.bron : null });
    if (findings.length === 4) break;
  }
  const offer: ProposalOffer[] = [];
  for (const o of r.aanbod ?? []) {
    const named = typeof o?.dienst === "string" ? o.dienst.trim().toLowerCase() : "";
    const service = ctx.services.find((s) => s.trim().toLowerCase() === named);
    const approach = tidy(o?.aanpak, 500);
    if (!service || !approach || !numbersOk(approach) || offer.some((x) => x.service === service)) continue;
    offer.push({ service, approach });
    if (offer.length === 3) break;
  }
  const title = tidy(r.titel, 120);
  const intro = tidy(r.inleiding, 600);
  const nextStep = tidy(r.volgende_stap, 400);
  if (!findings.length || !offer.length || !title || !intro || !numbersOk(`${title} ${intro} ${nextStep}`)) return null;
  return {
    version: 2, url: ctx.url, finalUrl: ctx.finalUrl, madeAt: (ctx.now ?? new Date()).toISOString(), formality: ctx.formality,
    title, intro, findings, offer, nextStep, technical: ctx.technical,
  };
}
