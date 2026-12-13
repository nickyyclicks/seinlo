import Link from "next/link";
import { VAT_SENTENCE } from "@/lib/company";
import { CompanyBlock, LegalPage, type LegalSection } from "@/components/LegalPage";

export const metadata = { title: "Algemene voorwaarden | Seinlo", description: "De afspraken als je Seinlo gebruikt." };

const SECTIONS: LegalSection[] = [
  { title: "Over deze voorwaarden", body: [
    "Deze voorwaarden gelden voor elk gebruik van Seinlo en voor elk abonnement. Seinlo is bedoeld voor bedrijven: marketingbureaus en freelancers. Je gebruikt Seinlo voor je werk, niet als consument.",
    <CompanyBlock key="c" />,
  ] },
  { title: "Wat Seinlo doet", body: [
    "Seinlo zoekt bedrijven die mogelijk marketinghulp nodig hebben, legt uit waarom, en stelt berichten, stappenplannen en voorstellen voor. Seinlo verstuurt zelf niets: jij beslist wat je met een voorstel doet en verstuurt het zelf.",
    "Seinlo werkt met openbare bedrijfsgegevens en AI. We doen ons best dat alles klopt, maar we beloven niet dat elk gegeven, elke score of elke tekst juist en volledig is. Controleer een tekst voordat je hem gebruikt.",
  ] },
  { title: "Proefperiode", body: [
    "Je probeert Seinlo 14 dagen gratis, zonder betaalgegevens. Na de proefperiode kies je zelf of je een abonnement neemt. Doe je dat niet, dan stoppen het zoeken en de AI-functies; je gegevens blijven staan tot je je account verwijdert.",
  ] },
  { title: "Abonnement en betalen", body: [
    <p key="p" className="sn-body">
      De prijzen staan op de <Link href="/prijzen">prijzenpagina</Link>.{VAT_SENTENCE && ` ${VAT_SENTENCE}`} Je betaalt vooruit, per maand of per jaar, via Mollie. Daarna schrijven we elke periode automatisch af. Je factuur vind je bij Abonnement in Seinlo.
    </p>,
    "Lukt een betaling niet, dan proberen we het opnieuw en laten we het je weten. Blijft de betaling uit, dan stoppen het zoeken en de AI-functies tot er betaald is.",
    "We mogen de prijzen veranderen. Dat laten we minstens een maand van tevoren weten; de nieuwe prijs geldt vanaf je volgende periode. Ben je het er niet mee eens, dan kun je opzeggen.",
  ] },
  { title: "Opzeggen", body: [
    "Je zegt op wanneer je wilt, bij Abonnement in Seinlo. Je abonnement loopt dan door tot het einde van de periode die je al betaalde, daarna betaal je niets meer. Geld voor een lopende periode krijg je niet terug.",
  ] },
  { title: "Redelijk gebruik", body: [
    "Bij onbeperkte onderdelen geldt redelijk gebruik: zoals een bureau Seinlo normaal voor zijn eigen werk gebruikt. Je gebruikt Seinlo niet voor spam, massamail, het doorverkopen van gegevens, of iets wat in strijd is met de wet. Doe je dat toch, dan mogen we je account stopzetten.",
  ] },
  { title: "Jouw gegevens", body: [
    <p key="p" className="sn-body">
      De gegevens die je in Seinlo zet, blijven van jou. Hoe we met persoonsgegevens omgaan staat in de <Link href="/privacy">privacyverklaring</Link> en de <Link href="/verwerkersovereenkomst">verwerkersovereenkomst</Link>.
    </p>,
    "Jij bent verantwoordelijk voor de berichten die je verstuurt en voor het naleven van de regels over zakelijke e-mail en telemarketing.",
  ] },
  { title: "Beschikbaarheid", body: [
    "We willen dat Seinlo altijd werkt, maar onderhoud en storingen kunnen voorkomen. Groot onderhoud laten we zo mogelijk vooraf weten.",
  ] },
  { title: "Aansprakelijkheid", body: [
    "Onze aansprakelijkheid is beperkt tot het bedrag dat je in de 12 maanden voor de schade aan Seinlo betaalde. We zijn niet aansprakelijk voor gevolgschade, zoals gemiste opdrachten of winst. Dit geldt niet bij opzet of grove nalatigheid.",
  ] },
  { title: "Wijzigingen en recht", body: [
    "We mogen deze voorwaarden aanpassen. Grote wijzigingen laten we minstens een maand van tevoren weten. Op deze voorwaarden is Nederlands recht van toepassing. Een geschil leggen we voor aan de bevoegde rechter in het arrondissement waar Seinlo gevestigd is.",
  ] },
];

export default function TermsPage() {
  return <LegalPage title="Algemene voorwaarden" lead="De afspraken als je Seinlo gebruikt." updated="13 december 2026" sections={SECTIONS} />;
}
