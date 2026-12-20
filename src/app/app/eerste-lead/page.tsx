import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { PROFILE_COLUMNS, profileFromRow } from "@/lib/agency-profile";
import { getSession } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";
import { searchLeads } from "@/lib/dashboard";
import { searchState } from "@/lib/discovery/status";
import { getLeadDetail } from "@/lib/leads";
import { getLatestDraft } from "@/lib/outreach/store";
import { limitsFor } from "@/lib/plans";
import { SearchSentence } from "@/components/SearchSentence";
import { Company, Dots, SignalPill } from "@/components/Pieces";
import { SearchControl } from "../SearchControl";
import { Outreach } from "../leads/[id]/Outreach";

export const metadata = { title: "Je eerste lead | Seinlo" };
// Writing the first message can take up to a minute.
export const maxDuration = 300;

// The first screen after the agency profile: not the dashboard, but one company and its first message.
// Before the first search it starts that search; while it runs, the page refreshes itself (SearchControl);
// then it shows the best match of that search with the message box from the lead page.
export default async function FirstLeadPage() {
  const { agency } = await getSession();
  if (!agency) redirect("/app");
  const db = await createClient();
  const { data } = await db.from("agency_profiles").select(PROFILE_COLUMNS).eq("agency_id", agency.id).maybeSingle();
  const profile = profileFromRow(data as Record<string, unknown> | null);
  if (!profile.onboarded_at) redirect("/app/welkom");

  const search = await searchState(db, agency.id);
  const leads = await searchLeads(db, agency.id, search.lastFound?.id ?? null);
  const top = leads[0];
  const [detail, draft] = top
    ? await Promise.all([getLeadDetail(db, agency.id, top.id), getLatestDraft(db, agency.id, top.id).catch(() => null)])
    : [null, null];

  if (!top || !detail) {
    return (
      <>
        <div className="sn-head">
          <div className="sn-head__text">
            <h1 className="sn-h1">Je eerste lead</h1>
            <p className="sn-sub">Seinlo zoekt bedrijven die nu marketinghulp nodig hebben. Daarna zie je hier het beste bedrijf, met een eerste bericht dat Seinlo voor je schrijft.</p>
          </div>
        </div>
        <section className="sn-bx sn-glow g-mix sn-first" aria-labelledby="h-first-search">
          <div className="sn-bx__head"><h2 id="h-first-search" className="sn-bx__title">Je eerste zoekronde</h2></div>
          <SearchSentence profile={profile} className="sn-today__search" />
          <SearchControl state={search} perSearch={limitsFor(agency).leadsPerSearch} />
        </section>
        <p className="sn-body-s sn-muted"><Link href="/app" className="sn-link">Liever eerst rondkijken? Naar Vandaag</Link></p>
      </>
    );
  }

  const { lead, company } = detail;
  const open = detail.signals.filter((s) => !s.resolvedAt);
  const formality = profile.default_formality === "u" ? "u" : "je";
  const blocked = company.doNotContact ? "do_not_contact" : open.length === 0 && !lead.painPoints.length && !company.website ? "no_signals" : null;
  const others = leads.length - 1;

  return (
    <>
      <div className="sn-head">
        <div className="sn-head__text">
          <h1 className="sn-h1">Je eerste lead</h1>
          <p className="sn-sub">Het bedrijf dat het best bij je past uit je zoekronde. Laat Seinlo het eerste bericht schrijven, keur het goed en verstuur het vanuit je eigen mail.</p>
        </div>
        <div className="sn-head__actions">
          <Link href="/app" className="sn-pbtn sn-pbtn--line">Naar Vandaag<ArrowRight aria-hidden="true" /></Link>
        </div>
      </div>

      <div className="sn-duo sn-first">
        <section className="sn-bx" aria-label="Eerste bericht">
          <Outreach leadId={lead.id} initial={draft} defaultFormality={formality} blocked={blocked} basis={open.length ? "signals" : "website"} signals={[...new Set(open.map((s) => s.type))].filter((t) => t !== "tender").slice(0, 3)} />
        </section>

        <div className="sn-col">
          <section className="sn-bx sn-glow g-mix" aria-labelledby="h-first-lead">
            <h2 id="h-first-lead" className="sn-visually-hidden">Het bedrijf</h2>
            <div className="sn-hz" style={{ justifyContent: "space-between" }}>
              <Company type={top.signals[0]} name={top.name} sub={top.place} />
              <Dots score={top.score} />
            </div>
            {top.signals.length > 0 && <div className="sn-hz sn-first__signals">{top.signals.map((t) => <SignalPill key={t} type={t} />)}</div>}
            <p className="sn-body">{top.reason}</p>
            <Link href={`/app/leads/${top.id}`} className="sn-link">Bekijk alles over {top.name}</Link>
          </section>
          {others > 0 && (
            <section className="sn-bx" aria-labelledby="h-first-more">
              <h2 id="h-first-more" className="sn-bx__title">Nog {others} {others === 1 ? "bedrijf" : "bedrijven"} gevonden</h2>
              <p className="sn-body-s sn-muted">Die staan klaar bij Leads, elk met de reden waarom nu.</p>
              <div><Link href="/app/leads" className="sn-pbtn sn-pbtn--soft">Alle leads</Link></div>
            </section>
          )}
        </div>
      </div>
    </>
  );
}
