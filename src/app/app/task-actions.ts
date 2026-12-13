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
import { buildFacts } from "@/lib/outreach/facts";
import { limitsFor } from "@/lib/plans";
import { accessFor, LOCKED_MESSAGE } from "@/lib/access";
import { getSession } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";
import { DealPlanError, writeDealPlan } from "@/lib/tasks/deal-plan";
import { latestPlan, leadTasks, plansThisMonth, type PlanInfo } from "@/lib/tasks/load";
import { amsterdamDay, isDay, isTaskKind, type Task } from "@/lib/tasks/shape";

// Deal plans and tasks. Every change goes through the logged-in user's database client, so the
// security rules decide: only the agency's own leads and tasks. Nothing here sends a message.

export type ActionResult = { ok: true; message?: string } | { ok: false; message: string };
export type PlanResult = { ok: true; message?: string; tasks: Task[]; plan: PlanInfo } | { ok: false; message: string };

const Id = z.string().uuid();
const PLANS_PER_USER_PER_DAY = 10;

function refresh(leadId?: string | null) {
  revalidatePath("/app/planning");
  revalidatePath("/app");
  if (leadId) revalidatePath(`/app/leads/${leadId}`);
}

export async function generateDealPlan(leadId: string): Promise<PlanResult> {
  const fail = (message: string): PlanResult => ({ ok: false, message });
  if (!Id.safeParse(leadId).success) return fail("Deze lead bestaat niet.");
  const { user, fullName, agency } = await getSession();
  if (!agency) return fail("Je account hoort nog niet bij een bureau.");
  if (!accessFor(agency).active) return fail(LOCKED_MESSAGE);
  if (!hasEnv("ANTHROPIC_API_KEY")) return fail("Het maken van stappenplannen is nog niet ingesteld.");

  const db = await createClient();
  const detail = await getLeadDetail(db, agency.id, leadId);
  if (!detail) return fail("Deze lead bestaat niet.");
  if (detail.company.doNotContact) return fail("Dit bedrijf wil niet benaderd worden. Seinlo maakt hier geen stappenplan voor.");

  // The plan's monthly number of deal plans for the agency, and a daily cap per person.
  const monthly = limitsFor(agency).dealPlansPerMonth;
  const used = await plansThisMonth(db, agency.id);
  if (monthly != null && used >= monthly) {
    return fail(`Je hebt deze maand al ${monthly} ${monthly === 1 ? "stappenplan" : "stappenplannen"} gemaakt, het maximum van je abonnement. Je kunt bestaande stappen wel gewoon aanpassen.`);
  }
  const { count: today } = await db.from("deal_plans").select("id", { count: "exact", head: true })
    .eq("agency_id", agency.id).eq("created_by", user.id).gte("created_at", new Date(Date.now() - 864e5).toISOString());
  if ((today ?? 0) >= PLANS_PER_USER_PER_DAY) return fail("Je hebt vandaag al veel stappenplannen gemaakt. Probeer het morgen opnieuw.");

  const { data: row } = await db.from("agency_profiles").select(PROFILE_COLUMNS).eq("agency_id", agency.id).maybeSingle();
  const profile = (await ensureSignalFit(agency.id, profileFromRow(row as Record<string, unknown> | null))).profile;
  // Pain points tied to the agency's services, made now when the lead has none yet.
  if (!detail.lead.painPoints.length && detail.company.website) {
    const site = await readCompanySite(detail.company.website).catch(() => null);
    if (site?.ok) detail.lead.painPoints = await makePainPoints({ agencyId: agency.id, companyId: detail.company.id, companyName: detail.company.name, profile, match: detail.lead.buyerType ? { buyerType: detail.lead.buyerType, need: detail.lead.need } : null, pages: site.pages });
  }

  let plan;
  try {
    plan = await writeDealPlan({
      facts: buildFacts({ ...detail, services: profile.services, fit: fitMapFor(profile) }),
      brief: detail.company.brief,
      start: amsterdamDay(),
      writer: {
        agencyName: agency.name, senderName: fullName, services: profile.services, positioning: profile.positioning,
        targetAudience: profile.target_audience, tone: profile.tone, formality: profile.default_formality,
      },
    });
  } catch (e) {
    if (e instanceof DealPlanError) return fail(e.message);
    console.error("deal plan failed", e);
    return fail("Het stappenplan lukte niet. Probeer het zo nog eens.");
  }
  if (!plan.steps.length) return fail("Het stappenplan gaf geen bruikbare stappen. Probeer het opnieuw.");

  const { data: saved, error } = await db.from("deal_plans").insert({
    agency_id: agency.id, lead_id: leadId, summary: plan.summary, warnings: plan.warnings, model: CLAUDE_MODEL, created_by: user.id,
  }).select("id").single();
  if (error || !saved) return fail("Het stappenplan kon niet worden bewaard. Probeer het opnieuw.");

  // A new plan replaces the open suggested steps; finished steps and steps people added themselves stay.
  await db.from("tasks").delete().eq("agency_id", agency.id).eq("lead_id", leadId).not("plan_id", "is", null).is("done_at", null);
  const { data: kept } = await db.from("tasks").select("position").eq("agency_id", agency.id).eq("lead_id", leadId)
    .order("position", { ascending: false }).limit(1).maybeSingle();
  const first = ((kept?.position as number | undefined) ?? -1) + 1;
  const { error: tErr } = await db.from("tasks").insert(plan.steps.map((s, i) => ({
    agency_id: agency.id, lead_id: leadId, plan_id: saved.id, position: first + i, title: s.title, kind: s.kind, due_on: s.dueOn,
    note: s.note || null, draft_subject: s.draftSubject, draft_body: s.draftBody, in_planning: false, created_by: user.id,
  })));
  if (tErr) return fail("De stappen konden niet worden bewaard. Probeer het opnieuw.");
  refresh(leadId);
  // The new steps go straight back, so the page shows them without waiting for a reload.
  const [tasks, info] = await Promise.all([leadTasks(db, agency.id, leadId), latestPlan(db, agency.id, leadId)]);
  return { ok: true, message: `Stappenplan gemaakt met ${plan.steps.length} stappen.`, tasks, plan: info };
}

