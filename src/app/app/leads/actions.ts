"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getSession } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";
import { LOST_REASONS, STATUSES, type LeadStatus, type LostReason } from "@/lib/leads-shared";

// Changes to a lead by someone in the agency. The database checks again that the lead belongs to
// the user's agency and records every status change, assignment and deal value in the history.

export type ActionResult = { ok: true } | { ok: false; message: string };

const Id = z.string().uuid();

async function update(leadId: string, values: Record<string, unknown>): Promise<ActionResult> {
  if (!Id.safeParse(leadId).success) return { ok: false, message: "Ongeldige lead." };
  const { agency } = await getSession();
  if (!agency) return { ok: false, message: "Je account hoort nog niet bij een bureau." };
  const db = await createClient();
  const { data, error } = await db.from("leads").update(values).eq("id", leadId).eq("agency_id", agency.id).select("id");
  if (error) return { ok: false, message: error.message.includes("hoort niet bij dit bureau") ? "Deze persoon hoort niet bij je bureau." : "Opslaan lukte niet. Probeer het zo nog eens." };
  if (!data?.length) return { ok: false, message: "Deze lead bestaat niet (meer)." };
  for (const p of ["/app", "/app/leads", "/app/planning", "/app/resultaten", `/app/leads/${leadId}`]) revalidatePath(p);
  return { ok: true };
}

export async function setLeadStatus(leadId: string, status: LeadStatus): Promise<ActionResult> {
  if (!(STATUSES as readonly string[]).includes(status)) return { ok: false, message: "Onbekende status." };
  return update(leadId, { status });
}

export async function saveLeadNotes(leadId: string, notes: string): Promise<ActionResult> {
  if (notes.length > 5000) return { ok: false, message: "Je notitie is te lang (maximaal 5000 tekens)." };
  return update(leadId, { notes: notes.trim() || null });
}

// Euros as typed by a person: "2500", "2.500", "2500,50" or "€ 2.500".
export async function saveDealValue(leadId: string, input: string): Promise<ActionResult> {
  const clean = input.replace(/[€\s]/g, "");
  if (!clean) return update(leadId, { deal_value_cents: null });
  if (!/^\d{1,3}(\.\d{3})*(,\d{1,2})?$|^\d+(,\d{1,2})?$/.test(clean)) return { ok: false, message: "Vul een bedrag in, bijvoorbeeld 2.500." };
  const cents = Math.round(Number(clean.replace(/\./g, "").replace(",", ".")) * 100);
  if (!Number.isFinite(cents) || cents > 100_000_000_00) return { ok: false, message: "Dat bedrag is te hoog." };
  return update(leadId, { deal_value_cents: cents });
}

export async function assignLead(leadId: string, userId: string | null): Promise<ActionResult> {
  if (userId !== null && !Id.safeParse(userId).success) return { ok: false, message: "Onbekende collega." };
  return update(leadId, { assigned_to: userId });
}

// Why a lead was lost. Only kept while the lead is lost (the database clears it otherwise).
export async function saveLostReason(leadId: string, reason: LostReason | null): Promise<ActionResult> {
  if (reason !== null && !Object.hasOwn(LOST_REASONS, reason)) return { ok: false, message: "Onbekende reden." };
  return update(leadId, { lost_reason: reason });
}

// The bookmark button: saves a new lead ("Bewaard") or puts a saved lead back to Nieuw.
// Leads further along the pipeline are left alone.
export async function setLeadSaved(leadIds: string[], save: boolean): Promise<ActionResult> {
  const ids = leadIds.filter((id) => Id.safeParse(id).success).slice(0, 200);
  if (!ids.length) return { ok: false, message: "Ongeldige lead." };
  const { agency } = await getSession();
  if (!agency) return { ok: false, message: "Je account hoort nog niet bij een bureau." };
  const db = await createClient();
  const { error } = await db.from("leads").update({ status: save ? "saved" : "new" })
    .in("id", ids).eq("agency_id", agency.id).eq("status", save ? "new" : "saved");
  if (error) return { ok: false, message: "Opslaan lukte niet. Probeer het zo nog eens." };
  for (const p of ["/app", "/app/leads", "/app/planning", ...ids.map((id) => `/app/leads/${id}`)]) revalidatePath(p);
  return { ok: true };
}

// Deletes leads for good, with their messages, plan and tasks (audits stay, without the link).
// The company is remembered for this agency, so the weekly search does not suggest it again.
export async function deleteLeads(leadIds: string[]): Promise<ActionResult> {
  const ids = [...new Set(leadIds)].filter((id) => Id.safeParse(id).success).slice(0, 500);
  if (!ids.length) return { ok: false, message: "Kies eerst een lead." };
  const { agency } = await getSession();
  if (!agency) return { ok: false, message: "Je account hoort nog niet bij een bureau." };
  const db = await createClient();
  const { data: rows } = await db.from("leads").select("id, company_id").eq("agency_id", agency.id).in("id", ids);
  const found = (rows ?? []) as { id: string; company_id: string }[];
  if (!found.length) return { ok: false, message: "Deze leads bestaan niet (meer)." };
  const { error: memo } = await db.from("lead_removals").upsert(found.map((r) => ({ agency_id: agency.id, company_id: r.company_id })), { onConflict: "agency_id,company_id", ignoreDuplicates: true });
  if (memo) return { ok: false, message: "Verwijderen lukte niet. Probeer het zo nog eens." };
  const { error } = await db.from("leads").delete().eq("agency_id", agency.id).in("id", found.map((r) => r.id));
  if (error) return { ok: false, message: "Verwijderen lukte niet. Probeer het zo nog eens." };
  for (const p of ["/app", "/app/leads", "/app/planning", "/app/resultaten", "/app/websitechecks"]) revalidatePath(p);
  return { ok: true };
}
