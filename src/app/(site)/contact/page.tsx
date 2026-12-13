import Link from "next/link";
import { COMPANY } from "@/lib/company";

export const metadata = {
  title: "Contact | Seinlo",
  description: "Contact met Seinlo: e-mail, adres en bedrijfsgegevens.",
};

// Contact details and the company behind Seinlo (test report 13 December 2026: /contact gave a 404).
export default function ContactPage() {
  return (
    <div className="sn-wrap">
      <header className="sn-pagehead">
        <p className="sn-kicker">Contact</p>
        <h1 className="sn-display-xl">Een vraag over Seinlo?</h1>
        <p className="sn-pagehead__lead">
          Mail naar <a className="sn-link" href={`mailto:${COMPANY.email}`}>{COMPANY.email}</a>. Je krijgt op werkdagen binnen een dag antwoord.
          Veel antwoorden staan ook op de <Link className="sn-link" href="/help">helppagina</Link>.
        </p>
      </header>
      <section className="sn-bx sn-stack sn-stack--s" aria-labelledby="h-company">
        <h2 id="h-company" className="sn-bx__title">Bedrijfsgegevens</h2>
        <p className="sn-body">
          {COMPANY.brand} is een handelsnaam van {COMPANY.legalName}.<br />
          {COMPANY.address}, {COMPANY.postcode} {COMPANY.city}<br />
          KVK {COMPANY.kvk}
        </p>
        <p className="sn-body-s sn-muted">Bij betalingen via Mollie zie je daarom de naam {COMPANY.legalName}.</p>
      </section>
    </div>
  );
}
