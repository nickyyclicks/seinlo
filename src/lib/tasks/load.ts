import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { isTaskKind, type Task } from "./shape";

// Loads tasks with the logged-in user's client, so the security rules only show the agency's own.

export const TASK_COLUMNS = "id, lead_id, plan_id, position, title, kind, due_on, done_at, note, draft_subject, draft_body, in_planning, lead:leads(company:companies(name))";

type Row = {
  id: string; lead_id: string | null; plan_id: string | null; position: number; title: string; kind: string; due_on: string | null;
  done_at: string | null; note: string | null; draft_subject: string | null; draft_body: string | null; in_planning: boolean | null;
  lead: { company: { name: string } | null } | null;
};

export const taskFromRow = (r: Row): Task => ({
  id: r.id, leadId: r.lead_id, companyName: r.lead?.company?.name ?? null, planId: r.plan_id, position: r.position,
  title: r.title, kind: isTaskKind(r.kind) ? r.kind : "other", dueOn: r.due_on, doneAt: r.done_at, note: r.note,
  draftSubject: r.draft_subject, draftBody: r.draft_body, inPlanning: r.in_planning !== false,
});

export async function leadTasks(db: SupabaseClient, agencyId: string, leadId: string): Promise<Task[]> {
  const { data } = await db.from("tasks").select(TASK_COLUMNS).eq("agency_id", agencyId).eq("lead_id", leadId)
    .order("position").order("created_at").limit(200);
  return ((data ?? []) as unknown as Row[]).map(taskFromRow);
}

// Tasks in the Planning: open ones (all of them) plus tasks done in the last 14 days, for the Planning page and Vandaag.
export async function agencyTasks(db: SupabaseClient, agencyId: string): Promise<Task[]> {
  const since = new Date(Date.now() - 14 * 864e5).toISOString();
  const { data } = await db.from("tasks").select(TASK_COLUMNS).eq("agency_id", agencyId).eq("in_planning", true)
    .or(`done_at.is.null,done_at.gte.${since}`).order("due_on", { ascending: true, nullsFirst: false }).order("position").limit(1000);
  return ((data ?? []) as unknown as Row[]).map(taskFromRow);
}

export type PlanInfo = { id: string; summary: string | null; warnings: string[]; createdAt: string } | null;

export async function latestPlan(db: SupabaseClient, agencyId: string, leadId: string): Promise<PlanInfo> {
  const { data } = await db.from("deal_plans").select("id, summary, warnings, created_at").eq("agency_id", agencyId).eq("lead_id", leadId)
    .order("created_at", { ascending: false }).limit(1).maybeSingle();
  if (!data) return null;
  return { id: data.id as string, summary: data.summary as string | null, warnings: (data.warnings as string[] | null) ?? [], createdAt: data.created_at as string };
}

export async function plansThisMonth(db: SupabaseClient, agencyId: string): Promise<number> {
  const now = new Date();
  const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)).toISOString();
  const { count } = await db.from("deal_plans").select("id", { count: "exact", head: true }).eq("agency_id", agencyId).gte("created_at", monthStart);
  return count ?? 0;
}
