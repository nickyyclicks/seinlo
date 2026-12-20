import Link from "next/link";
import { ChevronLeft, ExternalLink, PenLine, TriangleAlert } from "lucide-react";
import { Dots, SignalPill, initialsOf } from "@/components/Pieces";
import { SaveButton } from "@/components/SaveButton";
import type { LeadDetail } from "@/lib/leads";
import { buildTimeline, dayText, looksLikeService, sourceLabel, type DetailSignal } from "@/lib/leads-shared";
import { COMPANY_SIZES } from "@/lib/agency-profile";
import { sectorName } from "@/lib/scoring/dictionaries";
import type { OutreachDraft } from "@/lib/outreach/store";
import { LeadControls } from "./LeadControls";
import { Outreach } from "./Outreach";
import { LeadAudit } from "./LeadAudit";
import { RefreshButton } from "./RefreshButton";
import { CompanyBrief } from "./CompanyBrief";
import { DealPlan } from "./DealPlan";
import { LeadTabs } from "./LeadTabs";
import { PhaseSelect } from "./PhaseSelect";
import { DeleteLead } from "./DeleteLead";
import type { PlanInfo } from "@/lib/tasks/load";
import type { Task } from "@/lib/tasks/shape";
import type { AuditListItem } from "@/lib/audit/store";

const nl = (v: number) => String(v).replace(".", ",");
const pct = (v: number) => `${Math.round(v * 100)}%`;
const short = (iso: string) => new Intl.DateTimeFormat("nl-NL", { day: "numeric", month: "short", timeZone: "Europe/Amsterdam" }).format(new Date(iso)).replace(".", "");

// How a lead matches the agency (13 December 2026): a kind of client it listed, one that clearly fits its
// services, or a less obvious one worth trying.
const MATCH_NAME = { direct: "Past bij je doelgroep", related: "Past bij je diensten", exploratory: "Verkennende kans" } as const;

