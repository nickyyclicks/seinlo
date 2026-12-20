import Link from "next/link";
import { Bookmark, ChevronLeft, ChevronRight, Download, Search } from "lucide-react";
import { STATUS_LABELS, filterHref, placesOf, type LeadFilters, type LeadListItem, type LeadStatus } from "@/lib/leads-shared";
import { LeadsToolbar } from "./LeadsToolbar";
import { LeadsTable } from "./LeadsTable";

export const PAGE_SIZE = 10;
const TABS: (LeadStatus | "open")[] = ["open", "new", "saved", "contacted", "meeting", "won", "lost"];

type Props = { all: LeadListItem[]; shown: LeadListItem[]; filters: LeadFilters; page: number; team: boolean };

export function LeadsView({ all, shown, filters, page, team }: Props) {
  const count = (t: LeadStatus | "open") => all.filter((l) => (t === "open" ? l.status !== "won" && l.status !== "lost" : l.status === t)).length;
  const filtered = filters.q || filters.status !== "open" || filters.signal !== "all" || filters.place || filters.mine;
  const pages = Math.max(1, Math.ceil(shown.length / PAGE_SIZE));
  const from = (page - 1) * PAGE_SIZE;
  const visible = shown.slice(from, from + PAGE_SIZE);

  return (
    <>
      <div className="sn-head">
        <div className="sn-head__text">
          <h1 className="sn-h1">Leads</h1>
          <p className="sn-sub">Bedrijven die Seinlo voor je vond, met de reden waarom nu.</p>
        </div>
        <div className="sn-head__actions">
          {all.length > 0 && <a href={filterHref("/app/leads/export", filters)} className="sn-pbtn sn-pbtn--line" download><Download aria-hidden="true" />Exporteer</a>}
          <Link href="/app" className="sn-pbtn sn-pbtn--ink"><Search aria-hidden="true" />Zoek nieuwe bedrijven</Link>
        </div>
      </div>

      <section className="sn-bx" aria-label="Je leads">
        {all.length === 0 ? (
          <div className="sn-empty">
            <p className="sn-empty__title">Je eerste leads komen eraan</p>
            <p className="sn-empty__text">Met de knop op Vandaag zoekt Seinlo elke week nieuwe bedrijven. Hier zie je ze daarna allemaal terug, ook die van eerdere weken.</p>
            <Link href="/app" className="sn-pbtn sn-pbtn--line">Naar Vandaag</Link>
          </div>
        ) : (
          <>
            <div className="sn-bx__head">
              <nav className="sn-segs" aria-label="Fase">
                {TABS.map((t) => (
                  <Link key={t} href={filterHref("/app/leads", filters, { status: t })} role="tab" aria-selected={filters.status === t} className="sn-segs__a">
                    {t === "saved" && <Bookmark aria-hidden="true" />}
                    {t === "open" ? "Alle" : STATUS_LABELS[t]} <span className="c">{count(t)}</span>
                  </Link>
                ))}
              </nav>
              <LeadsToolbar filters={filters} team={team} places={placesOf(all)} />
            </div>
            {shown.length === 0 ? (
              <div className="sn-empty">
                <p className="sn-empty__title">Geen leads gevonden</p>
                <p className="sn-empty__text">Niets past bij deze zoekopdracht of dit filter.</p>
                {filtered && <Link href="/app/leads" className="sn-pbtn sn-pbtn--line">Filters wissen</Link>}
              </div>
            ) : (
              <LeadsTable rows={visible}>
                <div className="sn-pager">
                  <span>Toont {from + 1} tot {from + visible.length} van {shown.length}</span>
                  <PageLink filters={filters} page={page - 1} disabled={page <= 1} label="Vorige pagina"><ChevronLeft aria-hidden="true" /></PageLink>
                  <PageLink filters={filters} page={page + 1} disabled={page >= pages} label="Volgende pagina"><ChevronRight aria-hidden="true" /></PageLink>
                </div>
              </LeadsTable>
            )}
          </>
        )}
      </section>
    </>
  );
}

function PageLink({ filters, page, disabled, label, children }: { filters: LeadFilters; page: number; disabled: boolean; label: string; children: React.ReactNode }) {
  const href = filterHref("/app/leads", filters);
  return (
    <Link className="sn-round" href={page > 1 ? `${href}${href.includes("?") ? "&" : "?"}pagina=${page}` : href} aria-label={label} aria-disabled={disabled} tabIndex={disabled ? -1 : undefined} scroll={false}>
      {children}
    </Link>
  );
}
