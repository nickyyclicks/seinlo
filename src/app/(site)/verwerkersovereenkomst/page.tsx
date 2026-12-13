import { CompanyBlock, LegalPage, type LegalSection } from "@/components/LegalPage";

export const metadata = { title: "Verwerkersovereenkomst | Seinlo", description: "De afspraken over persoonsgegevens die je bureau in Seinlo zet." };

const SECTIONS: LegalSection[] = [
  { title: "Wanneer deze overeenkomst geldt", body: [
    "Zet je bureau persoonsgegevens in Seinlo, zoals de naam van een contactpersoon in een notitie of de gegevens van je collega’s, dan verwerkt Seinlo die voor jou. Jij bent dan de verwerkingsverantwoordelijke en Seinlo de verwerker. Deze overeenkomst hoort bij de algemene voorwaarden en geldt zolang je Seinlo gebruikt.",
    <CompanyBlock key="c" />,
  ] },
  { title: "Wat Seinlo met de gegevens doet", body: [
    "Seinlo verwerkt de gegevens alleen om Seinlo voor je bureau te laten werken, en alleen zoals jij dat met Seinlo instelt. We gebruiken ze niet voor iets anders en verkopen ze niet.",
  ] },
  { title: "Geheimhouding en beveiliging", body: [
    "Iedereen die voor Seinlo werkt en bij de gegevens kan, moet ze geheimhouden. De gegevens van je bureau zijn in de database afgeschermd van andere bureaus, verbindingen zijn versleuteld en de servers staan in de EU.",
  ] },
  { title: "Subverwerkers", body: [
    "Seinlo gebruikt Supabase (database, Ierland), Hostinger (hosting, EU), Anthropic (AI, Verenigde Staten, met de standaardcontractbepalingen van de Europese Commissie) en Mollie (betalingen, Nederland). Voegen we een nieuwe subverwerker toe, dan laten we dat vooraf weten. Je kunt daar bezwaar tegen maken en dan je abonnement opzeggen.",
  ] },
  { title: "Datalekken", body: [
    "Ontdekken we een datalek dat de gegevens van je bureau raakt, dan laten we het je binnen 48 uur weten, met wat er gebeurd is en wat we eraan doen. Zo kun jij zo nodig zelf de Autoriteit Persoonsgegevens en de betrokkenen inlichten.",
  ] },
  { title: "Hulp bij rechten van betrokkenen", body: [
    "Vraagt iemand jou om zijn gegevens in te zien of te laten verwijderen, dan helpen we je daarbij. Veel kun je zelf in Seinlo aanpassen of verwijderen.",
  ] },
  { title: "Einde", body: [
    "Verwijder je je account, dan wissen we de gegevens van je bureau meteen. Alleen facturen bewaren we 7 jaar, omdat de belastingregels dat vragen.",
  ] },
  { title: "Controle", body: [
    "Je mag ons vragen hoe we aan deze afspraken voldoen. We geven je dan de informatie die je redelijkerwijs nodig hebt.",
  ] },
];

export default function DpaPage() {
  return <LegalPage title="Verwerkersovereenkomst" lead="De afspraken over persoonsgegevens die je bureau in Seinlo zet." updated="13 december 2026" sections={SECTIONS} />;
}
