"use server";

import { ensureSignalFit } from "@/lib/ai/signal-fit";
import { makePainPoints } from "@/lib/ai/pain-points";
import { readCompanySite } from "@/lib/discovery/site";
import { fitMapFor } from "@/lib/scoring/fit";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { PROFILE_COLUMNS, profileFromRow } from "@/lib/agency-profile";
import { hasEnv } from "@/lib/env.server";
import { getLeadDetail } from "@/lib/leads";
import { CLAUDE_MODEL } from "@/lib/ai/claude";
import { buildFacts, signalFactIds } from "@/lib/outreach/facts";
import { OutreachError, writeOutreach } from "@/lib/outreach/generate";
import { draftFromRows, MESSAGE_COLUMNS, type MessageRow, type OutreachDraft } from "@/lib/outreach/store";
import { limitsFor } from "@/lib/plans";
import { accessFor, LOCKED_MESSAGE } from "@/lib/access";
import { getSession } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";

export type GenerateResult = { ok: true; draft: OutreachDraft } | { ok: false; message: string };
export type SaveResult = { ok: true; editedAt: string } | { ok: false; message: string };

const Id = z.string().uuid();
const PER_USER_PER_DAY = 25;

export async function generateOutreach(leadId: string): Promise<GenerateResult> {
  const fail = (message: string): GenerateResult => ({ ok: false, message });
  if (!Id.safeParse(leadId).success) return fail("Deze lead bestaat niet.");
  const { user, fullName, agency } = await getSession();
  if (!agency) return fail("Je account hoort nog niet bij een bureau.");
  if (!accessFor(agency).active) return fail(LOCKED_MESSAGE);
  if (!hasEnv("ANTHROPIC_API_KEY")) return fail("Het schrijven van berichten is nog niet ingesteld.");

  const db = await createClient();
  const detail = await getLeadDetail(db, agency.id, leadId);
  if (!detail) return fail("Deze lead bestaat niet.");
  if (detail.company.doNotContact) return fail("Dit bedrijf wil niet benaderd worden. Seinlo schrijft hier geen bericht voor.");

  const { data: profileRow } = await db.from("agency_profiles").select(`${PROFILE_COLUMNS}, writing_sample`).eq("agency_id", agency.id).maybeSingle();
  const profile = (await ensureSignalFit(agency.id, profileFromRow(profileRow as Record<string, unknown> | null))).profile;
  // Pain points tied to the agency's services, made now when the lead has none yet.
  if (!detail.lead.painPoints.length && detail.company.website && !detail.company.doNotContact) {
    const site = await readCompanySite(detail.company.website).catch(() => null);
    if (site?.ok) detail.lead.painPoints = await makePainPoints({ agencyId: agency.id, companyId: detail.company.id, companyName: detail.company.name, profile, match: detail.lead.buyerType ? { buyerType: detail.lead.buyerType, need: detail.lead.need } : null, pages: site.pages });
  }
  const facts = buildFacts({ ...detail, services: profile.services, fit: fitMapFor(profile) });
  if (!signalFactIds(facts).length) return fail("Seinlo vond bij dit bedrijf nog geen signaal of pijnpunt dat past bij je diensten. Seinlo schrijft alleen berichten die daarop gebaseerd zijn.");

  // Limits: the plan's monthly number of drafts for the agency, and a daily cap per person.
  const now = new Date();
  const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)).toISOString();
  const dayStart = new Date(now.getTime() - 24 * 3600 * 1000).toISOString();
  const monthly = limitsFor(agency).aiMessagesPerMonth;
  const [{ count: thisMonth }, { count: today }] = await Promise.all([
    db.from("messages").select("id", { count: "exact", head: true })
      .eq("agency_id", agency.id).eq("formality", "je").not("batch_id", "is", null).gte("created_at", monthStart),
    db.from("messages").select("id", { count: "exact", head: true })
      .eq("agency_id", agency.id).eq("created_by", user.id).eq("formality", "je").not("batch_id", "is", null).gte("created_at", dayStart),
  ]);
  if (monthly != null && (thisMonth ?? 0) >= monthly) return fail(`Je hebt deze maand al ${monthly} keer berichten laten schrijven, het maximum van je abonnement.`);
  if ((today ?? 0) >= PER_USER_PER_DAY) return fail("Je hebt vandaag al veel berichten laten schrijven. Probeer het morgen opnieuw.");

  let result;
  try {
    result = await writeOutreach(facts, {
      agencyName: agency.name,
      senderName: fullName,
      services: profile.services,
      positioning: profile.positioning,
      targetAudience: profile.target_audience,
      tone: profile.tone,
      writingSample: ((profileRow as { writing_sample?: string | null } | null)?.writing_sample ?? "").trim(),
    });
  } catch (e) {
    if (e instanceof OutreachError) return fail(e.message);
    console.error("outreach failed", e);
    return fail("Het schrijven lukte niet. Probeer het zo nog eens.");
  }

  const { draft, issues } = result;
  const used = new Set(draft.facts_used);
  const batchId = crypto.randomUUID();
  const shared = {
    agency_id: agency.id,
    lead_id: leadId,
    batch_id: batchId,
    explanation: draft.explanation.slice(0, 2000),
    facts: facts.filter((f) => used.has(f.id)),
    warnings: issues.map((i) => i.message),
    model: CLAUDE_MODEL,
    created_by: user.id,
  };
  const row = (f: "je" | "u") => ({
    ...shared,
    formality: f,
    subject: draft[f].subject.slice(0, 200),
    body: draft[f].first_message.slice(0, 4000),
    follow_up: draft[f].follow_up.slice(0, 4000),
    call_script: draft[f].call_script.slice(0, 4000),
  });
  const { data, error } = await db.from("messages").insert([row("je"), row("u")]).select(MESSAGE_COLUMNS);
  if (error || !data) {
    console.error("outreach insert failed", error);
    return fail("De berichten konden niet bewaard worden. Probeer het opnieuw.");
  }
  revalidatePath(`/app/leads/${leadId}`);
  const saved = draftFromRows(data as MessageRow[]);
  return saved ? { ok: true, draft: saved } : fail("De berichten konden niet bewaard worden. Probeer het opnieuw.");
}

const Edit = z.object({
  subject: z.string().max(200),
  body: z.string().min(1, "Het eerste bericht mag niet leeg zijn.").max(4000),
  followUp: z.string().max(4000),
  callScript: z.string().max(4000),
});

// Saves the user's own edits to one version (je or u) of a draft.
export async function saveOutreachVersion(messageId: string, input: z.infer<typeof Edit>): Promise<SaveResult> {
  if (!Id.safeParse(messageId).success) return { ok: false, message: "Dit bericht bestaat niet." };
  const parsed = Edit.safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "Dit bericht is te lang." };
  const { agency } = await getSession();
  if (!agency) return { ok: false, message: "Je account hoort nog niet bij een bureau." };
  const editedAt = new Date().toISOString();
  const db = await createClient();
  const { data, error } = await db
    .from("messages")
    .update({ subject: parsed.data.subject, body: parsed.data.body, follow_up: parsed.data.followUp, call_script: parsed.data.callScript, edited_at: editedAt })
    .eq("id", messageId).eq("agency_id", agency.id)
    .select("lead_id").maybeSingle();
  if (error || !data) return { ok: false, message: "Opslaan lukte niet. Probeer het opnieuw." };
  revalidatePath(`/app/leads/${data.lead_id}`);
  return { ok: true, editedAt };
}
