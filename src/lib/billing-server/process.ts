import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { cancelSubscription, createSubscription, getPayment, webhookUrlFor } from "@/lib/mollie";
import {
  mollieAmount, mollieInterval, nextPaidUntil, paymentDescription, priceFor, splitTotal, toCents, toInterval, ymd, type Interval,
} from "@/lib/billing";
import { toPlanId } from "@/lib/plans";
import { COMPANY, VAT_RATE } from "@/lib/company";

type AgencyBilling = {
  id: string; name: string; plan: string; paid_until: string | null; billing_interval: Interval | null;
  mollie_customer_id: string | null; mollie_subscription_id: string | null;
  billing_name: string | null; billing_address: string | null; billing_postcode: string | null; billing_city: string | null; billing_vat: string | null;
};
const AGENCY_COLS = "id, name, plan, paid_until, billing_interval, mollie_customer_id, mollie_subscription_id, billing_name, billing_address, billing_postcode, billing_city, billing_vat";

// Looks up a payment at Mollie (never trusting what was posted to us) and brings Seinlo in line with it.
// Called by the webhook and when someone comes back from paying. Safe to call more than once:
// a payment is only turned into "paid" once, by a conditional update.
export async function processPayment(molliePaymentId: string, origin: string): Promise<"paid" | "open" | "failed" | "unknown"> {
  const db = createAdminClient();
  const p = await getPayment(molliePaymentId);

  let { data: row } = await db.from("payments").select("*").eq("mollie_payment_id", p.id).maybeSingle();

  // A payment from a running subscription: Seinlo has not seen it yet.
  if (!row && p.subscriptionId) {
    const { data: agency } = await db.from("agencies").select(AGENCY_COLS).eq("mollie_subscription_id", p.subscriptionId).maybeSingle();
    if (!agency) return "unknown";
    const a = agency as AgencyBilling;
    const split = splitTotal(toCents(p.amount.value));
    const { data: inserted } = await db.from("payments").upsert({
      agency_id: a.id, mollie_payment_id: p.id, kind: "recurring",
      plan: a.plan === "trial" ? "freelancer" : a.plan, billing_interval: a.billing_interval ?? "month",
      status: "open", amount_excl_cents: split.exclCents, vat_cents: split.vatCents, amount_cents: split.totalCents,
    }, { onConflict: "mollie_payment_id" }).select("*").single();
    row = inserted;
  }
  if (!row) return "unknown";

  if (p.status === "paid") {
    // Only the first caller gets the row back; everyone else stops here.
    const { data: claimed } = await db.from("payments").update({ status: "paid", paid_at: p.paidAt ?? new Date().toISOString() })
      .eq("id", row.id).neq("status", "paid").select("*").maybeSingle();
    if (claimed && claimed.agency_id) {
      try {
        await activate(claimed, p.customerId ?? null, origin);
      } catch (e) {
        // Undo the claim, so the next webhook call (Mollie retries) tries again.
        await db.from("payments").update({ status: row.status === "paid" ? "open" : row.status }).eq("id", row.id);
        throw e;
      }
    }
    return "paid";
  }
  if (p.status === "failed" || p.status === "expired" || p.status === "canceled") {
    await db.from("payments").update({ status: p.status }).eq("id", row.id).neq("status", "paid");
    if (row.kind === "recurring" && row.agency_id) {
      await db.from("agencies").update({ subscription_status: "past_due" }).eq("id", row.agency_id);
    }
    return "failed";
  }
  await db.from("payments").update({ status: p.status }).eq("id", row.id).neq("status", "paid");
  return "open";
}

type PaymentRow = { id: string; agency_id: string; kind: "first" | "recurring"; plan: string; billing_interval: Interval; paid_at: string };

async function activate(pay: PaymentRow, customerId: string | null, origin: string) {
  const db = createAdminClient();
  const { data } = await db.from("agencies").select(AGENCY_COLS).eq("id", pay.agency_id).single();
  const a = data as AgencyBilling;
  const plan = toPlanId(pay.plan);
  const interval = toInterval(pay.billing_interval);
  const from = a.paid_until && new Date(a.paid_until) > new Date() ? new Date(a.paid_until) : new Date();
  const until = nextPaidUntil(a.paid_until, interval);

  const update: Record<string, unknown> = { paid_until: until.toISOString(), subscription_status: "active" };

  if (pay.kind === "first") {
    // The first payment gave Mollie permission to charge again; now start the subscription,
    // with its first charge when this paid period ends. An older subscription is stopped first.
    const customer = customerId ?? a.mollie_customer_id;
    if (!customer) throw new Error("Mollie-klant ontbreekt bij een eerste betaling.");
    if (a.mollie_subscription_id && a.mollie_customer_id) await cancelSubscription(a.mollie_customer_id, a.mollie_subscription_id);
    const sub = await createSubscription(customer, {
      amount: mollieAmount(priceFor(plan, interval).totalCents),
      interval: mollieInterval(interval),
      startDate: ymd(until),
      description: paymentDescription(plan, interval),
      webhookUrl: webhookUrlFor(origin),
      metadata: { agency_id: a.id },
    });
    Object.assign(update, { plan, chosen_plan: plan, billing_interval: interval, mollie_subscription_id: sub.id, mollie_customer_id: customer });
  }
  await db.from("agencies").update(update).eq("id", a.id);

  // The invoice: a number and a copy of the details, so it stays the same even if the agency changes or leaves.
  const { data: number } = await db.rpc("next_invoice_number");
  const { data: amounts } = await db.from("payments").select("amount_excl_cents, vat_cents, amount_cents").eq("id", pay.id).single();
  await db.from("payments").update({
    invoice_number: number,
    invoice_details: {
      date: pay.paid_at,
      seller: { ...COMPANY },
      buyer: { name: a.billing_name ?? a.name, address: a.billing_address, postcode: a.billing_postcode, city: a.billing_city, vat: a.billing_vat },
      line: `${paymentDescription(plan, interval)}, ${dateText(from)} tot en met ${dateText(new Date(until.getTime() - 86_400_000))}`,
      vat_rate: VAT_RATE,
      ...amounts,
    },
  }).eq("id", pay.id);
}

const dateText = (d: Date) =>
  new Intl.DateTimeFormat("nl-NL", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Amsterdam" }).format(d);
