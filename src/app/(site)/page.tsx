import Link from "next/link";
import { Bookmark, Calendar, Check, Copy, FileText, Globe, List, Lock, Mail, Search, Sparkles, Sun, TrendingUp, Users } from "lucide-react";
import { Company, Dots, Shape, SignalPill } from "@/components/Pieces";
import { CtaBlock } from "@/components/CtaBlock";
import { SIGNAL_LABELS, type SignalType } from "@/components/SignalBadge";
import { LOWEST_PRICE } from "@/lib/plans";

// The picture of Seinlo in the hero: the Vandaag screen, built with the app's own pieces.
// Made-up companies and numbers, marked as an example on the page.
const EXAMPLE: { name: string; place: string; type: SignalType; why: string; score: number; saved?: boolean }[] = [
  { name: "Van den Berg Installaties", place: "Zwolle", type: "job", why: "Zoekt twee monteurs, vacaturepagina laadt traag", score: 86, saved: true },
  { name: "Tandartsen Oosterpoort", place: "Groningen", type: "video", why: "Veel foto’s van de praktijk, geen enkele video", score: 78 },
  { name: "Kooistra Accountants", place: "Leeuwarden", type: "grow", why: "Nieuw kantoor in Drachten, site toont er één", score: 71, saved: true },
  { name: "Hotel De Wadden", place: "Harlingen", type: "speed", why: "Boekingspagina laadt in 7 seconden op mobiel", score: 66 },
  { name: "Bouwbedrijf Hoekstra", place: "Assen", type: "seo", why: "Niet te vinden op ‘aannemer Assen’", score: 58 },
];

// Blips on the radar: the same made-up companies as the table below, with real Seinlo signals only.
// top and left are percentages of the radar; the first blip is the one the card next to it is about.
const BLIPS: { type: SignalType; label: string; top: number; left: number }[] = [
  { type: "job", label: "2 vacatures, Zwolle", top: 30, left: 62 },
  { type: "video", label: "Geen video, Groningen", top: 18, left: 22 },
  { type: "grow", label: "Nieuw kantoor, Leeuwarden", top: 50, left: 6 },
  { type: "speed", label: "Trage site, Harlingen", top: 66, left: 66 },
  { type: "seo", label: "Niet te vinden, Assen", top: 76, left: 20 },
];

const NAV: [string, typeof Sun][] = [["Vandaag", Sun], ["Leads", List], ["Planning", Calendar], ["Audits", FileText], ["Resultaten", TrendingUp]];

const SIGNALS: { type: SignalType; text: string }[] = [
  { type: "job", text: "Ze zoeken een marketeer of contentmaker. Het geld is er, de hulp nog niet." },
  { type: "speed", text: "De site is traag, onveilig of werkt slecht op mobiel." },
  { type: "seo", text: "Niet te vinden op de woorden waar hun klanten op zoeken." },
  { type: "grow", text: "Nieuwe vestiging, nieuwe diensten of meer personeel. De site loopt achter." },
  { type: "video", text: "Genoeg te laten zien, maar nergens bewegend beeld op de site." },
  { type: "social", text: "Social media die stilliggen of niet vanaf de site te vinden zijn." },
];

// Doing it yourself on a Friday afternoon, next to what Seinlo hands you.
const VERSUS: [string, string, string][] = [
  ["Bedrijven vinden die nu iets nodig hebben", "Googlen en hopen", "Elke week, met de reden erbij"],
  ["Kijken of hun site traag is", "Elke site zelf testen", "Al gemeten"],
  ["Vacatures en groei bijhouden", "Tien tabbladen", "Op één lijst"],
  ["Het eerste bericht", "Een leeg mailtje", "Al geschreven"],
];

