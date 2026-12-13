import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { PlanId } from "@/lib/plans";

export type Agency = {
  id: string; name: string; plan: "trial" | PlanId; chosen_plan: PlanId; trial_ends_at: string;
  paid_until: string | null; is_tester: boolean; subscription_status: "none" | "active" | "cancelled" | "past_due";
  billing_interval: "month" | "year" | null;
};

// The logged-in user, their profile and their agency. Sends logged-out visitors to /inloggen.
export const getSession = cache(async () => {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect("/inloggen");

  const [{ data: profile, error: pErr }, { data: membership, error: mErr }] = await Promise.all([
    supabase.from("profiles").select("full_name").eq("id", auth.user.id).maybeSingle(),
    supabase
      .from("agency_members")
      .select("role, agencies (id, name, plan, chosen_plan, trial_ends_at, paid_until, is_tester, subscription_status, billing_interval)")
      .eq("user_id", auth.user.id)
      .limit(1)
      .maybeSingle(),
  ]);
  if (pErr || mErr) throw new Error("Je account kon niet geladen worden.");

  const agency = (membership?.agencies ?? null) as unknown as Agency | null;
  return {
    user: auth.user,
    fullName: String(profile?.full_name ?? auth.user.email ?? ""),
    role: (membership?.role ?? "member") as "owner" | "member",
    agency,
  };
});

export function formatDate(iso: string) {
  return new Intl.DateTimeFormat("nl-NL", { day: "numeric", month: "long", timeZone: "Europe/Amsterdam" }).format(new Date(iso));
}

export function trialDaysLeft(iso: string) {
  return Math.max(0, Math.ceil((new Date(iso).getTime() - Date.now()) / 86_400_000));
}
