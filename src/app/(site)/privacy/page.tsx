import Link from "next/link";
import { CompanyBlock, LegalPage, type LegalSection } from "@/components/LegalPage";

export const metadata = { title: "Privacyverklaring | Seinlo", description: "Welke gegevens Seinlo gebruikt, waarom, hoe lang en met wie." };

const SECTIONS: LegalSection[] = [
  { title: "Wie wij zijn", body: [
    "Seinlo is een online programma voor marketingbureaus en freelancers. Deze verklaring legt uit welke persoonsgegevens we gebruiken als je seinlo.com bezoekt of een account hebt. Wij zijn de verantwoordelijke voor deze gegevens.",
    <CompanyBlock key="c" />,
  ] },
  { title: "Welke gegevens we gebruiken", body: [
    <ul key="l" className="sn-body">
      <li>Je account: je naam, e-mailadres en wachtwoord (dat slaan we alleen versleuteld op).</li>
      <li>Log je in met Google, dan krijgen we van Google alleen je naam en e-mailadres. We krijgen geen wachtwoord en geen toegang tot je mail, agenda of bestanden.</li>
      <li>Je bureau: de naam, het bureauprofiel dat je invult, je schrijfstijl, logo, huisstijlkleur en de contactgegevens die je voor voorstellen opgeeft.</li>
      <li>Je werk in Seinlo: leads, notities, berichten, stappenplannen, taken, audits en de uitkomst van deals.</li>
      <li>Betalen: je factuurgegevens (bedrijfsnaam en adres) en de betaalstatus. Je bank- of kaartgegevens gaan rechtstreeks naar Mollie; die zien wij niet.</li>
      <li>Techniek: inlogmomenten en foutmeldingen, zodat we Seinlo veilig en werkend houden.</li>
    </ul>,
    "Over de bedrijven die Seinlo voor je vindt, gebruiken we alleen openbare bedrijfsgegevens, zoals de eigen website, het KVK-nummer en het adres. Eenmanszaken slaan we over en we maken geen profielen van personen.",
  ] },
  { title: "Waarom we ze gebruiken", body: [
    <ul key="l" className="sn-body">
      <li>Om je account en Seinlo te laten werken (uitvoering van de overeenkomst).</li>
      <li>Om je abonnement te laten betalen en facturen te maken (uitvoering van de overeenkomst en wettelijke plicht).</li>
      <li>Om Seinlo veilig te houden en fouten op te lossen (gerechtvaardigd belang).</li>
      <li>Om anoniem en gebundeld te tellen welke signalen tot gewonnen deals leiden. Dit kun je uitzetten bij Instellingen (gerechtvaardigd belang).</li>
    </ul>,
    "We verkopen je gegevens niet en gebruiken ze niet voor advertenties.",
  ] },
  { title: "Met wie we gegevens delen", body: [
    "We werken met deze diensten. Met elk ervan hebben we afspraken over het beschermen van gegevens.",
    <ul key="l" className="sn-body">
      <li>Supabase: database en inloggen, servers in Ierland (EU).</li>
      <li>Google: alleen als je kiest voor inloggen met Google.</li>
      <li>Hostinger: hosting van de website, servers in de EU.</li>
      <li>Anthropic (Claude): de AI die websites leest, bedrijven zoekt en teksten voorstelt. Anthropic zit in de Verenigde Staten. Daarvoor gelden de standaardcontractbepalingen van de Europese Commissie. Anthropic gebruikt wat Seinlo stuurt niet om zijn AI te trainen.</li>
      <li>Mollie: betalingen, gevestigd in Nederland.</li>
      <li>Resend: het versturen van e-mails van Seinlo zelf, zoals meldingen over je account.</li>
      <li>Google PageSpeed: meet de snelheid van bedrijfswebsites. Daar gaat alleen het adres van een website naartoe.</li>
    </ul>,
  ] },
  { title: "Hoe lang we gegevens bewaren", body: [
    "Zolang je account bestaat. Verwijder je je account, dan wissen we je gegevens meteen. Facturen en betaalgegevens bewaren we 7 jaar, omdat de belastingregels dat vragen.",
  ] },
  { title: "Cookies", body: [
    "Seinlo gebruikt alleen cookies die nodig zijn om je ingelogd te houden. We gebruiken geen cookies om je te volgen en geen advertentiecookies. Daarom vragen we geen toestemming met een cookiemelding.",
    "Op de website tellen we hoe vaak elke pagina bekeken wordt en van welke website bezoekers komen. Dat gebeurt zonder cookie en zonder je IP-adres op te slaan; we weten dus niet wie er keek.",
  ] },
  { title: "Je rechten", body: [
    <p key="r" className="sn-body">
      Je mag je gegevens inzien, laten verbeteren, laten verwijderen of een kopie krijgen, en je mag bezwaar maken. Je account verwijder je zelf bij{" "}
      <Link href="/app/profiel">Instellingen</Link>. Voor de rest mail je ons; we antwoorden binnen een maand. Ben je niet tevreden, dan kun je een klacht indienen bij de Autoriteit Persoonsgegevens.
    </p>,
  ] },
  { title: "Beveiliging", body: [
    "De gegevens van elk bureau zijn alleen zichtbaar voor dat bureau. Dat is in de database zelf afgedwongen. Verbindingen zijn versleuteld en wachtwoorden worden nooit leesbaar opgeslagen.",
  ] },
  { title: "Wijzigingen", body: [
    "Veranderen we deze verklaring, dan zie je dat aan de datum bovenaan. Bij grote wijzigingen laten we het je in Seinlo weten.",
  ] },
];

export default function PrivacyPage() {
  return <LegalPage title="Privacyverklaring" lead="Welke gegevens Seinlo gebruikt, waarom, hoe lang en met wie." updated="13 december 2026" sections={SECTIONS} />;
}
