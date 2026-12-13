import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { AgencyProfile } from "@/lib/agency-profile";
import { amsterdamToday } from "@/lib/dashboard";
import { METHOD_VERSION, scoreLead, type FeedbackBySignal, type ScoreCompany, type ScoreSignal, type BuyerMatch } from "./score";

// Scores companies for one agency and stores every score (also the ones that do not become a lead, so
// the method can be checked later). Used by "Zoek nieuwe bedrijven" (new leads) and by the refresh
// button on a company page (a new score for an existing lead). Nothing runs on a schedule.

const COMPANY_COLS = "id, name, sectors, size_band, province, municipality, city, website_domain, do_not_contact, is_active, is_test";

export type Scored = { companyId: string; name: string; scoreId: string; score: number; reason: string; signalIds: string[]; excluded: string | null; buyerType: string | null; need: string | null; match?: BuyerMatch | null };

// Open signals per company.
async function loadSignals(db: SupabaseClient, companyIds: string[]): Promise<Map<string, ScoreSignal[]>> {
  const out = new Map<string, ScoreSignal[]>();
  if (!companyIds.length) return out;
  const nowIso = new Date().toISOString();
  const { data, error } = await db.from("signals")
    .select("id, company_id, type, summary, confidence, detected_at, last_seen_at, source_name, evidence")
    .in("company_id", companyIds).is("resolved_at", null).or(`expires_at.is.null,expires_at.gt.${nowIso}`);
  if (error) throw new Error(error.message);
  for (const r of (data ?? []) as (Omit<ScoreSignal, "evidence_count"> & { company_id: string; evidence: unknown[] })[]) {
    const list = out.get(r.company_id) ?? [];
    list.push({
      id: r.id, type: r.type, summary: r.summary, confidence: Number(r.confidence), detected_at: r.detected_at,
      last_seen_at: r.last_seen_at, source_name: r.source_name, evidence_count: Array.isArray(r.evidence) ? r.evidence.length : 0,
    });
    out.set(r.company_id, list);
  }
  return out;
}

// Thumbs up/down per signal type, from the agency's latest feedback on each lead.
async function loadFeedback(db: SupabaseClient, agencyId: string): Promise<FeedbackBySignal> {
  const { data } = await db.from("leads").select("feedback, score:lead_scores!leads_score_id_fkey(components)").eq("agency_id", agencyId).not("feedback", "is", null);
  const out: FeedbackBySignal = {};
  for (const l of (data ?? []) as unknown as { feedback: number; score: { components: { signals?: { type: ScoreSignal["type"] }[] } } | null }[]) {
    for (const t of new Set((l.score?.components.signals ?? []).map((s) => s.type))) {
      const f = (out[t] ??= { up: 0, down: 0 });
      if (l.feedback > 0) f.up++; else f.down++;
    }
  }
  return out;
}

// matches: the kind of client each company was found as (from the web search, or stored on the lead).
export async function scoreCompanies(db: SupabaseClient, agencyId: string, profile: AgencyProfile, companyIds: string[], matches?: Map<string, BuyerMatch>): Promise<Scored[]> {
  if (!companyIds.length) return [];
  const [{ data: companies, error }, signals, feedback] = await Promise.all([
    db.from("companies").select(COMPANY_COLS).in("id", companyIds),
    loadSignals(db, companyIds),
    loadFeedback(db, agencyId),
  ]);
  if (error) throw new Error(error.message);
  const now = new Date();
  const out: Scored[] = [];
  for (const c of (companies ?? []) as (ScoreCompany & { is_test: boolean })[]) {
    const match = matches?.get(c.id) ?? null;
    const r = scoreLead({ agency: profile, company: c, signals: signals.get(c.id) ?? [], feedback, now, match });
    const { data, error: e } = await db.from("lead_scores").insert({
      agency_id: agencyId, company_id: c.id, score: r.score, method_version: METHOD_VERSION,
      components: { parts: r.parts, signals: r.signals, match }, signal_ids: r.signals.map((s) => s.id),
      explanation: r.explanation, excluded_reason: r.excluded, is_test: c.is_test,
    }).select("id").single();
    if (e) throw new Error(e.message);
    out.push({ companyId: c.id, name: c.name, scoreId: data.id as string, score: r.score, reason: r.reason, signalIds: r.signals.map((s) => s.id), excluded: r.excluded, buyerType: match?.buyerType ?? null, need: match?.need ?? null, match });
  }
  return out.sort((a, b) => b.score - a.score);
}

// Scores all of an agency's leads again (after the fit with its services was judged anew), so lists,
// reasons and signals follow the current services. Leads keep the kind of client they were found as.
export async function rescoreLeads(db: SupabaseClient, agencyId: string, profile: AgencyProfile): Promise<number> {
  const { data } = await db.from("leads").select("id, company_id, buyer_type, need, fit_type, match_reason, match_evidence, match_evidence_url").eq("agency_id", agencyId).limit(300);
  const rows = (data ?? []) as { id: string; company_id: string; buyer_type: string | null; need: string | null; fit_type: BuyerMatch["fitType"]; match_reason: string | null; match_evidence: string | null; match_evidence_url: string | null }[];
  if (!rows.length) return 0;
  const matches = new Map<string, BuyerMatch>();
  for (const r of rows) if (r.buyer_type) matches.set(r.company_id, { buyerType: r.buyer_type, need: r.need, fitType: r.fit_type, matchReason: r.match_reason, evidence: r.match_evidence, evidenceUrl: r.match_evidence_url });
  const scored = await scoreCompanies(db, agencyId, profile, rows.map((r) => r.company_id), matches);
  for (const s of scored) {
    await db.from("leads").update({
      score: s.score, score_id: s.scoreId, signal_ids: s.signalIds,
      reason: s.excluded ? "Seinlo vond bij dit bedrijf nog geen signaal dat past bij je diensten." : s.reason,
    }).eq("agency_id", agencyId).eq("company_id", s.companyId);
  }
  return scored.length;
}

// New leads from a search: the best companies with a reason that fits the agency (a fitting signal, or
// being the kind of business that buys its services), up to the plan's number per search. Companies already a lead for this agency are skipped.
export async function addLeads(db: SupabaseClient, agencyId: string, scored: Scored[], limit: number, discoveryRunId: string): Promise<Scored[]> {
  const ids = scored.map((s) => s.companyId);
  const [{ data: existing }, { data: removed }] = await Promise.all([
    db.from("leads").select("company_id").eq("agency_id", agencyId).in("company_id", ids),
    db.from("lead_removals").select("company_id").eq("agency_id", agencyId).in("company_id", ids),
  ]);
  // Skipped: companies that are already a lead, and companies the agency deleted as a lead.
  const known = new Set([...((existing ?? []) as { company_id: string }[]), ...((removed ?? []) as { company_id: string }[])].map((l) => l.company_id));
  const picked = scored.filter((s) => !s.excluded && !known.has(s.companyId)).slice(0, limit);
  const today = amsterdamToday();
  for (const s of picked) {
    const { error } = await db.from("leads").insert({
      agency_id: agencyId, company_id: s.companyId, score: s.score, reason: s.reason, signal_ids: s.signalIds,
      score_id: s.scoreId, shortlisted_on: today, discovery_run_id: discoveryRunId, buyer_type: s.buyerType, need: s.need,
      fit_type: s.match?.fitType ?? null, match_reason: s.match?.matchReason ?? null, match_evidence: s.match?.evidence ?? null, match_evidence_url: s.match?.evidenceUrl ?? null,
    });
    if (error) throw new Error(error.message);
  }
  return picked;
}
