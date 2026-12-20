import Link from "next/link";
import { ArrowUpRight, Bookmark, Check, List, Sparkles, Users } from "lucide-react";
import type { AgencyProfile } from "@/lib/agency-profile";
import { SearchSentence } from "@/components/SearchSentence";
import { Company, Dots, SignalPill } from "@/components/Pieces";
import { SaveButton } from "@/components/SaveButton";
import { Agenda } from "@/components/Agenda";
import { euros, type PipelineCounts, type TodayLead } from "@/lib/dashboard";
import type { SearchState } from "@/lib/discovery/status";
import type { Task } from "@/lib/tasks/shape";
import { SearchControl } from "./SearchControl";

type Props = {
  date: string; greeting: string; firstName: string; justOnboarded: boolean; newPassword?: boolean;
  leads: TodayLead[]; pipeline: PipelineCounts; region: string; profile: AgencyProfile;
  search: SearchState; perSearch: number; todo: { tasks: Task[]; more: number; today: string };
};

const foundOn = (iso: string) =>
  new Intl.DateTimeFormat("nl-NL", { day: "numeric", month: "long", timeZone: "Europe/Amsterdam" }).format(new Date(iso));

// Vandaag: four real numbers, this week's companies and this week's tasks. Nothing is made up:
// with no data the numbers are 0 and the boxes explain what happens next.
export function TodayView({ date, greeting, firstName, justOnboarded, newPassword, leads, pipeline, region, profile, search, perSearch, todo }: Props) {
  const foundDay = search.lastFound ? (foundOn(search.lastFound.finishedAt) === foundOn(new Date().toISOString()) ? "vandaag" : `op ${foundOn(search.lastFound.finishedAt)}`) : "";
  const found = search.lastFound ? `Seinlo vond ${foundDay} ${leads.length} ${leads.length === 1 ? "bedrijf" : "bedrijven"} voor je${region ? ` in ${region}` : ""}.` : "Seinlo zoekt nog geen bedrijven voor je: start hiernaast je eerste zoekronde.";
  return (
    <>
      <div className="sn-head">
        <div className="sn-head__text">
          <h1 className="sn-h1">{greeting}{firstName ? `, ${firstName}` : ""}</h1>
          <p className="sn-sub">{date}. {found}</p>
        </div>
        <div className="sn-head__actions">
          <Link href="/app/leads" className="sn-pbtn sn-pbtn--ink"><List aria-hidden="true" />Alle leads</Link>
        </div>
      </div>
      {newPassword && <p className="sn-notice sn-notice--ok" role="status">Je nieuwe wachtwoord is opgeslagen.</p>}
      {justOnboarded && <p className="sn-notice sn-notice--ok" role="status">Je bureauprofiel is opgeslagen. Start hieronder je eerste zoekronde.</p>}

      <section className="sn-kpis" aria-label="Je cijfers">
        <Kpi g="g-blue" Icon={Sparkles} num={String(leads.length)} label="Nieuw uit je laatste zoekronde" delta={foundDay === "vandaag" && leads.length > 0 ? `${leads.length} vandaag` : undefined} />
        <Kpi g="g-peach" Icon={Bookmark} num={String(pipeline.saved)} label="Bewaard om te benaderen" delta={pipeline.thisWeek.saved > 0 ? `${pipeline.thisWeek.saved} deze week` : undefined} />
        <Kpi g="g-rose" Icon={Users} num={String(pipeline.meeting)} label={pipeline.meeting === 1 ? "Lead in gesprek" : "Leads in gesprek"} delta={pipeline.thisWeek.meeting > 0 ? `${pipeline.thisWeek.meeting} nieuw` : undefined} />
        <Kpi g="g-mint" Icon={Check} num={euros(pipeline.wonCents)} label="Gewonnen via Seinlo" delta={pipeline.won > 0 ? `${pipeline.won} ${pipeline.won === 1 ? "klant" : "klanten"}` : undefined} />
      </section>

      <div className="sn-duo">
        <section className="sn-bx" aria-labelledby="h-leads">
          <div className="sn-bx__head">
            <h2 id="h-leads" className="sn-bx__title">Nieuwe leads voor jou</h2>
            {leads.length > 6 && <Link href="/app/leads" className="sn-pbtn sn-pbtn--soft">Alle {leads.length} bekijken</Link>}
          </div>
          {leads.length > 0 ? (
            <div className="sn-tblwrap">
              <table className="sn-tbl">
                <thead><tr><th scope="col">Bedrijf</th><th scope="col" className="hide-s hide-m">Signaal</th><th scope="col" className="hide-s">Waarom</th><th scope="col">Match</th><th scope="col"><span className="sn-visually-hidden">Acties</span></th></tr></thead>
                <tbody>
                  {leads.slice(0, 6).map((l) => (
                    <tr key={l.id}>
                      <td><Link href={`/app/leads/${l.id}`} className="sn-co"><Company type={l.signals[0]} name={l.name} sub={l.place} /></Link></td>
                      <td className="hide-s hide-m">{l.signals[0] ? <SignalPill type={l.signals[0]} /> : <span className="muted">Past bij je profiel</span>}</td>
                      <td className="cut hide-s" title={l.reason}>{l.reason}</td>
                      <td><Dots score={l.score} /></td>
                      <td className="act"><span className="sn-hz"><SaveButton leadId={l.id} status={l.status} /><Link href={`/app/leads/${l.id}`} className="sn-pbtn sn-pbtn--line hide-s">Bekijk</Link></span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="sn-empty">
              <p className="sn-empty__title">Je eerste leads komen hier</p>
              <p className="sn-empty__text">Na je zoekronde zie je hier de bedrijven van deze week, met de reden waarom nu en hoe goed ze bij je passen.</p>
            </div>
          )}
        </section>

        <div className="sn-col">
          <section className="sn-bx sn-glow g-mix" aria-labelledby="h-search">
            <div className="sn-bx__head"><h2 id="h-search" className="sn-bx__title">Zoekronde van deze week</h2></div>
            <SearchSentence profile={profile} className="sn-today__search" />
            {search.lastFound?.focus && <p className="sn-body-s sn-muted">Vorige keer zocht je op: {search.lastFound.focus}</p>}
            <SearchControl state={search} perSearch={perSearch} />
            <Link href="/app/profiel#diensten" className="sn-link">Zoekprofiel aanpassen</Link>
          </section>

          <section className="sn-bx" aria-labelledby="h-week">
            <div className="sn-bx__head">
              <h2 id="h-week" className="sn-bx__title">Deze week</h2>
              <Link href="/app/planning" className="sn-pbtn sn-pbtn--soft">Planning</Link>
            </div>
            {todo.tasks.length > 0 ? (
              <>
                <Agenda tasks={todo.tasks} today={todo.today} />
                {todo.more > 0 && <p className="sn-body-s sn-muted">En nog {todo.more} in je <Link href="/app/planning" className="sn-link">planning</Link>.</p>}
              </>
            ) : (
              <p className="sn-body-s sn-muted">Geen acties deze week. Open een lead en maak een stappenplan, dan staan de stappen hier.</p>
            )}
          </section>
        </div>
      </div>
    </>
  );
}

function Kpi({ g, Icon, num, label, delta }: { g: string; Icon: typeof Check; num: string; label: string; delta?: string }) {
  return (
    <div className={`sn-kpi ${g}`}>
      <div className="sn-kpi__top">
        <span className="sn-kpi__ico" aria-hidden="true"><Icon size={18} strokeWidth={2} /></span>
        {delta && <span className="sn-delta"><ArrowUpRight aria-hidden="true" />{delta}</span>}
      </div>
      <div>
        <p className="sn-kpi__num">{num}</p>
        <p className="sn-kpi__lab">{label}</p>
      </div>
    </div>
  );
}