const Fields = z.object({
  title: z.string().trim().min(1, "Geef de taak een titel.").max(200, "De titel is te lang."),
  kind: z.string().refine((k: string): boolean => isTaskKind(k), "Kies een soort taak."),
  dueOn: z.string().nullable().refine((v) => v === null || v === "" || isDay(v), "Kies een geldige datum."),
  note: z.string().max(2000, "De toelichting is te lang.").nullable(),
  draftSubject: z.string().max(200, "De onderwerpregel is te lang.").nullable(),
  draftBody: z.string().max(4000, "De e-mail is te lang.").nullable(),
});
type Fields = z.infer<typeof Fields>;

const toRow = (f: Partial<Fields>) => {
  const r: Record<string, unknown> = {};
  if (f.title !== undefined) r.title = f.title;
  if (f.kind !== undefined) r.kind = f.kind;
  if (f.dueOn !== undefined) r.due_on = f.dueOn || null;
  if (f.note !== undefined) r.note = f.note?.trim() || null;
  if (f.draftSubject !== undefined) r.draft_subject = f.draftSubject?.trim() || null;
  if (f.draftBody !== undefined) r.draft_body = f.draftBody?.trim() || null;
  return r;
};

// With afterId the step goes right after that step (the plus between two steps); otherwise at the end.
export async function addTask(input: { leadId: string | null; title: string; kind: string; dueOn: string | null; note?: string | null; afterId?: string | null; inPlanning?: boolean }): Promise<ActionResult> {
  const parsed = Fields.pick({ title: true, kind: true, dueOn: true, note: true }).safeParse({ ...input, note: input.note ?? null });
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };
  if (input.leadId && !Id.safeParse(input.leadId).success) return { ok: false, message: "Deze lead bestaat niet." };
  const { user, agency } = await getSession();
  if (!agency) return { ok: false, message: "Je account hoort nog niet bij een bureau." };
  const db = await createClient();
  let position = 0;
  if (input.leadId) {
    const { data: last } = await db.from("tasks").select("position").eq("agency_id", agency.id).eq("lead_id", input.leadId)
      .order("position", { ascending: false }).limit(1).maybeSingle();
    position = ((last?.position as number | undefined) ?? -1) + 1;
    if (input.afterId && (input.afterId === "start" || Id.safeParse(input.afterId).success)) {
      const { data: all } = await db.from("tasks").select("id").eq("agency_id", agency.id).eq("lead_id", input.leadId).order("position").order("created_at");
      const ids = ((all ?? []) as { id: string }[]).map((t) => t.id);
      const at = input.afterId === "start" ? 0 : ids.includes(input.afterId) ? ids.indexOf(input.afterId) + 1 : -1;
      if (at >= 0) {
        await Promise.all(ids.map((tid, i) => db.from("tasks").update({ position: i < at ? i : i + 1 }).eq("id", tid).eq("agency_id", agency.id)));
        position = at;
      }
    }
  }
  const { error } = await db.from("tasks").insert({ agency_id: agency.id, lead_id: input.leadId, position, created_by: user.id, in_planning: input.inPlanning ?? true, ...toRow(parsed.data) });
  if (error) return { ok: false, message: "De taak kon niet worden bewaard." };
  refresh(input.leadId);
  return { ok: true, message: "Taak toegevoegd." };
}

