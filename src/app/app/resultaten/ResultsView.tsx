import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { PERIOD_LABELS, type Activity, type Period } from "@/lib/activity";
import { ActivityChart } from "./ActivityChart";
import { FEEDBACK_REASONS, LOST_REASONS, euroText } from "@/lib/leads-shared";
import { DIMENSION_LABELS, MIN_OWN, pct, type Dimension, type GroupRow, type MarketResults, type OwnResults } from "@/lib/insights/stats";

type Props = {
  own: OwnResults;
  market: MarketResults;
  feedback: { up: number; down: number; reasons: [string, number][] };
  sharing: boolean;
  won: { id: string; name: string; place: string; cents: number | null }[];
  period: Period;
  activity: Activity;
};

const DIMS = Object.keys(DIMENSION_LABELS) as Dimension[];

function GroupTable({ rows, caption, unit }: { rows: GroupRow[]; caption: string; unit: "won" | "good" }) {
  return (
    <table className="sn-tbl sn-results-table">
      <caption className="sn-visually-hidden">{caption}</caption>
      <thead>
        <tr><th scope="col"><span className="sn-visually-hidden">{caption}</span></th><th scope="col">{unit === "won" ? "Gewonnen" : "Goede lead"}</th><th scope="col">Percentage</th></tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.value}>
            <th scope="row">{r.label}</th>
            <td>{r.positive} van {r.total}</td>
            <td>
              {r.rate == null ? <span className="sn-muted">Te weinig leads</span> : (
                <>
                  <span className="sn-results-table__rate">{pct(r.rate)}</span>
                  {r.compare && <span className={`sn-results-flag sn-results-flag--${r.compare}`}>{r.compare === "higher" ? "Duidelijk vaker" : "Duidelijk minder vaak"}</span>}
                </>
              )}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function ResultsView({ own, market, feedback, sharing, won, period, activity }: Props) {
  const span = period === "maand" ? "de afgelopen maand" : period === "jaar" ? "het afgelopen jaar" : "de afgelopen drie maanden";
  const any = activity.weeks.some((w) => w.contacted || w.meeting);
  const decided = own.won + own.lost;
  const noValue = own.won - own.wonWithValue;
  const ownDims = DIMS.filter((d) => d !== "signal" && own.groups[d].length);
  const marketDims = DIMS.filter((d) => market.groups[d]?.length);

  return (
    <>
      <div className="sn-head">
        <div className="sn-head__text">
          <h1 className="sn-h1">Resultaten</h1>
          <p className="sn-sub">Wat je met Seinlo-leads hebt gewonnen, en welke leads het vaakst iets opleveren.</p>
        </div>
        <nav className="sn-seg" aria-label="Periode">
          {(Object.keys(PERIOD_LABELS) as Period[]).map((p) => (
            <Link key={p} href={p === "kwartaal" ? "/app/resultaten" : `/app/resultaten?periode=${p}`} aria-current={p === period ? "page" : undefined} scroll={false}>{PERIOD_LABELS[p]}</Link>
          ))}
        </nav>
      </div>

      <section className="sn-actstats" aria-label={`Activiteit ${span}`}>
        <Act num={activity.now.contacted} before={activity.before.contacted} label="Bedrijven benaderd" />
        <Act num={activity.now.meeting} before={activity.before.meeting} label="Gesprekken" />
        <Act num={activity.now.won} before={activity.before.won} label="Opdrachten gewonnen" />
      </section>

      <section className="sn-bx" aria-labelledby="h-week">
        <div className="sn-bx__head">
          <h2 id="h-week" className="sn-bx__title">Benaderd en gesprekken per week</h2>
          <div className="sn-chart__legend" aria-hidden="true">
            <span><i className="sn-chart__key sn-chart__key--a" />Benaderd</span>
            <span><i className="sn-chart__key sn-chart__key--b" />Gesprekken</span>
          </div>
        </div>
        {any ? <ActivityChart weeks={activity.weeks} /> : (
          <p className="sn-body-s sn-muted">Nog niets benaderd in {span}. Zet een lead op Benaderd of Gesprek, dan zie je hier per week hoe het gaat.</p>
        )}
      </section>

      <h2 className="sn-results-h3">Sinds je begon</h2>

      <section className="sn-bigstats" aria-label="Opbrengst">
        <Big num={euroText(own.revenueCents)} label="Omzet via Seinlo" note={own.revenueThisYearCents ? `${euroText(own.revenueThisYearCents)} dit jaar` : undefined} />
        <Big num={String(own.won)} label="Opdrachten gewonnen" note={own.averageDealCents ? `gem. ${euroText(own.averageDealCents)}` : undefined} />
        <Big num={own.winRate == null ? (decided ? `${own.won} van ${decided}` : "Nog niets") : pct(own.winRate)} label={decided ? "Gewonnen van je afgeronde leads" : "Afgerond: nog geen lead gewonnen of verloren"} note={own.winRate == null && decided ? "Percentage vanaf 5 afgeronde leads" : undefined} />
        <Big num={own.medianDays == null ? "–" : `${own.medianDays} ${own.medianDays === 1 ? "dag" : "dagen"}`} label="Tijd tot gewonnen" />
      </section>
      {noValue > 0 && (
        <p className="sn-body-s sn-muted">
          {noValue === 1 ? "1 gewonnen lead heeft" : `${noValue} gewonnen leads hebben`} nog geen opdrachtwaarde en {noValue === 1 ? "telt" : "tellen"} daarom niet mee in het bedrag.{" "}
          <Link className="sn-link" href="/app/leads?status=won">Vul de bedragen in</Link>
        </p>
      )}

      <div className="sn-duo">
        <section className="sn-bx" aria-labelledby="h-signal">
          <div className="sn-bx__head"><h2 id="h-signal" className="sn-bx__title">Welk signaal werkt</h2></div>
          {own.groups.signal.length > 0 ? (
            <GroupTable rows={own.groups.signal} caption="Gewonnen per signaal" unit="won" />
          ) : (
            <p className="sn-body-s sn-muted">Nog geen gewonnen of verloren leads. Zet een lead in je pijplijn op Gewonnen of Verloren, dan zie je hier welk signaal je opdrachten oplevert.</p>
          )}
        </section>
        <section className="sn-bx" aria-labelledby="h-won">
          <div className="sn-bx__head"><h2 id="h-won" className="sn-bx__title">Gewonnen</h2></div>
          {won.length > 0 ? (
            <ul className="sn-agenda">
              {won.map((w) => (
                <li key={w.id} className="sn-wonrow">
                  <span className="sn-tile sn-tile--job" aria-hidden="true"><span className="sn-sh sn-sh--job" /></span>
                  <span className="sn-wonrow__m"><Link href={`/app/leads/${w.id}`} className="sn-tbl__link"><b>{w.name}</b></Link><small>{w.place}</small></span>
                  <b className="sn-wonrow__v">{w.cents ? euroText(w.cents) : "Geen bedrag"}</b>
                </li>
              ))}
            </ul>
          ) : (
            <p className="sn-body-s sn-muted">Je eerste gewonnen opdracht verschijnt hier.</p>
          )}
        </section>
      </div>

      <div className="sn-duo sn-duo--even">
      {own.lostReasons.length > 0 && (
        <section className="sn-bx" aria-labelledby="h-lost">
          <div className="sn-bx__head"><h2 id="h-lost" className="sn-bx__title">Waarom leads verloren gingen</h2></div>
          <ul className="sn-results-list">
            {own.lostReasons.map((r) => (
              <li key={r.reason}><span>{r.reason === "unknown" ? "Geen reden ingevuld" : LOST_REASONS[r.reason as keyof typeof LOST_REASONS] ?? r.reason}</span><span>{r.count}</span></li>
            ))}
          </ul>
        </section>
      )}

      {ownDims.length > 0 && (
        <section className="sn-bx sn-span2" aria-labelledby="h-own">
          <div className="sn-bx__head"><h2 id="h-own" className="sn-bx__title">Welke leads jij wint</h2></div>
          <p className="sn-body-s sn-muted">
            Een percentage verschijnt pas bij {MIN_OWN} of meer afgeronde leads in een groep. &quot;Duidelijk vaker&quot; staat er alleen als het verschil met je eigen gemiddelde
            groot genoeg is om geen toeval te zijn. Een lead met meer signalen telt bij elk signaal mee.
          </p>
          <div className="sn-results-grid">
            {ownDims.map((d) => (
              <div key={d} className="sn-stack sn-stack--s">
                <h3 className="sn-results-h3">{DIMENSION_LABELS[d]}</h3>
                <GroupTable rows={own.groups[d]} caption={DIMENSION_LABELS[d]} unit="won" />
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="sn-bx" aria-labelledby="h-feedback">
        <div className="sn-bx__head"><h2 id="h-feedback" className="sn-bx__title">Jouw feedback op leads</h2></div>
        {feedback.up + feedback.down === 0 ? (
          <div className="sn-card"><p className="sn-body sn-muted">Nog geen duimpjes gegeven. Met een duim omhoog of omlaag bij een lead leert Seinlo welke leads bij je passen.</p></div>
        ) : (
          <div className="sn-card sn-stack sn-stack--s">
            <p className="sn-body">{feedback.up} keer een goede lead, {feedback.down} keer geen goede lead.</p>
            {feedback.reasons.length > 0 && (
              <ul className="sn-results-list">
                {feedback.reasons.map(([r, n]) => <li key={r}><span>{FEEDBACK_REASONS[r as keyof typeof FEEDBACK_REASONS] ?? r}</span><span>{n}</span></li>)}
              </ul>
            )}
          </div>
        )}
      </section>

      <section className="sn-bx sn-span2" aria-labelledby="h-market">
        <div className="sn-bx__head"><h2 id="h-market" className="sn-bx__title">Wat werkt bij alle bureaus</h2></div>
        <p className="sn-body-s sn-muted">
          Anonieme totalen van alle bureaus die meedoen. Er worden nooit klantnamen, bedragen of bureaunamen gedeeld. Een groep verschijnt pas als
          er minstens 5 bureaus en 40 afgeronde leads achter zitten.
        </p>
        {!market.overall && !market.feedback ? (
          <div className="sn-card"><p className="sn-body sn-muted">Er zijn nog niet genoeg afgeronde leads van genoeg bureaus om iets betrouwbaars te laten zien. Seinlo toont hier niets tot dat wel zo is.</p></div>
        ) : (
          <>
            {market.overall && (
              <div className="sn-card">
                <p className="sn-body">Bij alle bureaus samen is {pct(market.overall.rate)} van de afgeronde leads gewonnen ({market.overall.positive} van {market.overall.total}, bij {market.overall.agencies} bureaus).</p>
              </div>
            )}
            {marketDims.length > 0 && (
              <div className="sn-results-grid">
                {marketDims.map((d) => (
                  <div key={d} className="sn-stack sn-stack--s">
                    <h3 className="sn-results-h3">{DIMENSION_LABELS[d]}</h3>
                    <GroupTable rows={market.groups[d]!} caption={`${DIMENSION_LABELS[d]}, alle bureaus`} unit="won" />
                  </div>
                ))}
              </div>
            )}
            {market.feedbackBySignal.length > 0 && (
              <div className="sn-card sn-stack sn-stack--s">
                <h3 className="sn-results-h3">Goede leads volgens bureaus, per signaal</h3>
                <GroupTable rows={market.feedbackBySignal} caption="Feedback per signaal, alle bureaus" unit="good" />
              </div>
            )}
          </>
        )}
        <p className="sn-body-s sn-muted">
          {sharing ? "Je bureau telt anoniem mee in deze totalen." : "Je bureau telt nu niet mee in deze totalen."}{" "}
          <Link className="sn-link" href="/app/profiel#delen">Wijzigen bij Instellingen</Link>
        </p>
      </section>
      </div>
    </>
  );
}

// The small number shows only growth against the period before, never a made-up trend.
function Act({ num, before, label }: { num: number; before: number; label: string }) {
  const up = num - before;
  return (
    <div className="sn-bigstat">
      <p className="sn-bigstat__num">{num}{up > 0 && <span className="sn-delta sn-delta--line" title="Meer dan de periode ervoor"><ArrowUpRight aria-hidden="true" />{up}</span>}</p>
      <p className="sn-bigstat__lab">{label}</p>
    </div>
  );
}

function Big({ num, label, note }: { num: string; label: string; note?: string }) {
  return (
    <div className="sn-bigstat">
      <p className="sn-bigstat__num">{num}{note && <span className="sn-delta sn-delta--line">{note}</span>}</p>
      <p className="sn-bigstat__lab">{label}</p>
    </div>
  );
}
