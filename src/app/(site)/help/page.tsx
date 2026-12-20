import Link from "next/link";
import { Plus } from "lucide-react";
import { CtaBlock } from "@/components/CtaBlock";
import { COMPANY } from "@/lib/company";

export const metadata = {
  title: "Help | Seinlo",
  description: "Antwoorden op veelgestelde vragen over Seinlo: de zoekronde, leads, audits, stappenplannen, je abonnement en je gegevens.",
};

const GROUPS: { title: string; items: [string, string][] }[] = [
  {
    title: "Beginnen",
    items: [
      ["Hoe begin ik?", "Maak een account en vul je bureauprofiel in: je diensten, voor wie je werkt en in welke regio. Seinlo kan je website lezen om dit voor je in te vullen. Daarna druk je op Vandaag op de zoekknop."],
      ["Hoe lang duurt de proefperiode?", "14 dagen, zonder betaalgegevens. Daarna kies je bij Abonnement of je doorgaat."],
      ["Kan ik met collega's werken?", "Ja. Bij Instellingen, onder Team, maak je een uitnodigingslink. Hoeveel mensen er mee kunnen, hangt af van je abonnement."],
    ],
  },
  {
    title: "Leads en de zoekronde",
    items: [
      ["Hoe vindt Seinlo bedrijven?", "Eén keer per week, met één klik. Seinlo zoekt op het web naar bedrijven in jouw regio en controleert elk bedrijf op zijn eigen website. Het kijkt naar signalen zoals marketingvacatures, een trage website, groei en aanbestedingen, en houdt alleen bedrijven over die passen bij jouw diensten."],
      ["Waarom zie ik een bepaald bedrijf?", "Op de pagina van elke lead staat bij Signalen wat Seinlo zag, met de bron erbij. Klopt iets niet, geef dan een duim omlaag: Seinlo leert daarvan."],
      ["De zoekronde vond niets. Telt die mee?", "Nee. Een zoekronde zonder bruikbare bedrijven telt niet als je zoekronde van die week. Kijk wel even of je profiel klopt: een te smalle regio of sector geeft minder resultaten."],
    ],
  },
  {
    title: "Berichten, audits en stappenplannen",
    items: [
      ["Verstuurt Seinlo berichten voor mij?", "Nee, nooit. Seinlo schrijft je eerste bericht; jij keurt het goed en verstuurt het vanaf je eigen adres, met de knop Open in je mail. Seinlo stuurt ook niets via LinkedIn."],
      ["Wat is een audit?", "Een korte pagina voor een bedrijf: wat je op hun website zag, wat dat kan betekenen en wat jij kunt doen. In je eigen logo en kleuren. Je kunt alle tekst en de afbeeldingen aanpassen en ziet of de link geopend is."],
      ["Wat is een stappenplan?", "Een voorstel van eerste contact tot opdracht: wanneer je mailt, belt of langsgaat, met uitgeschreven e-mails en een belscript. Met Zet in je planning komen de stappen in je Planning."],
    ],
  },
  {
    title: "Abonnement en gegevens",
    items: [
      ["Hoe zeg ik op?", "Bij Abonnement in Seinlo, wanneer je wilt. Je kunt Seinlo gebruiken tot het einde van de periode die je al betaalde."],
      ["Waar staan mijn gegevens?", "Op servers in de Europese Unie. Seinlo gebruikt alleen openbare bedrijfsgegevens en geen gegevens van contactpersonen. Lees meer in de privacyverklaring."],
      ["Kan ik mijn account verwijderen?", "Ja, bij Instellingen, onder Account. Je gegevens worden dan verwijderd."],
    ],
  },
];

export default function HelpPage() {
  return (
    <>
      <div className="sn-wrap">
        <header className="sn-pagehead">
          <p className="sn-kicker">Help</p>
          <h1 className="sn-display-xl">Waar kunnen we mee helpen?</h1>
          <p className="sn-pagehead__lead">De meestgestelde vragen over Seinlo. Staat je vraag er niet bij, mail dan naar <a className="sn-link" href={`mailto:${COMPANY.email}`}>{COMPANY.email}</a>.</p>
        </header>
      </div>
      {GROUPS.map((g) => (
        <section key={g.title} className="sn-wrap sn-helpgroup">
          <div className="sn-split sn-split--top">
            <div className="sn-stack"><h2 className="sn-display-l">{g.title}</h2></div>
            <div className="sn-faq">
              {g.items.map(([q, a]) => (
                <details key={q}>
                  <summary>{q}<Plus aria-hidden="true" /></summary>
                  <p>{a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
      ))}
      <section className="sn-wrap"><p className="sn-body sn-muted">Meer over hoe Seinlo met gegevens omgaat lees je bij <Link className="sn-link" href="/verantwoord">Verantwoord</Link> en in de <Link className="sn-link" href="/privacy">privacyverklaring</Link>.</p></section>
      <CtaBlock link={{ href: "/hoe-het-werkt", label: "Zo werkt Seinlo" }} />
      <div style={{ height: "var(--space-8)" }} />
    </>
  );
}
