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
  const db = await createClient();
  const [tasks, leads] = await Promise.all([agencyTasks(db, agency.id), listLeads(db, agency.id)]);
  // Without a chosen week: this week if it still has open actions, otherwise the first week that does
  // (on a Sunday the rest of the week is often empty and the steps start on Monday).
  const thisWeek = weekStart(today);
  const open = tasks.filter((t) => !t.doneAt && t.dueOn && t.dueOn >= today).map((t) => t.dueOn as string).sort();
  const firstOpen = open[0] ? weekStart(open[0]) : null;
  const fallback = firstOpen && !open.some((d) => weekStart(d) === thisWeek) ? firstOpen : thisWeek;
  const week = p.week && DAY.test(p.week) ? weekStart(p.week) : fallback;
  return <PlanningView tasks={tasks} leads={leads} today={today} month={month} week={week} view={view} />;
}