export function LeadProfile({ d, userId, draft, defaultFormality, audits, origin, deal }: {
  d: LeadDetail; userId: string | null; draft: OutreachDraft | null; defaultFormality: "je" | "u"; audits: AuditListItem[]; origin: string;
  deal: { tasks: Task[]; plan: PlanInfo; today: string; allowance: { left: number | null; total: number | null } };
}) {
  const { lead, company } = d;
  const open = d.signals.filter((s) => !s.resolvedAt);
  const past = d.signals.filter((s) => s.resolvedAt);
  const people = Object.fromEntries(d.team.map((t) => [t.id, t.id === userId ? "jij" : t.name]));
  const timeline = buildTimeline({ leadCreatedAt: lead.createdAt, signals: d.signals, changes: d.changes, events: d.events, people });
  const address = [[company.street, company.houseNumber].filter(Boolean).join(" "), [company.postcode, company.place].filter(Boolean).join(" ")].filter(Boolean).join(", ");
  const first = open[0]?.type;
  const from = (...fields: string[]) => fields.map((f) => company.fieldSources[f]).find(Boolean);
  const size = COMPANY_SIZES.find((s) => s.id === company.sizeBand);
  // A KVK number is only shown when the company shows it on its own website; Seinlo never fetches it from KVK.
  const kvk = company.identifiers.find((i) => i.kind === "kvk" && i.source === "website");
  const services = [...new Set(lead.painPoints.map((p) => p.service).filter(Boolean))].slice(0, 3) as string[];
  const ext = (url: string, text: string) => <a className="sn-link" href={url} target="_blank" rel="noopener noreferrer nofollow">{text}<span className="sn-visually-hidden"> (opent in nieuw venster)</span></a>;

  const signals = (
    <div className="sn-stack">
      {open.length === 0 ? (
        <p className="sn-body sn-muted">Seinlo zag bij dit bedrijf nog geen actueel signaal, zoals een vacature of een trage website. Het staat in je lijst omdat het het soort klant is dat jouw diensten koopt.{company.website && !company.doNotContact ? " Je kunt toch een eerste bericht laten schrijven: dat gaat dan over wat op hun eigen website staat." : ""}</p>
      ) : (
        <div className="sn-tblwrap">
          <table className="sn-tbl">
            <thead><tr><th scope="col">Signaal</th><th scope="col">Wat Seinlo zag</th><th scope="col" className="hide-s">Bron</th><th scope="col" className="num">Datum</th></tr></thead>
            <tbody>{open.map((s) => <SignalRow key={s.id} s={s} />)}</tbody>
          </table>
        </div>
      )}
      {lead.painPoints.length > 0 && (
        <div className="sn-stack sn-stack--s">
          <h3 className="sn-heading">Mogelijke pijnpunten</h3>
          <ul className="sn-pains">
            {lead.painPoints.map((p) => (
              <li key={p.text}>
                <p className="sn-body">{p.text}</p>
                <p className="sn-body-s sn-muted">{p.service && <>Past bij: {p.service}. </>}{p.why} {p.url && ext(p.url, "Bron")}</p>
              </li>
            ))}
          </ul>
          <p className="sn-body-s sn-muted">Vermoedens van Seinlo, gekoppeld aan je eigen diensten en gebaseerd op hun website. Check ze voordat je ze noemt.</p>
        </div>
      )}
      {past.length > 0 && (
        <details className="sn-sources">
          <summary>Eerdere signalen ({past.length})</summary>
          <div className="sn-stack sn-stack--s">{past.map((s) => <SignalCard key={s.id} s={s} plain />)}</div>
        </details>
      )}
    </div>
  );

  const website = (
    <div className="sn-stack">
      <RefreshButton leadId={lead.id} checkedAt={company.websiteCheckedAt} blocked={company.doNotContact || !company.website} />
      <CompanyBrief leadId={lead.id} brief={company.brief} canMake={!company.doNotContact && !!company.website} />
      {company.profile && <SiteProfile p={company.profile} />}
    </div>
  );

  const history = (
    <ol className="sn-timeline">
      {timeline.map((t, i) => (
        <li key={`${t.at}-${i}`} className={`sn-timeline__item${i === 0 ? " sn-timeline__item--now" : t.kind === "change" || t.kind === "crm" ? " sn-timeline__item--change" : ""}`}>
          <span className="sn-timeline__dot" aria-hidden="true" />
          <div>
            <p className="sn-timeline__when"><time dateTime={t.at}>{dayText(t.at)}</time></p>
            <p className="sn-timeline__what">{t.text} {t.url && ext(t.url, "Bron")}</p>
          </div>
        </li>
      ))}
    </ol>
  );

  return (
    <>
      <div className="sn-head sn-leadtop">
        <div className="sn-hz sn-leadtop__id">
          <Link href="/app/leads" className="sn-back" aria-label="Terug naar alle leads"><ChevronLeft aria-hidden="true" /></Link>
          <span className="sn-mono g-mix" aria-hidden="true"><span>{initialsOf(company.name)}</span></span>
          <div style={{ minWidth: 0 }}>
            <p className="sn-kicker">{[company.place, company.website].filter(Boolean).join(", ") || "Leads"}</p>
            <div className="sn-hz sn-leadtop__name">
              <h1 className="sn-h1">{company.name}</h1>
              {first && <SignalPill type={first} />}
              <Dots score={lead.score} />
            </div>
          </div>
        </div>
        <div className="sn-head__actions">
          <SaveButton leadId={lead.id} status={lead.status} withText />
          <PhaseSelect key={lead.status} leadId={lead.id} status={lead.status} />
          <DeleteLead leadId={lead.id} company={company.name} />
          {!company.doNotContact && <a href="#bericht" className="sn-pbtn sn-pbtn--ink"><PenLine aria-hidden="true" />Schrijf eerste bericht</a>}
        </div>
      </div>

      {company.doNotContact && (
        <p className="sn-notice sn-notice--warn" role="note">
          <TriangleAlert strokeWidth={2} aria-hidden="true" />
          Dit bedrijf wil niet benaderd worden. Stuur geen ongevraagde berichten.
        </p>
      )}

      <div className="sn-duo">
        <div className="sn-col">
          <section className="sn-glow g-mix sn-why" aria-labelledby="h-why">
            <div className="sn-why__text">
              <h2 id="h-why" className="sn-kicker">{open.length ? "Waarom nu" : "Waarom dit bedrijf bij je past"}</h2>
              <p className="sn-big">{lead.reason}</p>
              {(lead.match.fitType || lead.match.reason) && (
                <div className="sn-matchinfo">
                  {lead.match.fitType && <span className={`sn-matchtag sn-matchtag--${lead.match.fitType}`}>{MATCH_NAME[lead.match.fitType]}</span>}
                  {lead.match.reason && <p className="sn-body">{lead.match.reason}</p>}
                  {lead.match.evidence && (
                    <p className="sn-body-s sn-muted">
                      Gezien: {lead.match.evidence}
                      {lead.match.evidenceUrl && <> (<a className="sn-link" href={lead.match.evidenceUrl} target="_blank" rel="noopener noreferrer nofollow">bron</a>)</>}
                    </p>
                  )}
                </div>
              )}
              {lead.why && (
                <details className="sn-sources">
                  <summary>Hoe de score van {lead.score} is opgebouwd</summary>
                  <dl className="sn-today__why-list">
                    {lead.why.map((p) => (
                      <div key={p.label}>
                        <dt>{p.label} <span className="sn-muted">{p.max === 5 ? `${p.points > 0 ? "+" : ""}${nl(p.points)}` : `${nl(p.points)} van ${p.max}`}</span></dt>
                        {p.lines.map((line) => <dd key={line}>{line}</dd>)}
                      </div>
                    ))}
                  </dl>
                  {lead.scoredAt && <p className="sn-body-s sn-muted">Berekend op {dayText(lead.scoredAt).toLowerCase()}.</p>}
                </details>
              )}
            </div>
            {services.length > 0 && <div className="sn-why__fits">{services.map((s) => <span key={s} className="sn-mini">Past bij {s}</span>)}</div>}
          </section>

          <LeadTabs tabs={[
            { id: "signalen", label: "Signalen", content: signals },
            { id: "bericht", label: "Bericht", content: <Outreach leadId={lead.id} initial={draft} defaultFormality={defaultFormality} blocked={company.doNotContact ? "do_not_contact" : open.length === 0 && !lead.painPoints.length && !company.website ? "no_signals" : null} basis={open.length ? "signals" : "website"} signals={[...new Set(open.map((s) => s.type))].filter((t) => t !== "tender").slice(0, 3)} /> },
            { id: "audit", label: "Audit", content: <LeadAudit leadId={lead.id} audits={audits} origin={origin} hasWebsite={!!company.website} blocked={company.doNotContact} /> },
            { id: "website", label: "Website", content: website },
            { id: "tijdlijn", label: "Tijdlijn", content: history },
            { id: "opvolging", label: "Notities", content: (
              <LeadControls key={lead.status} leadId={lead.id} status={lead.status} feedback={lead.feedback} notes={lead.notes} dealValueCents={lead.dealValueCents}
                lostReason={lead.lostReason} feedbackReason={lead.feedbackReason} assignedTo={lead.assignedTo} team={d.team} userId={userId} />
            ) },
          ]} />
        </div>

        <aside className="sn-col" aria-label="Bedrijf en aanpak">
          <section className="sn-bx" aria-labelledby="h-company">
            <div className="sn-bx__head">
              <h2 id="h-company" className="sn-bx__title">Bedrijf</h2>
              {company.website && <a className="sn-pbtn sn-pbtn--soft" href={`https://${company.website}`} target="_blank" rel="noopener noreferrer nofollow"><ExternalLink aria-hidden="true" />Website<span className="sn-visually-hidden"> (opent in nieuw venster)</span></a>}
            </div>
            <dl className="sn-facts">
              {company.sectors.length > 0 && <Fact label="Branche" source={from("sectors")}>{company.sectors.slice(0, 2).map(sectorName).join(", ")}</Fact>}
              {address && <Fact label="Adres" source={from("street", "postcode", "city", "municipality")}>{address}</Fact>}
              {kvk && <Fact label="KVK" source="website">{kvk.value}</Fact>}
              <Fact label="Grootte" source={size ? from("size_band") : undefined}>{size ? size.label : "Nog onbekend"}</Fact>
              {company.legalForm && <Fact label="Rechtsvorm" source={from("legal_form")}>{company.legalForm}</Fact>}
            </dl>
            {company.needsReverification && <p className="sn-body-s sn-muted">Dit bedrijf kwam uit een bron die Seinlo niet meer gebruikt. Daarom zijn alleen de naam en de eigen website bekend.</p>}
            <p className="sn-body-s sn-muted sn-bx__note">Bijgewerkt op {dayText(company.fetchedAt).toLowerCase()}.{address && from("postcode") === "website" && " Het adres staat op de eigen website en is gecontroleerd bij PDOK."}</p>
          </section>

          <section className="sn-bx sn-deal" aria-label="Je aanpak">
            <DealPlan leadId={lead.id} company={company.name} tasks={deal.tasks} plan={deal.plan} today={deal.today} allowance={deal.allowance} blocked={company.doNotContact} />
          </section>
        </aside>
      </div>
    </>
  );
}

