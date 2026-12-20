import Link from "next/link";
import { Globe, Lock, Mail, Search } from "lucide-react";
import { Shape, SignalPill } from "@/components/Pieces";
import { CtaBlock } from "@/components/CtaBlock";
import { SIGNAL_LABELS, type SignalType } from "@/components/SignalBadge";
import { LOWEST_PRICE } from "@/lib/plans";

// Blips on the radar in the hero. Made-up companies, marked as an example on the page.
// top and left are percentages of the radar; the first blip is the one the draft is about.
const BLIPS: { type: SignalType; label: string; top: number; left: number }[] = [
  { type: "job", label: "2 vacatures, Zwolle", top: 30, left: 62 },
  { type: "speed", label: "Trage site, Deventer", top: 64, left: 70 },
  { type: "tender", label: "Aanbesteding, Assen", top: 22, left: 24 },
  { type: "seo", label: "Niet te vinden, Apeldoorn", top: 72, left: 18 },
  { type: "grow", label: "Nieuwe vestiging, Groningen", top: 48, left: 8 },
];

const SIGNALS: { type: SignalType; text: string }[] = [
  { type: "job", text: "Ze zoeken een marketeer of contentmaker. Het geld is er, de hulp nog niet." },
  { type: "speed", text: "De site is traag, onveilig of werkt slecht op mobiel." },
  { type: "seo", text: "Niet te vinden op de woorden waar hun klanten op zoeken." },
  { type: "grow", text: "Nieuwe vestiging, nieuwe diensten of meer personeel. De site loopt achter." },
  { type: "tender", text: "Een gemeente vraagt via TenderNed om marketing, ontwerp of video." },
];

// Doing it yourself on a Friday afternoon, next to what Seinlo hands you.
const VERSUS: [string, string, string][] = [
  ["Bedrijven vinden die nu iets nodig hebben", "Googlen en hopen", "Elke week, met de reden erbij"],
  ["Kijken of hun site traag is", "Elke site zelf testen", "Al gemeten"],
  ["Vacatures en aanbestedingen bijhouden", "Tien tabbladen", "Op één lijst"],
  ["Het eerste bericht", "Een leeg mailtje", "Al geschreven"],
];

