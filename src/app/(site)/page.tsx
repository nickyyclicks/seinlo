import Link from "next/link";
import { Bookmark, Globe, Lock, Mail, Search } from "lucide-react";
import { Dots, Shape, SignalPill } from "@/components/Pieces";
import { CtaBlock } from "@/components/CtaBlock";
import { SIGNAL_LABELS, type SignalType } from "@/components/SignalBadge";
import { LOWEST_PRICE } from "@/lib/plans";

// Example rows for the picture of the app in the hero. Marked as an example on the page.
const EXAMPLE: { name: string; place: string; type: SignalType; why: string; score: number; saved?: boolean }[] = [
  { name: "Fysio Noorderplantsoen", place: "Groningen", type: "grow", why: "Tweede praktijk in Helpman, website toont er één", score: 87, saved: true },
  { name: "Bakkerij Korenschoof", place: "Haren", type: "speed", why: "Site laadt traag op mobiel", score: 82, saved: true },
  { name: "Studio Vos Interieur", place: "Assen", type: "job", why: "Zoekt een social media marketeer", score: 74 },
  { name: "Gemeente Westerkwartier", place: "Zuidhorn", type: "tender", why: "Aanbesteding: video voor werving", score: 68 },
  { name: "Kapsalon Lijn 4", place: "Groningen", type: "seo", why: "Niet te vinden op ‘kapper Groningen’", score: 61 },
];

const SIGNALS: { type: SignalType; text: string }[] = [
  { type: "job", text: "Een bedrijf zoekt een marketeer of contentmaker. Ze willen groeien, maar hebben de hulp nog niet." },
  { type: "speed", text: "De site laadt traag, mist een beveiligde verbinding of werkt slecht op mobiel." },
  { type: "seo", text: "Geen titels, geen omschrijving, niet te vinden op de woorden waar klanten op zoeken." },
  { type: "grow", text: "Een nieuwe vestiging, nieuwe diensten of meer personeel, terwijl de website achterloopt." },
  { type: "tender", text: "Een gemeente of organisatie vraagt via TenderNed om marketing, ontwerp of video." },
];

