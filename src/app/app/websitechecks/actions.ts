"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { runAudit, screenshotsOf, type Screenshots } from "@/lib/audit/run";
import { getLeadDetail, type LeadDetail } from "@/lib/leads";
import { PROFILE_COLUMNS, profileFromRow } from "@/lib/agency-profile";
import { ensureSignalFit } from "@/lib/ai/signal-fit";
import { makePainPoints } from "@/lib/ai/pain-points";
import { ProposalError, writeProposal } from "@/lib/ai/proposal";
import { hostOf } from "@/lib/audit/store";
import { readCompanySite } from "@/lib/discovery/site";
import { buildFacts, type Fact } from "@/lib/outreach/facts";
import { fitMapFor, fits } from "@/lib/scoring/fit";
import { limitsFor } from "@/lib/plans";
import { accessFor, LOCKED_MESSAGE } from "@/lib/access";
import { getSession } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";

export type CreateResult = { ok: true; id: string; token: string } | { ok: false; message: string };

const Id = z.string().uuid();
const PER_USER_PER_DAY = 30;

const SITE_REASONS: Record<"robots" | "unreachable" | "not_html", string> = {
  robots: "Deze website vraagt automatische programma's om haar niet te lezen. Seinlo respecteert dat en maakt hier geen audit van.",
  unreachable: "De website was niet bereikbaar. Controleer het adres of probeer het later nog eens.",
  not_html: "Op dit adres staat geen gewone webpagina.",
};

