import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";
import { listLeads } from "@/lib/leads";
import { agencyTasks } from "@/lib/tasks/load";
import { amsterdamDay, weekStart } from "@/lib/tasks/shape";
import { PlanningView } from "./PlanningView";

export const metadata = { title: "Planning | Seinlo" };

const DAY = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;

export default async function PlanningPage({ searchParams }: { searchParams: Promise<{ maand?: string; week?: string; weergave?: string }> }) {
  const { agency } = await getSession();
  if (!agency) redirect("/app");
  const today = amsterdamDay();
  const p = await searchParams;
  const view = p.weergave === "maand" || p.maand ? "month" : "week";
  const month = p.maand && /^\d{4}-(0[1-9]|1[0-2])$/.test(p.maand) ? p.maand : today.slice(0, 7);
  const week = weekStart(p.week && DAY.test(p.week) ? p.week : today);
  const db = await createClient();
  const [tasks, leads] = await Promise.all([agencyTasks(db, agency.id), listLeads(db, agency.id)]);
  return <PlanningView tasks={tasks} leads={leads} today={today} month={month} week={week} view={view} />;
}