function SignalRow({ s }: { s: DetailSignal }) {
  return (
    <tr>
      <td><SignalPill type={s.type} /></td>
      <td className="wrap">
        {s.summary}
        {s.evidence.length > 0 && (
          <span className="sn-evi">
            {s.evidence.slice(0, 3).map((e, i) => <span key={i}>{e.url ? <a className="sn-link" href={e.url} target="_blank" rel="noopener noreferrer nofollow">{e.label}<span className="sn-visually-hidden"> (opent in nieuw venster)</span></a> : e.label}</span>)}
          </span>
        )}
      </td>
      <td className="hide-s muted" title={`Zekerheid ${pct(s.confidence)}`}>{s.sourceUrl ? <a className="sn-link" href={s.sourceUrl} target="_blank" rel="noopener noreferrer nofollow">{s.sourceName}</a> : s.sourceName}</td>
      <td className="num muted">{short(s.detectedAt)}</td>
    </tr>
  );
}

// What the company says about itself on its own website: facts with the page they come from, no assessment.
function SiteProfile({ p }: { p: NonNullable<LeadDetail["company"]["profile"]> }) {
  const offer = p.services.filter((x) => looksLikeService(x.name));
  const routes = [
    p.contact.form && "contactformulier", p.contact.phone && "telefoon", p.contact.email && "e-mail",
    p.contact.whatsapp && "WhatsApp", p.contact.booking && "online afspraak maken",
  ].filter(Boolean) as string[];
  const ext = (url: string, text: string) => (
    <a className="sn-link" href={url} target="_blank" rel="noopener noreferrer nofollow">{text}<span className="sn-visually-hidden"> (opent in nieuw venster)</span></a>
  );
  return (
    <section className="sn-card sn-stack sn-stack--s" aria-labelledby="h-site">
      <h2 id="h-site" className="sn-section__title">Op hun website</h2>
      <dl className="sn-facts">
        {offer.length > 0 && <Fact label="Diensten en producten">{offer.slice(0, 8).map((x) => x.name).join(", ")}</Fact>}
        {routes.length > 0 && <Fact label="Contact">{routes.join(", ")}{p.contact.contactPage && <> ({ext(p.contact.contactPage, "contactpagina")})</>}</Fact>}
        {p.socials.length > 0 && <Fact label="Sociale media">{p.socials.map((x, i) => <span key={x.network}>{i > 0 && ", "}{ext(x.url, x.network)}</span>)}</Fact>}
        {p.technologies.length > 0 && <Fact label="Techniek">{p.technologies.map((x) => x.name).join(", ")}</Fact>}
        {p.careersPage && <Fact label="Vacatures">{ext(p.careersPage, "werken-bij-pagina")}</Fact>}
        {p.locations > 1 && <Fact label="Vestigingen">Meer dan één, volgens de website</Fact>}
        {p.openingHours && <Fact label="Openingstijden">Staan op de website</Fact>}
      </dl>
      <p className="sn-body-s sn-muted">Gelezen op {dayText(p.checkedAt).toLowerCase()}, van de eigen website van het bedrijf.</p>
    </section>
  );
}