// Makes an audit and proposal and saves it: what the agency saw on the company's website and what it
// can do with its own services. Either for a typed address, or for a lead (then the company's own
// website, the signals that fit and the pain points are used, and the proposal is linked to the lead).
export async function createAudit(input: { url?: string; leadId?: string }): Promise<CreateResult> {
  const fail = (message: string): CreateResult => ({ ok: false, message });
  const { user, agency } = await getSession();
  if (!agency) return fail("Je account hoort nog niet bij een bureau.");
  if (!accessFor(agency).active) return fail(LOCKED_MESSAGE);
  const db = await createClient();

  let url = (input.url ?? "").trim();
  let companyName: string | null = null;
  let leadId: string | null = null;
  let detail: LeadDetail | null = null;
  if (input.leadId) {
    if (!Id.safeParse(input.leadId).success) return fail("Deze lead bestaat niet.");
    detail = await getLeadDetail(db, agency.id, input.leadId);
    if (!detail) return fail("Deze lead bestaat niet.");
    if (detail.company.doNotContact) return fail("Dit bedrijf wil niet benaderd worden. Seinlo maakt hier geen voorstel voor.");
    if (!detail.company.website) return fail("Van dit bedrijf is geen website bekend.");
    url = detail.company.website;
    companyName = detail.company.name;
    leadId = detail.lead.id;
  }
  if (!url) return fail("Vul het webadres van het bedrijf in.");
  if (url.length > 300) return fail("Dat webadres is te lang.");

  // Limits: the plan's monthly number of audits for the agency, and a daily cap per person.
  const now = new Date();
  const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)).toISOString();
  const dayStart = new Date(now.getTime() - 24 * 3600 * 1000).toISOString();
  const monthly = limitsFor(agency).auditsPerMonth;
  const [{ count: thisMonth }, { count: today }] = await Promise.all([
    db.from("audits").select("id", { count: "exact", head: true }).eq("agency_id", agency.id).gte("created_at", monthStart),
    db.from("audits").select("id", { count: "exact", head: true }).eq("agency_id", agency.id).eq("created_by", user.id).gte("created_at", dayStart),
  ]);
  if (monthly != null && (thisMonth ?? 0) >= monthly) return fail(`Je hebt deze maand al ${monthly} audits gemaakt, het maximum van je abonnement.`);
  if ((today ?? 0) >= PER_USER_PER_DAY) return fail("Je hebt vandaag al veel audits gemaakt. Probeer het morgen opnieuw.");

  // The agency's services and which signals fit them: the proposal is only about what the agency does.
  const { data: profileRow } = await db.from("agency_profiles").select(PROFILE_COLUMNS).eq("agency_id", agency.id).maybeSingle();
  const profile = (await ensureSignalFit(agency.id, profileFromRow(profileRow as Record<string, unknown> | null))).profile;
  if (!profile.services.length) return fail("Vul eerst je diensten in bij Profiel. Het voorstel gaat over wat jij met je diensten kunt doen.");
  const fitMap = fitMapFor(profile);

  // The company's own pages (robots.txt is respected).
  const site = await readCompanySite(url);
  if (!site.ok) return fail(SITE_REASONS[site.reason]);

  if (detail && !detail.lead.painPoints.length) {
    detail.lead.painPoints = await makePainPoints({ agencyId: agency.id, companyId: detail.company.id, companyName: detail.company.name, profile,
      match: detail.lead.buyerType ? { buyerType: detail.lead.buyerType, need: detail.lead.need } : null, pages: site.pages });
  }

  // The measured technical check only for agencies that sell website or SEO work.
  let technical: Awaited<ReturnType<typeof runAudit>> | null = null;
  if (fits(fitMap, "speed") || fits(fitMap, "seo")) technical = await runAudit(url).catch(() => null);

  const facts: Fact[] = detail ? buildFacts({ ...detail, services: profile.services, fit: fitMap }) : [{ id: "C4", text: `Website: ${hostOf(site.finalUrl)}` }];
  if (technical) {
    const t = technical.result;
    if (t.scores.mobile != null) facts.push({ id: "T1", text: `Gemeten snelheidsscore op mobiel (Google Lighthouse): ${t.scores.mobile} van 100` });
    if (t.scores.seo != null) facts.push({ id: "T2", text: `Gemeten vindbaarheidsscore (Google Lighthouse): ${t.scores.seo} van 100` });
    t.recommendations.forEach((r, i) => facts.push({ id: `T${i + 3}`, text: `Verbeterpunt uit de meting: ${r.title}. ${r.why}` }));
  }

  // A picture of the homepage for the top of the proposal, made while the text is written.
  const none: Screenshots = { mobile: null, desktop: null };
  const shots = technical ? Promise.resolve(technical.screenshots) : screenshotsOf(site.finalUrl).catch(() => none);

  let proposal;
  try {
    proposal = await writeProposal({
      agencyName: agency.name, profile, companyName: companyName ?? hostOf(site.finalUrl), facts, pages: site.pages,
      url, finalUrl: site.finalUrl, technical: technical?.result ?? null,
    });
  } catch (e) {
    if (e instanceof ProposalError) return fail(e.message);
    console.error("proposal failed", e);
    return fail("Het voorstel lukte niet. Probeer het zo nog eens.");
  }
  if (!proposal) return fail("Seinlo zag op deze website niets waar jouw diensten duidelijk bij helpen, dus er is geen voorstel gemaakt.");

  const { data, error } = await db
    .from("audits")
    .insert({
      agency_id: agency.id,
      lead_id: leadId,
      url: proposal.finalUrl.slice(0, 500),
      company_name: companyName,
      results: proposal,
      quick_wins: proposal.offer,
      screenshots: await shots,
      created_by: user.id,
    })
    .select("id, public_token")
    .single();
  if (error || !data) {
    console.error("audit insert failed", error);
    return fail("Het voorstel kon niet bewaard worden. Probeer het opnieuw.");
  }
  revalidatePath("/app/websitechecks");
  if (leadId) revalidatePath(`/app/leads/${leadId}`);
  return { ok: true, id: data.id as string, token: data.public_token as string };
}

export async function deleteAudit(id: string): Promise<{ ok: boolean }> {
  if (!Id.safeParse(id).success) return { ok: false };
  const { agency } = await getSession();
  if (!agency) return { ok: false };
  const db = await createClient();
  const { data } = await db.from("audits").delete().eq("id", id).eq("agency_id", agency.id).select("lead_id").maybeSingle();
  revalidatePath("/app/websitechecks");
  if (data?.lead_id) revalidatePath(`/app/leads/${data.lead_id}`);
  return { ok: !!data };
}
