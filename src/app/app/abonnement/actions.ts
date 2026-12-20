"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/session";
import { createAdminClient } from "@/lib/supabase/admin";
import { hasEnv } from "@/lib/env.server";
import { originFromHeaders } from "@/lib/url";
import { cancelSubscription, createCustomer, createPayment, updateSubscription, webhookUrlFor } from "@/lib/mollie";
import { cleanBilling, mollieAmount, paymentDescription, priceFor, toInterval } from "@/lib/billing";
import { planById, toOfferedPlanId, type PlanId } from "@/lib/plans";

export type CheckoutState = { error?: string };

async function ownerAgency() {
  const { user, role, agency } = await getSession();
  if (!agency || role !== "owner") return null;
  return { user, agency };
}

// More people in the team than the plan allows?
async function tooManyPeople(agencyId: string, plan: PlanId) {
  const db = createAdminClient();
  const { count } = await db.from("agency_members").select("user_id", { count: "exact", head: true }).eq("agency_id", agencyId);
  return (count ?? 1) > planById(plan).limits.users;
}

// Saves the billing details, then sends the owner to Mollie for the first payment.
export async function startCheckout(_: CheckoutState, fd: FormData): Promise<CheckoutState> {
  const owner = await ownerAgency();
  if (!owner) return { error: "Alleen de eigenaar van het bureau kan een abonnement kiezen." };
  if (!hasEnv("MOLLIE_API_KEY")) return { error: "Betalen staat nog niet aan. Probeer het later nog eens." };
  const plan = toOfferedPlanId(fd.get("plan"));
  const interval = toInterval(fd.get("interval"));
  const billing = cleanBilling(Object.fromEntries(fd));
  if (!billing.ok) return { error: billing.error };
  if (await tooManyPeople(owner.agency.id, plan)) {
    return { error: `${planById(plan).name} is voor ${planById(plan).limits.users} gebruiker. Verwijder eerst collega’s bij Profiel, of kies Bureau.` };
  }

  const db = createAdminClient();
  const b = billing.value;
  await db.from("agencies").update({
    billing_name: b.name, billing_address: b.address, billing_postcode: b.postcode, billing_city: b.city, billing_vat: b.vat || null,
  }).eq("id", owner.agency.id);

  const origin = originFromHeaders(await headers());
  const price = priceFor(plan, interval);
  let checkout: string | undefined;
  try {
    const { data: row } = await db.from("agencies").select("mollie_customer_id").eq("id", owner.agency.id).single();
    let customerId = (row?.mollie_customer_id as string | null) ?? null;
    if (!customerId) {
      const customer = await createCustomer({ name: b.name, email: owner.user.email ?? "", metadata: { agency_id: owner.agency.id } });
      customerId = customer.id;
      await db.from("agencies").update({ mollie_customer_id: customerId }).eq("id", owner.agency.id);
    }
    const ref = crypto.randomUUID();
    const payment = await createPayment({
      amount: mollieAmount(price.totalCents),
      description: paymentDescription(plan, interval),
      redirectUrl: `${origin}/app/abonnement?betaling=${ref}`,
      webhookUrl: webhookUrlFor(origin),
      customerId,
      sequenceType: "first",
      locale: "nl_NL",
      metadata: { agency_id: owner.agency.id, ref },
    });
    const { error } = await db.from("payments").insert({
      id: ref, agency_id: owner.agency.id, mollie_payment_id: payment.id, kind: "first", plan, billing_interval: interval,
      status: payment.status, amount_excl_cents: price.exclCents, vat_cents: price.vatCents, amount_cents: price.totalCents,
    });
    if (error) throw error;
    checkout = payment._links.checkout?.href;
  } catch (e) {
    console.error("startCheckout", e);
    return { error: "Mollie kon de betaling niet klaarzetten. Probeer het zo nog eens." };
  }
  if (!checkout) return { error: "Mollie gaf geen betaalpagina terug. Probeer het zo nog eens." };
  redirect(checkout);
}

// Another plan with the same period: the new price applies from the next payment.
export async function changePlan(fd: FormData): Promise<void> {
  const owner = await ownerAgency();
  if (!owner) return;
  const plan = toOfferedPlanId(fd.get("plan"));
  const db = createAdminClient();
  const { data: a } = await db.from("agencies")
    .select("mollie_customer_id, mollie_subscription_id, billing_interval, subscription_status").eq("id", owner.agency.id).single();
  if (!a?.mollie_customer_id || !a.mollie_subscription_id || a.subscription_status !== "active") return;
  if (await tooManyPeople(owner.agency.id, plan)) redirect("/app/abonnement?fout=team");
  const interval = toInterval(a.billing_interval);
  try {
    await updateSubscription(a.mollie_customer_id as string, a.mollie_subscription_id as string, {
      amount: mollieAmount(priceFor(plan, interval).totalCents),
      description: paymentDescription(plan, interval),
    });
  } catch (e) {
    console.error("changePlan", e);
    redirect("/app/abonnement?fout=wissel");
  }
  await db.from("agencies").update({ plan, chosen_plan: plan }).eq("id", owner.agency.id);
  revalidatePath("/app", "layout");
  redirect("/app/abonnement?gewisseld=1");
}

// Stops future payments. Everything keeps working until the end of the period already paid.
export async function cancelPlan(): Promise<void> {
  const owner = await ownerAgency();
  if (!owner) return;
  const db = createAdminClient();
  const { data: a } = await db.from("agencies").select("mollie_customer_id, mollie_subscription_id").eq("id", owner.agency.id).single();
  if (a?.mollie_customer_id && a.mollie_subscription_id) {
    try {
      await cancelSubscription(a.mollie_customer_id as string, a.mollie_subscription_id as string);
    } catch (e) {
      console.error("cancelPlan", e);
      redirect("/app/abonnement?fout=opzeggen");
    }
  }
  await db.from("agencies").update({ subscription_status: "cancelled", mollie_subscription_id: null }).eq("id", owner.agency.id);
  revalidatePath("/app", "layout");
  redirect("/app/abonnement?opgezegd=1");
}