export default function HomePage() {
  return (
    <>
      <section className="sn-wrap sn-h4">
        <p className="sn-h4__news"><span>Nieuw</span>Aanbestedingen uit TenderNed, in Bureau</p>
        <h1 className="sn-h4__title">Je volgende klant gaf vandaag een signaal.</h1>
        <p className="sn-h4__sub">Seinlo vindt elke week de bedrijven in jouw regio die nu marketinghulp nodig hebben, en schrijft het eerste bericht. Jij drukt op versturen.</p>
        <div className="sn-h4__actions">
          <Link href="/aanmelden" className="sn-pbtn sn-pbtn--ink sn-pbtn--lg">Probeer 14 dagen gratis</Link>
          <Link href="/hoe-het-werkt" className="sn-pbtn sn-pbtn--line sn-pbtn--lg">Zo werkt het</Link>
        </div>
        <p className="sn-h4__small">Geen creditcard nodig. Betaal later met iDEAL of kaart.</p>
      </section>

      <section className="sn-wrap" aria-label="Zo ziet Seinlo eruit, met verzonnen bedrijven">
        <div className="sn-glow g-mix sn-radarstage">
          <div className="sn-radar" aria-hidden="true">
            <span className="sn-radar__sweep" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/seinlo-mark.svg" alt="" width={44} height={44} className="sn-radar__core" />
            {BLIPS.map((b, i) => (
              <span key={b.label} className={`sn-radar__blip${i === 0 ? " is-on" : ""}`} style={{ top: `${b.top}%`, left: `${b.left}%` }}>
                <span className={`sn-tile sn-tile--${b.type}`}><Shape type={b.type} /></span>
                <small>{b.label}</small>
              </span>
            ))}
          </div>

          <article className="sn-draft">
            <p className="sn-draft__tag">Voorbeeld met een verzonnen bedrijf</p>
            <dl className="sn-draft__head">
              <div><dt>Aan</dt><dd>Mark, Van den Berg Installaties</dd></div>
              <div><dt>Onderwerp</dt><dd>Jullie twee open monteursvacatures</dd></div>
            </dl>
            <p className="sn-draft__body">
              Hoi Mark, ik zag dat jullie twee monteurs zoeken en dat de vacaturepagina al drie weken online staat. Op mobiel laadt die pagina ruim vier seconden, en juist daar haken sollicitanten af. Ik heb drie snelle verbeteringen op een rij gezet. Zal ik ze sturen?
            </p>
            <div className="sn-draft__why">
              <span className="sn-draft__label">Waarom dit bericht</span>
              <span className="sn-hz sn-draft__chips">
                <SignalPill type="job" label="2 vacatures" />
                <SignalPill type="speed" label="Pagina laadt in 4,1 s" />
                <span className="sn-st sn-st--grey">Toon: direct</span>
              </span>
            </div>
            <div className="sn-draft__actions" aria-hidden="true">
              <span className="sn-pbtn sn-pbtn--peach"><Mail />Open in je mail</span>
              <span className="sn-pbtn sn-pbtn--line">Kopieer</span>
            </div>
          </article>
        </div>
        <ul className="sn-badges">
          <li>Gemaakt in Groningen</li><li>Gehost in de EU</li><li>Alleen openbare bedrijfsgegevens</li><li>Vanaf €{LOWEST_PRICE} per maand</li>
        </ul>
      </section>

      <section className="sn-wrap sn-s4 sn-duo4">
        <div className="sn-s4__intro">
          <p className="sn-s4__kicker">Seinlo schrijft. Jij verstuurt.</p>
          <h2 className="sn-s4__title">Wij doen het speurwerk en het schrijfwerk. Jij blijft de afzender.</h2>
          <p className="sn-s4__sub">Elk bericht is al afgestemd op het signaal van dat bedrijf: hun vacature, hun trage site, hun nieuwe vestiging. Jij leest het, past een woord aan als je wilt, en drukt op Open in je mail.</p>
        </div>
        <div className="sn-bx sn-why4">
          <h3>Waarom jij verstuurt en niet wij</h3>
          <ul>
            <li><Mail aria-hidden="true" /><span><b>Het wordt geopend.</b> Een mail van jan@jouwbureau.nl wordt gelezen. Een mail van een tool wordt verwijderd.</span></li>
            <li><Globe aria-hidden="true" /><span><b>Het komt aan.</b> Geen spamklachten en geen gedoe met bezorging, want het is gewoon jouw mail.</span></li>
            <li><Lock aria-hidden="true" /><span><b>Het klopt met de wet.</b> Geen massamail en geen LinkedIn-automatisering. Elk bericht gaat één keer, door jou.</span></li>
          </ul>
        </div>
      </section>

      <section className="sn-wrap sn-s4 sn-duo4 sn-duo4--flip">
        <div className="sn-glow g-sun sn-check4" aria-label="Zelf zoeken naast Seinlo">
          <div className="sn-check4__card">
            <table className="sn-tbl sn-vs4">
              <thead><tr><th scope="col"><span className="sn-visually-hidden">Wat</span></th><th scope="col">Zelf, op vrijdag</th><th scope="col">Seinlo</th></tr></thead>
              <tbody>
                {VERSUS.map(([what, self, seinlo]) => (
                  <tr key={what}><th scope="row">{what}</th><td className="muted">{self}</td><td><span className="sn-st sn-st--mint">{seinlo}</span></td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <div className="sn-s4__intro">
          <p className="sn-s4__kicker">Het alternatief</p>
          <h2 className="sn-s4__title">Een spreadsheet en een vrije vrijdagmiddag.</h2>
          <p className="sn-s4__sub">Zo zoeken veel bureaus nieuwe klanten. Seinlo doet hetzelfde, maar elke week, voor jouw regio en jouw diensten, en houdt bij wat er verandert.</p>
        </div>
      </section>

      <section className="sn-wrap sn-s4">
        <div className="sn-s4__row">
          <div className="sn-s4__intro">
            <p className="sn-s4__kicker">Signalen</p>
            <h2 className="sn-s4__title">Vijf redenen om nu te bellen</h2>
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

      <section className="sn-wrap sn-s4 sn-duo4">
        <div className="sn-s4__intro">
          <p className="sn-s4__kicker">Websitecheck</p>
          <h2 className="sn-s4__title">Een rapport in jouw huisstijl, in één klik</h2>
          <p className="sn-s4__sub">Stuur een korte check van hun website mee. Je ziet wanneer ze hem openen, dus je weet wanneer je moet bellen.</p>
          <div><Link href="/websitecheck" className="sn-pbtn sn-pbtn--line sn-pbtn--lg"><Search aria-hidden="true" />Zo werkt de websitecheck</Link></div>
        </div>
        <div className="sn-glow g-rose sn-check4" aria-label="Voorbeeld van een websitecheck">
          <div className="sn-check4__card">
            <div className="sn-hz" style={{ justifyContent: "space-between" }}>
              <span className="sn-co"><span className="sn-mono"><span>VB</span></span><span><b>Websitecheck</b><small>Voorbeeld, in jouw huisstijl</small></span></span>
              <span className="sn-st sn-st--blue">Geopend</span>
            </div>
            <dl>
              <div><dt>Laadtijd op mobiel<small>Langzamer dan de meeste sites</small></dt><dd className="sn-st sn-st--sun">Traag</dd></div>
              <div><dt>SEO-titels<small>Pagina’s zonder titel</small></dt><dd className="sn-st sn-st--grey">3 van 9</dd></div>
              <div><dt>Beveiligde verbinding<small>https is actief</small></dt><dd className="sn-st sn-st--mint">In orde</dd></div>
            </dl>
          </div>
        </div>
      </section>

      <CtaBlock />
    </>
  );
}
