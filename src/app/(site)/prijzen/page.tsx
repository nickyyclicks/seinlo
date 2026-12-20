import { Check, Plus } from "lucide-react";
import { Pricing } from "@/components/Pricing";
import { CtaBlock } from "@/components/CtaBlock";
import { VAT_SENTENCE } from "@/lib/company";

export const metadata = {
  title: "Prijzen | Seinlo",
  description: "Freelancer € 29 of Bureau € 79 per maand. 14 dagen gratis, zonder creditcard. Betalen met iDEAL of kaart.",
};

const yes = <Check aria-label="Ja" />;
const ROWS: [string, React.ReactNode, React.ReactNode][] = [
  ["Gebruikers", "1", "5"],
  ["Nieuwe bedrijven per week", "Tot 10", "Tot 15"],
  ["Eerste berichten, klaar om te versturen", "50 per maand", "Zonder limiet (redelijk gebruik)"],
  ["Stappenplannen van eerste contact tot deal", "20 per maand", "Zonder limiet (redelijk gebruik)"],
  ["Audits en voorstellen in je huisstijl", "20 per maand", "Zonder limiet (redelijk gebruik)"],
  ["Regio", "Heel Nederland of je eigen provincies", "Heel Nederland of je eigen provincies"],
  ["Aanbestedingen (TenderNed)", "—", yes],
  ["Planning met agenda en takenlijst", yes, yes],
  ["Wekelijkse zoekronde met controle op website en adres", yes, yes],
  ["Pijplijn en wintracking", yes, yes],
];

const FAQ = [
  ["Moet ik een creditcard invullen voor de proefperiode?", "Nee. Je probeert Seinlo 14 dagen gratis zonder betaalgegevens. Daarna kies je zelf of je doorgaat."],
  ["Hoe betaal ik?", `Met iDEAL of creditcard, via Mollie. Daarna schrijven we elke maand of elk jaar automatisch af.${VAT_SENTENCE ? ` ${VAT_SENTENCE}` : ""} Kies je voor een jaar, dan krijg je 2 maanden cadeau.`],
  ["Kan ik opzeggen?", "Ja, wanneer je wilt, bij Abonnement in Seinlo. Je abonnement loopt door tot het einde van de periode die je al betaalde."],
  ["Wat telt als een nieuwe lead?", "Een bedrijf dat Seinlo voor het eerst op je lijst zet, met een score, een reden en een link naar de bron."],
  ["Stuurt Seinlo berichten namens mij?", "Nee, en dat is met opzet. Seinlo schrijft het bericht, jij keurt het goed en verstuurt het vanaf je eigen adres. Een mail van jou wordt geopend, een mail van een tool niet. Geen massamail en geen LinkedIn-automatisering."],
  ["Waar komen de gegevens vandaan?", "Seinlo zoekt op het web naar bedrijfswebsites en leest daarna de website van het bedrijf zelf: adres, KVK-nummer als dat er staat, diensten en vacatures. Het adres wordt gecontroleerd bij het adressenregister van de overheid (PDOK). Bij elk gegeven staat de bron."],
  ["Wat gebeurt er met mijn gewonnen deals?", "Die gebruikt Seinlo alleen anoniem en gebundeld om de scores te verbeteren. Niemand ziet welk bureau welke klant won."],
  ["Kan ik later overstappen naar een ander abonnement?", "Ja. Van Freelancer naar Bureau, of terug, kan wanneer je wilt. Bureau is voor als je met collega’s werkt, meer bedrijven per week wilt of aanbestedingen wilt zien."],
];

export default function PricingPage() {
  return (
    <>
      <div className="sn-wrap">
        <header className="sn-pagehead">
          <p className="sn-kicker">Prijzen</p>
          <h1 className="sn-display-xl">Eén nieuwe klant betaalt een jaar.</h1>
          <p className="sn-pagehead__lead">14 dagen gratis, zonder creditcard. Jaarabonnementen krijgen 2 maanden cadeau. {VAT_SENTENCE}</p>
        </header>
        <Pricing />
      </div>

      <section className="sn-wrap sn-site-section">
        <h2 className="sn-display-l" style={{ marginBottom: "var(--space-5)" }}>Alles op een rij</h2>
        <div className="sn-table-wrap">
          <table className="sn-table">
            <thead>
              <tr><th scope="col"><span className="sn-muted">Wat je krijgt</span></th><th scope="col">Freelancer</th><th scope="col">Bureau</th></tr>
            </thead>
            <tbody>
              {ROWS.map(([label, f, b]) => (
                <tr key={label}><th scope="row">{label}</th><td>{f}</td><td>{b}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="sn-wrap">
        <div className="sn-split sn-split--top">
          <div className="sn-stack">
            <h2 className="sn-display-l">Vragen</h2>
            <p className="sn-body sn-muted">Staat je vraag er niet bij? Probeer Seinlo gratis en kijk of het bij je past.</p>
          </div>
          <div className="sn-faq">
            {FAQ.map(([q, a]) => (
              <details key={q}>
                <summary>{q}<Plus aria-hidden="true" /></summary>
                <p>{a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <CtaBlock link={{ href: "/hoe-het-werkt", label: "Zo werkt Seinlo" }} />
      <div style={{ height: "var(--space-8)" }} />
    </>
  );
}
