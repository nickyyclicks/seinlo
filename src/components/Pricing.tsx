"use client";

import Link from "next/link";
import { useState } from "react";
import { Check } from "lucide-react";
import { PLANS } from "@/lib/plans";
import { PRICE_NOTE } from "@/lib/company";

const LOOK = ["g-blue", "g-mix", "g-peach"];

export function Pricing() {
  const [yearly, setYearly] = useState(false);
  return (
    <div className="sn-price4">
      <div className="sn-segs" role="group" aria-label="Betaalperiode">
        <button type="button" aria-pressed={!yearly} onClick={() => setYearly(false)}>Per maand</button>
        <button type="button" aria-pressed={yearly} onClick={() => setYearly(true)}>Per jaar <span className="c">2 maanden gratis</span></button>
      </div>
      <div className="sn-price4__grid">
        {PLANS.map((plan, i) => (
          <article key={plan.id} className={`sn-price4__plan${plan.highlight ? " is-top" : ""}`}>
            <div className={`sn-price4__top sn-glow ${LOOK[i % LOOK.length]}`}>
              <div className="sn-hz" style={{ justifyContent: "space-between" }}>
                <h3>{plan.name}</h3>
                {plan.highlight && <span className="sn-st sn-st--ink">Meest gekozen</span>}
              </div>
              <p className="sn-price4__price"><b>€{yearly ? plan.yearly : plan.monthly}</b><span>{yearly ? "per jaar" : "per maand"}{PRICE_NOTE && `, ${PRICE_NOTE}`}</span></p>
            </div>
            <ul>{plan.features.map((f) => <li key={f}><Check aria-hidden="true" />{f}</li>)}</ul>
            <Link href={`/aanmelden?plan=${plan.id}`} className={`sn-pbtn sn-pbtn--lg sn-pbtn--block ${plan.highlight ? "sn-pbtn--ink" : "sn-pbtn--line"}`}>
              Probeer {plan.name}
            </Link>
          </article>
        ))}
      </div>
    </div>
  );
}
