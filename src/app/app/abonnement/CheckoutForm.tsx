"use client";

import { VAT_SENTENCE } from "@/lib/company";
import { useActionState, useState } from "react";
import { Check } from "lucide-react";
import { PLANS, type PlanId } from "@/lib/plans";
import { euroText, priceFor, type BillingDetails, type Interval } from "@/lib/billing";
import { KOR, PRICE_NOTE, VAT_RATE } from "@/lib/company";
import { startCheckout, type CheckoutState } from "./actions";

function Field(props: { label: string; name: keyof BillingDetails; value: string; hint?: string; required?: boolean; autoComplete?: string }) {
  const id = `b-${props.name}`;
  return (
    <div className="sn-field">
      <label className="sn-field__label" htmlFor={id}>{props.label}</label>
      <input className="sn-input" id={id} name={props.name} defaultValue={props.value} required={props.required ?? true} autoComplete={props.autoComplete} />
      {props.hint && <span className="sn-field__hint">{props.hint}</span>}
    </div>
  );
}

export function CheckoutForm({ chosen, billing }: { chosen: PlanId; billing: BillingDetails }) {
  const [plan, setPlan] = useState<PlanId>(chosen);
  const [interval, setInterval] = useState<Interval>("month");
  const [state, action, pending] = useActionState<CheckoutState, FormData>(startCheckout, {});
  const price = priceFor(plan, interval);
  const picked = PLANS.find((p) => p.id === plan)!;
  return (
    <form action={action} className="sn-duo sn-checkout">
      <input type="hidden" name="plan" value={plan} />
      <input type="hidden" name="interval" value={interval} />
      <div className="sn-col">
        <section className="sn-bx" aria-labelledby="h-pick">
          <div className="sn-bx__head">
            <h2 id="h-pick" className="sn-bx__title">Kies je abonnement</h2>
            <div className="sn-segs" role="group" aria-label="Betaalperiode">
              <button type="button" aria-pressed={interval === "month"} onClick={() => setInterval("month")}>Per maand</button>
              <button type="button" aria-pressed={interval === "year"} onClick={() => setInterval("year")}>Per jaar <span className="c">2 maanden gratis</span></button>
            </div>
          </div>
          <div className="sn-pick" role="radiogroup" aria-label="Abonnement">
            {PLANS.map((p) => (
              <button key={p.id} type="button" role="radio" aria-checked={plan === p.id} onClick={() => setPlan(p.id)} className="sn-pick__opt">
                <span className="sn-pick__radio" aria-hidden="true" />
                <span className="sn-pick__main">
                  <b>{p.name}</b>
                  <small>{p.features.slice(0, 2).join(", ")}</small>
                </span>
                <span className="sn-pick__price"><b>€{interval === "year" ? p.yearly : p.monthly}</b><small>{interval === "year" ? "per jaar" : "per maand"}</small></span>
              </button>
            ))}
          </div>
        </section>

        <section className="sn-bx" aria-labelledby="h-billing">
          <div className="sn-bx__head"><h2 id="h-billing" className="sn-bx__title">Gegevens voor je factuur</h2></div>
          <Field label="Bedrijfsnaam" name="name" value={billing.name} autoComplete="organization" />
          <Field label="Adres" name="address" value={billing.address} autoComplete="street-address" />
          <div className="sn-inline sn-inline--fields">
            <Field label="Postcode" name="postcode" value={billing.postcode} autoComplete="postal-code" />
            <Field label="Plaats" name="city" value={billing.city} autoComplete="address-level2" />
          </div>
          {!KOR && <Field label="Btw-nummer" name="vat" value={billing.vat} required={false} hint="Niet verplicht. Zoals NL123456789B01." />}
        </section>
      </div>

      <aside className="sn-col">
        <section className="sn-bx sn-glow g-mix sn-sum" aria-labelledby="h-sum">
          <h2 id="h-sum" className="sn-bx__title">Overzicht</h2>
          <dl className="sn-sum__rows">
            <div><dt>{picked.name}, {interval === "year" ? "per jaar" : "per maand"}</dt><dd>{euroText(price.exclCents)}</dd></div>
            {VAT_RATE > 0 && <div><dt>Btw</dt><dd>{euroText(price.vatCents)}</dd></div>}
          </dl>
          <div className="sn-sum__total"><span>Vandaag</span><b>{euroText(price.totalCents)}</b></div>
          <ul className="sn-sum__list">{picked.features.map((x) => <li key={x}><Check aria-hidden="true" />{x}</li>)}</ul>
          {VAT_SENTENCE && <p className="sn-body-s sn-muted">{VAT_SENTENCE}</p>}
          {state.error && <p className="sn-notice sn-notice--error" role="alert">{state.error}</p>}
          <button className="sn-pbtn sn-pbtn--ink sn-pbtn--lg sn-pbtn--block" disabled={pending}>{pending ? "Betaling klaarzetten…" : "Ga naar betalen"}</button>
          <p className="sn-body-s sn-muted">Daarna {interval === "year" ? "elk jaar" : "elke maand"} automatisch hetzelfde bedrag{PRICE_NOTE && `, ${PRICE_NOTE}`}. Opzeggen kan altijd. Je betaalt veilig via Mollie, met iDEAL, creditcard of een andere methode.</p>
        </section>
      </aside>
    </form>
  );
}
