import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";
import { listLeads } from "@/lib/leads";
import { applyFilters, parseFilters } from "@/lib/leads-shared";
import { LeadsView, PAGE_SIZE } from "./LeadsView";

export const metadata = { title: "Leads | Seinlo" };

export default async function LeadsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { user, agency } = await getSession();
  if (!agency) redirect("/app");
  const params = await searchParams;
  const filters = parseFilters(params);
  const db = await createClient();
  const [all, { count }] = await Promise.all([
    listLeads(db, agency.id),
    db.from("agency_members").select("user_id", { count: "exact", head: true }).eq("agency_id", agency.id),
  ]);
  const shown = applyFilters(all, filters, user?.id ?? null);
  const pages = Math.max(1, Math.ceil(shown.length / PAGE_SIZE));
  const page = Math.min(pages, Math.max(1, Number(params.pagina) || 1));
  return <LeadsView all={all} shown={shown} filters={filters} page={page} team={(count ?? 1) > 1} />;
}
