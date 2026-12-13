// Prices and periods for payments. Pure, so it can be tested without Mollie or a database.
import { VAT_RATE } from "./company";
import { planById, type PlanId } from "./plans";

export type Interval = "month" | "year";

export const toInterval = (v: unknown): Interval => (v === "year" ? "year" : "month");

export type Price = { exclCents: number; vatCents: number; totalCents: number };

export function priceFor(plan: PlanId, interval: Interval, rate = VAT_RATE): Price {
  const p = planById(plan);
  const exclCents = Math.round((interval === "year" ? p.yearly : p.monthly) * 100);
  const vatCents = Math.round(exclCents * rate);
  return { exclCents, vatCents, totalCents: exclCents + vatCents };
}

// Splits an amount Mollie charged (with any btw) back into its parts.
export function splitTotal(totalCents: number, rate = VAT_RATE): Price {
  const exclCents = Math.round(totalCents / (1 + rate));
  return { exclCents, vatCents: totalCents - exclCents, totalCents };
}

// Mollie wants "8.47" as a string with two decimals.
export const mollieAmount = (cents: number) => ({ currency: "EUR", value: (cents / 100).toFixed(2) });

export const toCents = (value: string) => Math.round(Number(value) * 100);

export const euroText = (cents: number) =>
  new Intl.NumberFormat("nl-NL", { style: "currency", currency: "EUR" }).format(cents / 100);

// One period later. A month after 31 January is the last day of February, not 3 March.
export function addInterval(from: Date, interval: Interval): Date {
  const d = new Date(from.getTime());
  const day = d.getUTCDate();
  d.setUTCDate(1);
  if (interval === "year") d.setUTCFullYear(d.getUTCFullYear() + 1);
  else d.setUTCMonth(d.getUTCMonth() + 1);
  const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  d.setUTCDate(Math.min(day, last));
  return d;
}

// The new end of the paid period: one period after today, or after the current end if that is later
// (so nobody loses days they already paid for).
export function nextPaidUntil(current: string | null, interval: Interval, now: Date = new Date()): Date {
  const base = current && new Date(current) > now ? new Date(current) : now;
  return addInterval(base, interval);
}

export const ymd = (d: Date) => d.toISOString().slice(0, 10);

export const intervalText = (i: Interval) => (i === "year" ? "per jaar" : "per maand");
export const mollieInterval = (i: Interval) => (i === "year" ? "12 months" : "1 month");

export function paymentDescription(plan: PlanId, interval: Interval) {
  return `Seinlo ${planById(plan).name}, ${interval === "year" ? "jaarabonnement" : "maandabonnement"}`;
}

// Billing details a business fills in once. A btw number is optional (freelancers often have one, small ones may not).
export type BillingDetails = { name: string; address: string; postcode: string; city: string; vat: string };

export function cleanBilling(input: Record<string, unknown>): { ok: true; value: BillingDetails } | { ok: false; error: string } {
  const t = (k: string, max = 120) => String(input[k] ?? "").trim().slice(0, max);
  const value = { name: t("name"), address: t("address"), postcode: t("postcode", 10).toUpperCase(), city: t("city", 80), vat: t("vat", 20).toUpperCase().replace(/\s+/g, "") };
  if (!value.name || !value.address || !value.postcode || !value.city) {
    return { ok: false, error: "Vul de bedrijfsnaam en het adres in. Die komen op je factuur." };
  }
  if (!/^[1-9][0-9]{3} ?[A-Z]{2}$/.test(value.postcode)) return { ok: false, error: "Vul een Nederlandse postcode in, zoals 1234 AB." };
  if (value.vat && !/^NL[0-9]{9}B[0-9]{2}$/.test(value.vat)) return { ok: false, error: "Dat btw-nummer klopt niet. Het ziet eruit als NL123456789B01, of laat het leeg." };
  return { ok: true, value };
}