export default function HomePage() {
  return (
    <>
      <section className="sn-wrap sn-h4">
        <p className="sn-h4__news"><span>Nieuw</span>Open in je mail: je eerste bericht in één klik</p>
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
          <div className="sn-bx sn-radarcard" aria-hidden="true">
            <p className="sn-radarcard__kicker">Waarom nu</p>
            <p className="sn-radarcard__why">Twee open monteursvacatures, en hun vacaturepagina laadt traag op mobiel. Precies waar jij mee helpt.</p>
            <div className="sn-hz" style={{ justifyContent: "space-between" }}>
              <Company type="job" name="Van den Berg Installaties" sub="Zwolle" />
              <Dots score={86} />
            </div>
            <span className="sn-hz sn-radarcard__meta"><SignalPill type="job" /><SignalPill type="speed" /></span>
            <span className="sn-pbtn sn-pbtn--ink sn-pbtn--block">Schrijf eerste bericht</span>
            <small className="sn-muted">Voorbeeld met een verzonnen bedrijf</small>
          </div>
        </div>
        <div className="sn-glow g-mix sn-stage">
          <div className="sn-stage__app" aria-hidden="true">
            <div className="sn-stage__bar"><i /><i /><i /><span>app.seinlo.com</span></div>
            <div className="sn-stage__body sn-demo">
              <div className="sn-top sn-demo__top">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/brand/seinlo-lockup.svg" alt="" height={24} className="sn-demo__logo" />
                <nav className="sn-top__nav">
                  {NAV.map(([label, Icon], i) => (
                    <span key={label} className="sn-top__pill" aria-current={i === 0 ? "page" : undefined}><Icon />{label}{i === 0 && <span className="n">5</span>}</span>
                  ))}
                </nav>
              </div>
              <div className="sn-head">
                <div className="sn-head__text">
                  <b className="sn-h1">Goedemorgen, Jan</b>
                  <p className="sn-sub">Maandag. Seinlo vond vannacht 5 nieuwe bedrijven voor je. <span className="sn-demo__tag">Voorbeeld met verzonnen bedrijven</span></p>
                </div>
              </div>
              <div className="sn-kpis sn-demo__kpis">
                <Kpi g="g-blue" Icon={Sparkles} num="5" label="Nieuw uit je laatste zoekronde" />
                <Kpi g="g-peach" Icon={Bookmark} num="2" label="Bewaard om te benaderen" />
                <Kpi g="g-rose" Icon={Users} num="1" label="Lead in gesprek" />
                <Kpi g="g-mint" Icon={Check} num="€ 2.400" label="Gewonnen via Seinlo" />
              </div>
              <div className="sn-bx">
                <div className="sn-bx__head">
                  <b className="sn-bx__title">Nieuwe leads voor jou</b>
                </div>
                <table className="sn-tbl">
                  <thead><tr><th>Bedrijf</th><th className="hide-s">Signaal</th><th className="hide-s hide-m">Waarom</th><th className="hide-s">Match</th><th className="hide-s" /></tr></thead>
                  <tbody>
                    {EXAMPLE.map((r) => (
                      <tr key={r.name}>
                        <td><Company type={r.type} name={r.name} sub={r.place} /></td>
                        <td className="hide-s"><SignalPill type={r.type} /></td>
                        <td className="cut hide-s hide-m">{r.why}</td>
                        <td className="hide-s"><Dots score={r.score} /></td>
                        <td className="act hide-s"><span className="sn-hz"><span className="sn-save" aria-pressed={r.saved ? "true" : undefined}><Bookmark /></span><span className="sn-pbtn sn-pbtn--line hide-s">Bekijk</span></span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
        <ul className="sn-badges">
          <li>Gemaakt in Groningen</li><li>Gehost in de EU</li><li>Alleen openbare bedrijfsgegevens</li><li>Vanaf €{LOWEST_PRICE} per maand</li>
        </ul>
      </section>

      <section className="sn-wrap sn-s4 sn-duo4">
        <div className="sn-col">
          <div className="sn-s4__intro">
            <p className="sn-s4__kicker">Seinlo schrijft. Jij verstuurt.</p>
            <h2 className="sn-s4__title">Wij doen het speurwerk en het schrijfwerk. Jij blijft de afzender.</h2>
            <p className="sn-s4__sub">Elk bericht is al afgestemd op het signaal van dat bedrijf: hun vacature, hun trage site, hun nieuwe vestiging. Jij leest het, past een woord aan als je wilt, en drukt op Open in je mail.</p>
          </div>
          <ul className="sn-why4">
            <li><Mail aria-hidden="true" /><span><b>Het wordt geopend.</b> Een mail van jan@jouwbureau.nl wordt gelezen. Een mail van een tool wordt verwijderd.</span></li>
            <li><Globe aria-hidden="true" /><span><b>Het komt aan.</b> Geen spamklachten en geen gedoe met bezorging, want het is gewoon jouw mail.</span></li>
            <li><Lock aria-hidden="true" /><span><b>Het klopt met de wet.</b> Geen massamail en geen LinkedIn-automatisering. Elk bericht gaat één keer, door jou.</span></li>
          </ul>
        </div>
        <div className="sn-glow g-peach sn-check4" aria-label="Voorbeeld van een eerste bericht in Seinlo, met een verzonnen bedrijf">
          <div className="sn-card sn-stack sn-outreach sn-demo__msg" aria-hidden="true">
            <div className="sn-outreach__head">
              <b className="sn-bx__title">Eerste contact</b>
              <span className="sn-seg"><button type="button" tabIndex={-1} aria-pressed="true">je</button><button type="button" tabIndex={-1} aria-pressed="false">u</button></span>
            </div>
            <div className="sn-outreach__why">
              <span className="sn-outreach__label">Waarom dit bericht</span>
              <p className="sn-body">Twee open monteursvacatures, en de vacaturepagina laadt traag op mobiel. Daar haken sollicitanten af.</p>
              <span className="sn-outreach__tags">
                <SignalPill type="job" label="2 vacatures" />
                <SignalPill type="speed" label="Pagina laadt in 4,1 s" />
                <span className="sn-st sn-st--grey">Aanspreekvorm: je</span>
              </span>
            </div>
            <div className="sn-field">
              <span className="sn-outreach__label">Onderwerp</span>
              <span className="sn-input sn-demo__field">Jullie twee open monteursvacatures</span>
            </div>
            <div className="sn-field">
              <span className="sn-outreach__label">Eerste bericht</span>
              <span className="sn-input sn-input--area sn-demo__field">Hoi Mark, ik zag dat jullie twee monteurs zoeken en dat de vacaturepagina al drie weken online staat. Op mobiel laadt die pagina ruim vier seconden, en juist daar haken sollicitanten af. Ik heb drie snelle verbeteringen op een rij gezet. Zal ik ze sturen?</span>
            </div>
            <div className="sn-outreach__send">
              <span className="sn-btn sn-btn--beacon"><Mail />Open in je mail</span>
              <span className="sn-btn sn-btn--secondary sn-btn--small"><Copy />Kopieer bericht</span>
            </div>
          </div>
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
            <h2 className="sn-s4__title">Zes redenen om nu te bellen</h2>
          </div>
          <Link href="/signalen" className="sn-pbtn sn-pbtn--line sn-pbtn--lg">Meer over signalen</Link>
        </div>
        <ul className="sn-sig5 sn-sig5--six">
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

// A key-number card as on the Vandaag screen (same classes as TodayView).
function Kpi({ g, Icon, num, label }: { g: string; Icon: typeof Check; num: string; label: string }) {
  return (
    <div className={`sn-kpi ${g}`}>
      <div className="sn-kpi__top"><span className="sn-kpi__ico"><Icon size={18} strokeWidth={2} /></span></div>
      <div><p className="sn-kpi__num">{num}</p><p className="sn-kpi__lab">{label}</p></div>
    </div>
  );
}
