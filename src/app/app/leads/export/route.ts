import { getSession } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";
import { listLeads } from "@/lib/leads";
import { applyFilters, leadsCsv, parseFilters, STATUS_LABELS } from "@/lib/leads-shared";
import { SIGNAL_LABELS } from "@/components/SignalBadge";

// "Exporteer" on the Leads page: the leads that match the filters on screen, as a CSV file.
export async function GET(request: Request) {
  const { user, agency } = await getSession();
  if (!agency) return new Response("Je account hoort nog niet bij een bureau.", { status: 403 });
  const params = Object.fromEntries(new URL(request.url).searchParams);
  const db = await createClient();
  const rows = applyFilters(await listLeads(db, agency.id), parseFilters(params), user?.id ?? null);
  const csv = leadsCsv(rows, (s) => STATUS_LABELS[s], (s) => SIGNAL_LABELS[s]);
  const day = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Amsterdam" }).format(new Date());
  // The byte order mark makes Excel read the file as UTF-8, so é and ’ show correctly.
  return new Response(`\uFEFF${csv}`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="seinlo-leads-${day}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
