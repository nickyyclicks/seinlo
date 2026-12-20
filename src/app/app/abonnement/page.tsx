import Link from "next/link";
import { headers } from "next/headers";
import { getSession, formatDate, trialDaysLeft } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { hasEnv } from "@/lib/env.server";
import { originFromHeaders } from "@/lib/url";
import { accessFor } from "@/lib/access";
import { euroText, intervalText, priceFor, toInterval } from "@/lib/billing";
import { PLANS, planById, toOfferedPlanId } from "@/lib/plans";
import { PRICE_NOTE } from "@/lib/company";
import { processPayment } from "@/lib/billing-server/process";
import { CheckoutForm } from "./CheckoutForm";
import { cancelPlan, changePlan } from "./actions";

export const metadata = { title: "Abonnement | Seinlo" };
export const dynamic = "force-dynamic";

const ERRORS: Record<string, string> = {
  team: "Je team is groter dan dat abonnement toestaat. Verwijder eerst collega’s bij Instellingen.",
  wissel: "Wisselen lukte niet. Probeer het zo nog eens.",
  opzeggen: "Opzeggen lukte niet. Probeer het zo nog eens.",
};

type Params = { betaling?: string; fout?: string; gewisseld?: string; opgezegd?: string };

export default async function SubscriptionPage({ searchParams }: { searchParams: Promise<Params> }) {
  const { role, agency } = await getSession();
  if (!agency) return <p className="sn-body">Je account hoort nog niet bij een bureau.</p>;
  const params = await searchParams;
  const owner = role === "owner";
  const admin = createAdminClient();

  // Coming back from Mollie: check the payment straight away, so it does not wait for the webhook.
  let result: string | null = null;
  if (params.betaling && /^[0-9a-f-]{36}$/.test(params.betaling)) {
    const { data: pay } = await admin.from("payments").select("mollie_payment_id, agency_id").eq("id", params.betaling).maybeSingle();
    if (pay && pay.agency_id === agency.id) {
      result = await processPayment(pay.mollie_payment_id as string, originFromHeaders(await headers())).catch(() => "open");
    }
  }

  const { data: a } = await admin.from("agencies")
    .select("plan, paid_until, billing_interval, subscription_status, billing_name, billing_address, billing_postcode, billing_city, billing_vat, is_tester, trial_ends_at, chosen_plan")
    .eq("id", agency.id).single();
  const supabase = await createClient();
  const { data: invoices } = owner
    ? await supabase.from("payments").select("id, invoice_number, paid_at, amount_cents").eq("agency_id", agency.id)
      .not("invoice_number", "is", null).order("paid_at", { ascending: false })
    : { data: [] };

  const status = String(a?.subscription_status ?? "none");
  const interval = toInterval(a?.billing_interval);
  const paid = a?.plan !== "trial" && status !== "none";
  const access = accessFor({ plan: String(a?.plan), trial_ends_at: String(a?.trial_ends_at), paid_until: a?.paid_until as string | null, is_tester: Boolean(a?.is_tester) });
  const until = a?.paid_until ? formatDate(a.paid_until as string) : null;
  const current = a?.plan && a.plan !== "trial" ? planById(a.plan as "start" | "freelancer" | "agency") : null;
  const showCheckout = owner && (!paid || status === "cancelled" || !access.active);

  return (
    <>
      <div className="sn-head">
        <div className="sn-head__text">
          <h1 className="sn-h1">Abonnement</h1>
          <p className="sn-sub">{(invoices ?? []).length ? "Je abonnement, betalingen en facturen." : "Je abonnement en betalen. Na je eerste betaling staan je facturen hier."}</p>
        </div>
      </div>

      {result === "paid" && <p className="sn-notice sn-notice--ok" role="status">Gelukt. Je betaling is binnen en je abonnement loopt. Je factuur staat hieronder.</p>}
      {result === "open" && <p className="sn-notice sn-notice--warn" role="status">Je betaling wordt nog verwerkt. Dat duurt meestal een paar minuten. Ververs deze pagina straks.</p>}
      {result === "failed" && <p className="sn-notice sn-notice--error" role="alert">De betaling is niet gelukt of afgebroken. Er is niets afgeschreven. Probeer het hieronder opnieuw.</p>}
      {params.gewisseld && <p className="sn-notice sn-notice--ok" role="status">Je abonnement is gewisseld. Het nieuwe bedrag geldt vanaf je volgende betaling.</p>}
      {params.opgezegd && <p className="sn-notice sn-notice--ok" role="status">Je abonnement is opgezegd. Er wordt niets meer afgeschreven{until ? `, en alles werkt nog tot ${until}` : ""}.</p>}
      {params.fout && ERRORS[params.fout] && <p className="sn-notice sn-notice--error" role="alert">{ERRORS[params.fout]}</p>}

      <section className="sn-bx" aria-label="Je abonnement">
        <div className="sn-row sn-row--plain">
          <div className="sn-row__main">
            {a?.is_tester ? (
              <><p className="sn-row__title">Testaccount</p><p className="sn-row__sub">Alles werkt, zonder betalen.</p></>
            ) : a?.plan === "trial" ? (
              <>
                <p className="sn-row__title">Proefperiode</p>
                <p className="sn-row__sub">
                  {access.active ? `Nog ${trialDaysLeft(String(a.trial_ends_at))} dagen, tot ${formatDate(String(a.trial_ends_at))}.` : "Afgelopen. Kies een abonnement om verder te gaan."}
                  {access.active && !a.is_tester && ` Tijdens de proefperiode gelden de aantallen van ${a.chosen_plan === "start" ? "Start" : "Freelancer"}.`}
                </p>
              </>
            ) : current ? (
              <>
                <p className="sn-row__title">{current.name}, {euroText(priceFor(current.id, interval).exclCents)} {intervalText(interval)}{PRICE_NOTE && `, ${PRICE_NOTE}`}</p>
                <p className="sn-row__sub">
                  {status === "active" && until && `Volgende betaling rond ${until}.`}
                  {status === "cancelled" && until && (access.active ? `Opgezegd. Alles werkt nog tot ${until}.` : "Opgezegd en afgelopen.")}
                  {status === "past_due" && "De laatste betaling is niet gelukt. Mollie probeert het opnieuw; lukt het niet, kies dan hieronder opnieuw een abonnement."}
                  {status === "none" && "Actief."}
                </p>
              </>
            ) : null}
          </div>
        </div>
      </section>

      {!owner && <p className="sn-body-s sn-muted">Alleen de eigenaar van je bureau kan het abonnement aanpassen.</p>}

      {owner && !hasEnv("MOLLIE_API_KEY") && (
        <p className="sn-notice sn-notice--warn" role="status">Betalen staat nog niet aan: de Mollie-sleutel ontbreekt in de instellingen.</p>
      )}

      {owner && paid && status === "active" && current && (
        <section className="sn-bx" aria-labelledby="h-switch">
          <div className="sn-bx__head"><h2 id="h-switch" className="sn-bx__title">Wissel van abonnement</h2></div>
          <div className="sn-inline">
            {PLANS.filter((p) => p.id !== current.id).map((p) => (
              <form key={p.id} action={changePlan}>
                <input type="hidden" name="plan" value={p.id} />
                <button className="sn-pbtn sn-pbtn--line">
                  {p.name}, {euroText(priceFor(p.id, interval).exclCents)} {intervalText(interval)}
                </button>
              </form>
            ))}
          </div>
          <p className="sn-body-s sn-muted">De nieuwe limieten gelden meteen, het nieuwe bedrag vanaf je volgende betaling.</p>
          <form action={cancelPlan}>
            <button className="sn-pbtn sn-pbtn--soft">Zeg mijn abonnement op</button>
          </form>
        </section>
      )}

      {showCheckout && (
        <section aria-label={paid ? "Kies opnieuw een abonnement" : "Kies je abonnement"}>
          <CheckoutForm
            chosen={toOfferedPlanId(a?.plan && a.plan !== "trial" ? a.plan : agency.chosen_plan)}
            billing={{
              name: String(a?.billing_name ?? agency.name), address: String(a?.billing_address ?? ""), postcode: String(a?.billing_postcode ?? ""),
              city: String(a?.billing_city ?? ""), vat: String(a?.billing_vat ?? ""),
            }}
          />
        </section>
      )}

      {owner && (invoices ?? []).length > 0 && (
        <section className="sn-bx" aria-labelledby="h-invoices">
          <div className="sn-bx__head"><h2 id="h-invoices" className="sn-bx__title">Facturen</h2></div>
          <div className="sn-list sn-list--plain">
            {(invoices ?? []).map((inv) => (
              <Link key={inv.id} href={`/app/abonnement/factuur/${inv.id}`} className="sn-row">
                <div className="sn-row__main">
                  <p className="sn-row__title">{inv.invoice_number}</p>
                  <p className="sn-row__sub">{inv.paid_at ? formatDate(inv.paid_at as string) : ""}, {euroText(inv.amount_cents as number)}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </>
  );
}
