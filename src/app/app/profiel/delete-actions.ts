"use server";

import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { cancelSubscription } from "@/lib/mollie";

export type DeleteState = { error?: string };

// Deletes the account for good (AVG: the right to be forgotten).
// - The owner deletes the whole agency: all leads, messages, plans, audits and team members.
//   A running Mollie subscription is stopped first, so nobody is charged afterwards.
// - A team member deletes only their own login.
// Invoices stay for 7 years because the tax rules require it; they keep their own copy of the
// billing details and lose the link to the agency.
export async function deleteAccount(_: DeleteState, fd: FormData): Promise<DeleteState> {
  const { user, role, agency } = await getSession();
  const typed = String(fd.get("confirm") ?? "").trim().toLowerCase();
  const expected = role === "owner" && agency ? agency.name.trim().toLowerCase() : "verwijder";
  if (typed !== expected) {
    return { error: role === "owner" && agency ? `Typ de naam van je bureau (${agency.name}) om te bevestigen.` : "Typ verwijder om te bevestigen." };
  }

  const admin = createAdminClient();
  if (role === "owner" && agency) {
    const { data: billing } = await admin.from("agencies").select("mollie_customer_id, mollie_subscription_id").eq("id", agency.id).single();
    if (billing?.mollie_customer_id && billing.mollie_subscription_id) {
      try {
        await cancelSubscription(billing.mollie_customer_id as string, billing.mollie_subscription_id as string);
      } catch {
        return { error: "Je abonnement kon niet gestopt worden, dus we hebben nog niets verwijderd. Probeer het zo nog eens." };
      }
    }
    const { data: members } = await admin.from("agency_members").select("user_id").eq("agency_id", agency.id);
    const { error } = await admin.from("agencies").delete().eq("id", agency.id);
    if (error) return { error: "Verwijderen lukte niet. Probeer het zo nog eens." };
    for (const m of members ?? []) await admin.auth.admin.deleteUser(m.user_id as string);
  } else {
    const { error } = await admin.auth.admin.deleteUser(user.id);
    if (error) return { error: "Verwijderen lukte niet. Probeer het zo nog eens." };
  }

  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/account-verwijderd");
}
