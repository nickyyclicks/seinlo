"use server";

import { after } from "next/server";
import { revalidatePath } from "next/cache";
import { accessFor, LOCKED_MESSAGE } from "@/lib/access";
import { getSession } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { claimSearch, runSearch } from "@/lib/discovery/run";

const MAX_FOCUS = 200;

// Test accounts only: frees the weekly search again by moving this agency's earlier searches back
// eight days. Leads, pain points and plans stay as they are.
export async function resetSearchForTest(): Promise<{ ok: boolean; message?: string }> {
  const { agency } = await getSession();
  if (!agency) return { ok: false, message: "Je account hoort nog niet bij een bureau." };
  const admin = createAdminClient();
  const { data } = await admin.from("agencies").select("is_tester").eq("id", agency.id).maybeSingle();
  if (!data?.is_tester) return { ok: false, message: "Dit kan alleen bij een testaccount." };
  const { data: runs } = await admin.from("discovery_runs").select("id, started_at").eq("agency_id", agency.id)
    .gt("started_at", new Date(Date.now() - 8 * 864e5).toISOString()).neq("status", "running");
  for (const r of (runs ?? []) as { id: string; started_at: string }[]) {
    await admin.from("discovery_runs").update({ started_at: new Date(new Date(r.started_at).getTime() - 8 * 864e5).toISOString() }).eq("id", r.id);
  }
  revalidatePath("/app");
  return { ok: true };
}

// "Zoek nieuwe bedrijven". The search takes a few minutes, so it runs on the server after this answer
// is sent; the Vandaag screen checks every few seconds until the new companies are there.
// focus: optional, what the user wants this week in their own words ("restaurants in Groningen met een trage website").
export async function startSearch(focus?: string): Promise<{ ok: boolean; message?: string }> {
  const wish = String(focus ?? "").replace(/\s+/g, " ").trim();
  if (wish.length > MAX_FOCUS) return { ok: false, message: `Houd je focus kort: hooguit ${MAX_FOCUS} tekens.` };
  const { user, agency } = await getSession();
  if (!agency) return { ok: false, message: "Je account hoort nog niet bij een bureau." };
  if (!accessFor(agency).active) return { ok: false, message: LOCKED_MESSAGE };
  const db = await createClient();
  const { data: profile } = await db.from("agency_profiles").select("onboarded_at").eq("agency_id", agency.id).maybeSingle();
  if (!profile?.onboarded_at) return { ok: false, message: "Vul eerst je bureauprofiel in, dan weet Seinlo waar het naar moet zoeken." };

  const claimed = await claimSearch(agency.id, user.id);
  if (!claimed.ok) return { ok: false, message: claimed.message };
  if (wish) await createAdminClient().from("discovery_runs").update({ focus: wish }).eq("id", claimed.runId);
  after(() => runSearch(claimed.runId, agency.id));
  revalidatePath("/app");
  return { ok: true };
}

// "Stop zoeken": ends a search that hangs (for example when the server restarted during a search).
// The search is marked as stopped, so the Vandaag screen stops waiting and a new search can start.
export async function stopSearch(): Promise<{ ok: boolean; message?: string }> {
  const { agency } = await getSession();
  if (!agency) return { ok: false, message: "Je account hoort nog niet bij een bureau." };
  const { error } = await createAdminClient().from("discovery_runs")
    .update({ status: "failed", finished_at: new Date().toISOString(), error: "Je hebt de zoekronde gestopt. Je kunt het opnieuw proberen." })
    .eq("agency_id", agency.id).eq("status", "running");
  if (error) return { ok: false, message: "Stoppen lukte niet. Probeer het zo nog eens." };
  revalidatePath("/app");
  return { ok: true };
}
