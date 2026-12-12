import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";
import { agencyTasks } from "@/lib/tasks/load";
import { amsterdamDay } from "@/lib/tasks/shape";
import { PlanningView } from "./PlanningView";

export const metadata = { title: "Planning | Seinlo" };

export default async function PlanningPage({ searchParams }: { searchParams: Promise<{ maand?: string }> }) {
  const { agency } = await getSession();
  if (!agency) redirect("/app");
  const today = amsterdamDay();
  const asked = (await searchParams).maand;
  const month = asked && /^\d{4}-(0[1-9]|1[0-2])$/.test(asked) ? asked : today.slice(0, 7);
  const tasks = await agencyTasks(await createClient(), agency.id);
  return <PlanningView tasks={tasks} today={today} month={month} />;
}
