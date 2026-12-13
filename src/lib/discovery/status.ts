import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";

// Where the agency stands with "Zoek nieuwe bedrijven", for the Vandaag screen. Mirrors the rules in
// claim_discovery_run (the database has the final say when the button is pressed).

export type SearchState = {
  running: boolean;
  // The latest search that found leads: its leads are this week's list.
  lastFound: { id: string; finishedAt: string; leads: number; focus: string | null; checked: number; rejected: Record<string, number> } | null;
  // The latest search, when it found nothing or failed after the last successful one.
  lastProblem: { id: string; status: "empty" | "failed"; message: string | null } | null;
  nextAt: string | null; // when the next search is allowed; null = now
  triesLeft: number;
  // Test account (the owner's own agencies): may free the weekly search again.
  tester: boolean;
};

const WEEK = 7 * 864e5;

export async function searchState(db: SupabaseClient, agencyId: string): Promise<SearchState> {
  const { data: ag } = await db.from("agencies").select("is_tester").eq("id", agencyId).maybeSingle();
  const { data } = await db.from("discovery_runs").select("id, status, started_at, finished_at, leads_added, error, focus, stats")
    .eq("agency_id", agencyId).order("started_at", { ascending: false }).limit(10);
  const runs = (data ?? []) as { id: string; status: string; started_at: string; finished_at: string | null; leads_added: number; error: string | null; focus: string | null; stats: { checked?: number; rejected?: Record<string, number> } | null }[];
  const now = Date.now();
  const running = runs.some((r) => r.status === "running" && now - new Date(r.started_at).getTime() < 15 * 60_000);
  const found = runs.find((r) => r.status === "succeeded");
  const latest = runs.find((r) => r.status !== "running");
  const problem = latest && (latest.status === "empty" || latest.status === "failed") && (!found || latest.started_at > found.started_at) ? latest : null;
  const tries = runs.filter((r) => now - new Date(r.started_at).getTime() < WEEK).length;
  const weeklyAt = found ? new Date(found.started_at).getTime() + WEEK : 0;
  return {
    running,
    lastFound: found ? { id: found.id, finishedAt: found.finished_at ?? found.started_at, leads: found.leads_added, focus: found.focus, checked: found.stats?.checked ?? 0, rejected: found.stats?.rejected ?? {} } : null,
    lastProblem: problem ? { id: problem.id, status: problem.status as "empty" | "failed", message: problem.error } : null,
    nextAt: weeklyAt > now ? new Date(weeklyAt).toISOString() : null,
    triesLeft: Math.max(0, 3 - tries),
    tester: !!ag?.is_tester,
  };
}
