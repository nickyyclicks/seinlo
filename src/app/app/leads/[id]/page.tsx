import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { z } from "zod";
import { getSession } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";
import { getLeadDetail } from "@/lib/leads";
import { listAudits } from "@/lib/audit/store";
import { getLatestDraft } from "@/lib/outreach/store";
import { originFromHeaders } from "@/lib/url";
import { limitsFor } from "@/lib/plans";
import { latestPlan, leadTasks, plansThisMonth } from "@/lib/tasks/load";
import { amsterdamDay } from "@/lib/tasks/shape";
import { LeadProfile } from "./LeadProfile";

export const metadata = { title: "Lead | Seinlo" };
// Writing messages or running a website check can take up to a minute.
export const maxDuration = 120;

export default async function LeadPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) notFound();
  const { user, agency } = await getSession();
  if (!agency) redirect("/app");
  const db = await createClient();
  const [detail, draft, audits, { data: profile }, tasks, plan, used] = await Promise.all([
    getLeadDetail(db, agency.id, id),
    getLatestDraft(db, agency.id, id).catch(() => null),
    listAudits(db, agency.id, { leadId: id, limit: 5 }).catch(() => []),
    db.from("agency_profiles").select("default_formality").eq("agency_id", agency.id).maybeSingle(),
    leadTasks(db, agency.id, id).catch(() => []),
    latestPlan(db, agency.id, id).catch(() => null),
    plansThisMonth(db, agency.id).catch(() => 0),
  ]);
  if (!detail) notFound();
  const formality = profile?.default_formality === "u" ? "u" : "je";
  const origin = originFromHeaders(await headers());
  const total = limitsFor(agency).dealPlansPerMonth;
  const deal = { tasks, plan, today: amsterdamDay(), allowance: { total, left: total === null ? null : Math.max(0, total - used) } };
  return <LeadProfile d={detail} userId={user?.id ?? null} draft={draft} defaultFormality={formality} audits={audits} origin={origin} deal={deal} />;
}