export async function updateTask(id: string, patch: Partial<Fields>): Promise<ActionResult> {
  if (!Id.safeParse(id).success) return { ok: false, message: "Deze taak bestaat niet." };
  const parsed = Fields.partial().safeParse(patch);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };
  const { agency } = await getSession();
  if (!agency) return { ok: false, message: "Je account hoort nog niet bij een bureau." };
  const db = await createClient();
  const { data, error } = await db.from("tasks").update(toRow(parsed.data)).eq("id", id).eq("agency_id", agency.id).select("lead_id").maybeSingle();
  if (error || !data) return { ok: false, message: "De taak kon niet worden bewaard." };
  refresh(data.lead_id as string | null);
  return { ok: true, message: "Opgeslagen." };
}

export async function setTaskDone(id: string, done: boolean): Promise<ActionResult> {
  if (!Id.safeParse(id).success) return { ok: false, message: "Deze taak bestaat niet." };
  const { agency } = await getSession();
  if (!agency) return { ok: false, message: "Je account hoort nog niet bij een bureau." };
  const db = await createClient();
  const { data, error } = await db.from("tasks").update({ done_at: done ? new Date().toISOString() : null }).eq("id", id).eq("agency_id", agency.id).select("lead_id").maybeSingle();
  if (error || !data) return { ok: false, message: "Dat lukte niet. Probeer het opnieuw." };
  refresh(data.lead_id as string | null);
  return { ok: true };
}

export async function deleteTask(id: string): Promise<ActionResult> {
  if (!Id.safeParse(id).success) return { ok: false, message: "Deze taak bestaat niet." };
  const { agency } = await getSession();
  if (!agency) return { ok: false, message: "Je account hoort nog niet bij een bureau." };
  const db = await createClient();
  const { data, error } = await db.from("tasks").delete().eq("id", id).eq("agency_id", agency.id).select("lead_id").maybeSingle();
  if (error || !data) return { ok: false, message: "De taak kon niet worden verwijderd." };
  refresh(data.lead_id as string | null);
  return { ok: true, message: "Taak verwijderd." };
}

// "Zet in je planning": puts the open steps of a lead (or one step) in the Planning.
export async function putInPlanning(leadId: string, taskId?: string): Promise<ActionResult> {
  if (!Id.safeParse(leadId).success || (taskId && !Id.safeParse(taskId).success)) return { ok: false, message: "Deze lead bestaat niet." };
  const { agency } = await getSession();
  if (!agency) return { ok: false, message: "Je account hoort nog niet bij een bureau." };
  const db = await createClient();
  let q = db.from("tasks").update({ in_planning: true }).eq("agency_id", agency.id).eq("lead_id", leadId).is("done_at", null);
  if (taskId) q = q.eq("id", taskId);
  const { error } = await q;
  if (error) return { ok: false, message: "Dat lukte niet. Probeer het opnieuw." };
  refresh(leadId);
  return { ok: true };
}

// Moves a step of a lead one place up or down.
export async function moveTask(id: string, direction: "up" | "down"): Promise<ActionResult> {
  if (!Id.safeParse(id).success) return { ok: false, message: "Deze taak bestaat niet." };
  const { agency } = await getSession();
  if (!agency) return { ok: false, message: "Je account hoort nog niet bij een bureau." };
  const db = await createClient();
  const { data: task } = await db.from("tasks").select("id, lead_id").eq("id", id).eq("agency_id", agency.id).maybeSingle();
  if (!task?.lead_id) return { ok: false, message: "Deze taak bestaat niet." };
  const { data: all } = await db.from("tasks").select("id, due_on").eq("agency_id", agency.id).eq("lead_id", task.lead_id).order("position").order("created_at");
  const rows = (all ?? []) as { id: string; due_on: string | null }[];
  const ids = rows.map((t) => t.id);
  const i = ids.indexOf(id);
  const j = direction === "up" ? i - 1 : i + 1;
  if (i < 0 || j < 0 || j >= ids.length) return { ok: true };
  [ids[i], ids[j]] = [ids[j], ids[i]];
  // The dates stay in their place in the order, so the plan keeps running forward in time: the two steps
  // swap dates as well (test report 13 December 2026).
  const dateAt = rows.map((r) => r.due_on);
  await Promise.all(ids.map((tid, pos) => db.from("tasks").update(
    pos === i || pos === j ? { position: pos, due_on: dateAt[pos] } : { position: pos },
  ).eq("id", tid).eq("agency_id", agency.id)));
  refresh(task.lead_id as string);
  return { ok: true };
}