// One company fact, with the source it came from underneath.
function Fact({ label, source, children }: { label: string; source?: string; children: React.ReactNode }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>{children}{source && <span className="sn-facts__source">{sourceLabel(source)}</span>}</dd>
    </div>
  );
}

function SignalCard({ s, plain = false }: { s: DetailSignal; plain?: boolean }) {
  return (
    <article className={plain ? "sn-signal sn-signal--plain" : "sn-card sn-signal"}>
      <div className="sn-signal__top">
        <SignalPill type={s.type} />
        <span className="sn-body-s sn-muted">
          {s.resolvedAt ? `${dayText(s.detectedAt)} tot ${dayText(s.resolvedAt).toLowerCase()}` : `Gevonden ${dayText(s.detectedAt).toLowerCase()}, laatst gezien ${dayText(s.lastSeenAt).toLowerCase()}`}
        </span>
      </div>
      <p className="sn-body">{s.summary}</p>
      {s.evidence.length > 0 && (
        <ul className="sn-evidence">
          {s.evidence.map((e, i) => (
            <li key={i}>
              {e.url ? <a className="sn-link" href={e.url} target="_blank" rel="noopener noreferrer nofollow">{e.label}<ExternalLink strokeWidth={2} aria-hidden="true" /><span className="sn-visually-hidden"> (opent in nieuw venster)</span></a> : e.label}
            </li>
          ))}
        </ul>
      )}
      <p className="sn-body-s sn-muted">
        Bron: {s.sourceUrl ? <a className="sn-link" href={s.sourceUrl} target="_blank" rel="noopener noreferrer nofollow">{s.sourceName}</a> : s.sourceName}, zekerheid {pct(s.confidence)}
      </p>
    </article>
  );
}