export default function HomePage() {
  return (
    <>
      <section className="sn-wrap sn-h4">
        <p className="sn-h4__news"><span>Nieuw</span>Aanbestedingen uit TenderNed, in Bureau</p>
        <h1 className="sn-h4__title">Je volgende klant gaf vandaag een signaal.</h1>
        <p className="sn-h4__sub">Eén klik per week: Seinlo zoekt Nederlandse bedrijven die bij je passen en laat zien wie nu marketinghulp nodig heeft, en waarom.</p>
        <div className="sn-h4__actions">
          <Link href="/aanmelden" className="sn-pbtn sn-pbtn--ink sn-pbtn--lg">Probeer 14 dagen gratis</Link>
          <Link href="/websitecheck" className="sn-pbtn sn-pbtn--line sn-pbtn--lg"><Search aria-hidden="true" />Zo werkt de websitecheck</Link>
        </div>
        <p className="sn-h4__small">Geen creditcard nodig. Betaal later met iDEAL of kaart.</p>
      </section>

      <section className="sn-wrap" aria-label="Zo ziet Seinlo eruit">
        <div className="sn-glow g-mix sn-stage">
          <div className="sn-stage__app" aria-hidden="true">
            <div className="sn-stage__bar"><i /><i /><i /><span>app.seinlo.com</span></div>
            <div className="sn-stage__body">
              <div className="sn-stage__head">
                <div><b>Leads van deze week</b><small>Voorbeeld met verzonnen bedrijven</small></div>
                <span className="sn-segs sn-segs--fake"><span data-on="">Beste match</span><span>Nieuwste</span></span>
              </div>
              <table className="sn-tbl">
                <thead><tr><th>Bedrijf</th><th className="hide-s">Signaal</th><th>Match</th><th /></tr></thead>
                <tbody>
                  {EXAMPLE.map((r, i) => (
                    <tr key={r.name} className={i === 0 ? "sn-stage__hot" : undefined}>
                      <td><span className="sn-co"><span className={`sn-tile sn-tile--${r.type}`}><Shape type={r.type} /></span><span><b>{r.name}</b><small>{r.place}</small></span></span></td>
                      <td className="hide-s muted">{r.why}</td>
                      <td><Dots score={r.score} /></td>
                      <td className="act"><span className="sn-save" aria-pressed={r.saved ? "true" : undefined}><Bookmark /></span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <div className="sn-stage__card" aria-hidden="true">
            <div className="sn-hz" style={{ justifyContent: "space-between" }}><SignalPill type="grow" /><Dots score={87} /></div>
            <b className="sn-stage__name">Fysio Noorderplantsoen</b>
            <small>Fysiotherapie, Groningen</small>
            <p>Opent een tweede praktijk in Helpman. De website toont nog maar één locatie.</p>
            <span className="sn-pbtn sn-pbtn--ink sn-pbtn--block">Schrijf eerste bericht</span>
          </div>
        </div>
        <ul className="sn-badges">
          <li>Gemaakt in Groningen</li><li>Gehost in de EU</li><li>Alleen openbare bedrijfsgegevens</li><li>Vanaf €{LOWEST_PRICE} per maand</li>
        </ul>
      </section>

      <section className="sn-wrap sn-s4">
        <div className="sn-s4__intro">
          <p className="sn-s4__kicker">Hoe het werkt</p>
          <h2 className="sn-s4__title">Van signaal naar gesprek in drie stappen</h2>
        </div>
        <ol className="sn-steps4">
          <li className="sn-bx">
            <span className="sn-steps4__nr">1</span>
            <h3>Seinlo ziet het signaal</h3>
            <p>Elke week leest Seinlo websites, vacatures en TenderNed, in jouw regio en voor jouw diensten.</p>
            <div className="sn-steps4__mock" aria-hidden="true">
              <span className="sn-co"><span className="sn-tile sn-tile--speed"><Shape type="speed" /></span><span><b>Bakkerij Korenschoof</b><small>Trage website op mobiel</small></span></span>
              <span className="sn-co"><span className="sn-tile sn-tile--job"><Shape type="job" /></span><span><b>Studio Vos</b><small>Zoekt een marketeer</small></span></span>
            </div>
          </li>
          <li className="sn-bx">
            <span className="sn-steps4__nr">2</span>
            <h3>Je ziet waarom</h3>
            <p>Elke lead krijgt een score van 0 tot 100, met de redenen erbij en een link naar de bron.</p>
            <div className="sn-steps4__mock" aria-hidden="true">
              <div className="sn-hz" style={{ justifyContent: "space-between" }}><b>Bakkerij Korenschoof</b><span className="sn-steps4__score">82</span></div>
              <span className="sn-steps4__bar"><i style={{ width: "82%" }} /></span>
              <small>Trage site, geen titels, nieuwe winkel in Haren</small>
            </div>
          </li>
          <li className="sn-bx">
            <span className="sn-steps4__nr">3</span>
            <h3>Je begint het gesprek</h3>
            <p>Een persoonlijk eerste bericht in je eigen stijl. Jij past het aan en verstuurt het zelf.</p>
            <div className="sn-steps4__mock" aria-hidden="true">
              <small>Concept, in jouw stijl</small>
              <p>Hoi, gefeliciteerd met de nieuwe winkel in Haren. Ik zag dat de site op mobiel wat traag laadt…</p>
            </div>
          </li>
        </ol>
      </section>

      <section className="sn-wrap sn-s4 sn-duo4">
        <div className="sn-s4__intro">
          <p className="sn-s4__kicker">Het verschil met een chatbot</p>
          <h2 className="sn-s4__title">Een chatbot weet wat er is. Seinlo weet wat er verandert.</h2>
          <p className="sn-s4__sub">Seinlo bewaart elke week wat het op websites ziet. Zo valt op wanneer signalen samen een moment vormen.</p>
          <div><Link href="/signalen" className="sn-pbtn sn-pbtn--line sn-pbtn--lg">Bekijk alle signalen</Link></div>
        </div>
        <div className="sn-glow g-rose sn-tl4" aria-label="Voorbeeld van een tijdlijn">
          <p className="sn-tl4__name">Voorbeeld: Bakkerij Korenschoof, Haren</p>
          <ol>
            <li><span>Maart</span><Shape type="job" /><p>Vacature voor een marketingmedewerker</p></li>
            <li><span>September</span><Shape type="speed" /><p>Website wordt trager, nieuwe pagina’s zonder titels</p></li>
            <li className="now"><span>Vandaag</span><Shape type="grow" /><p>Tweede vestiging geopend<small>Seinlo koppelt de signalen: dit is het moment.</small></p></li>
          </ol>
        </div>
      </section>

      <section className="sn-wrap sn-s4">
        <div className="sn-s4__row">
          <div className="sn-s4__intro">
            <p className="sn-s4__kicker">Signalen</p>
            <h2 className="sn-s4__title">Vijf signalen die laten zien dat een bedrijf je nu nodig heeft</h2>
          </div>
          <Link href="/signalen" className="sn-pbtn sn-pbtn--line sn-pbtn--lg">Meer over signalen</Link>
        </div>
        <ul className="sn-sig5">
          {SIGNALS.map((s) => (
            <li key={s.type} className="sn-bx">
              <span className={`sn-tile sn-tile--l sn-tile--${s.type}`} aria-hidden="true"><Shape type={s.type} /></span>
              <h3>{SIGNAL_LABELS[s.type]}</h3>
              <p>{s.text}</p>
            </li>
          ))}
        </ul>
        <p className="sn-s4__note">Elk signaal heeft een bron. Je ziet altijd waar Seinlo het vond.</p>
      </section>

      <section className="sn-wrap sn-s4 sn-duo4 sn-duo4--flip">
        <div className="sn-glow g-sun sn-check4" aria-label="Voorbeeld van een websitecheck">
          <div className="sn-check4__card">
            <div className="sn-hz" style={{ justifyContent: "space-between" }}>
              <span className="sn-co"><span className="sn-mono"><span>KO</span></span><span><b>Websitecheck</b><small>Voorbeeld, in jouw huisstijl</small></span></span>
              <span className="sn-st sn-st--blue">Geopend</span>
            </div>
            <dl>
              <div><dt>Laadtijd op mobiel<small>Langzamer dan de meeste sites</small></dt><dd className="sn-st sn-st--sun">Traag</dd></div>
              <div><dt>SEO-titels<small>Pagina’s zonder titel</small></dt><dd className="sn-st sn-st--grey">3 van 9</dd></div>
              <div><dt>Beveiligde verbinding<small>https is actief</small></dt><dd className="sn-st sn-st--mint">In orde</dd></div>
            </dl>
          </div>
        </div>
        <div className="sn-s4__intro">
          <p className="sn-s4__kicker">Websitecheck</p>
          <h2 className="sn-s4__title">Een rapport in jouw huisstijl, in één klik</h2>
          <p className="sn-s4__sub">Stuur een prospect een korte check van hun website. Je ziet wanneer ze hem openen, zodat je weet wanneer je moet bellen.</p>
          <div><Link href="/websitecheck" className="sn-pbtn sn-pbtn--line sn-pbtn--lg">Zo werkt de websitecheck</Link></div>
        </div>
      </section>

      <section className="sn-wrap sn-s4">
        <div className="sn-s4__intro" style={{ maxWidth: 640 }}>
          <p className="sn-s4__kicker">Win-inzichten</p>
          <h2 className="sn-s4__title">Seinlo leert welke signalen klanten opleveren</h2>
          <p className="sn-s4__sub">Markeer een lead als gewonnen of verloren. Je ziet welke signalen jou het vaakst opdrachten opleveren, en anoniem en gebundeld wat werkt bij alle bureaus, zodra daar genoeg gegevens voor zijn.</p>
        </div>
      </section>

      <section className="sn-wrap sn-s4">
        <div className="sn-bx sn-safe4">
          <div className="sn-s4__row">
            <h2 className="sn-s4__title">Verantwoord zoeken, zonder spam</h2>
            <Link href="/verantwoord" className="sn-pbtn sn-pbtn--line sn-pbtn--lg">Hoe we met data omgaan</Link>
          </div>
          <ul>
            <li><Globe aria-hidden="true" /><b>Alleen openbare bedrijfsgegevens</b><span>Websites, vacatures en TenderNed. Geen privégegevens.</span></li>
            <li><Mail aria-hidden="true" /><b>Geen massamail</b><span>Jij schrijft en verstuurt elk bericht zelf. Geen LinkedIn-automatisering.</span></li>
            <li><Lock aria-hidden="true" /><b>Gehost in de EU</b><span>Je gegevens blijven in Europa en worden niet doorverkocht.</span></li>
          </ul>
        </div>
      </section>

      <CtaBlock />
    </>
  );
}
