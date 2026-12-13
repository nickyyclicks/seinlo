"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Check, Copy, ExternalLink, Eye, FileText, Globe, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { DoneToast, Spinner } from "@/components/Feedback";
import { dayText } from "@/lib/leads-shared";
import type { AuditListItem } from "@/lib/audit/store";
import { createAudit, deleteAudit } from "./actions";

const host = (url: string) => { try { return new URL(url).hostname.replace(/^www\./, ""); } catch { return url; } };

export function CopyAuditLink({ url, small = true }: { url: string; small?: boolean }) {
  const [copied, setCopied] = useState(false);
  return (
    <button type="button" className={small ? "sn-iconbtn" : "sn-pbtn sn-pbtn--line"} aria-label={small ? (copied ? "Gekopieerd" : "Kopieer link") : undefined} title="Kopieer link"
      onClick={async () => { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 2000); }}>
      {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
      {!small && (copied ? "Gekopieerd" : "Kopieer link")}
    </button>
  );
}

export function viewsText(a: Pick<AuditListItem, "views" | "lastViewedAt">) {
  if (!a.views) return "Nog niet bekeken";
  return `${a.views} keer bekeken, laatst ${dayText(a.lastViewedAt!).toLowerCase()}`;
}

const short = (iso: string) => new Intl.DateTimeFormat("nl-NL", { day: "numeric", month: "short", timeZone: "Europe/Amsterdam" }).format(new Date(iso)).replace(".", "");

export function AuditsView({ audits, origin, brandingDone }: { audits: AuditListItem[]; origin: string; brandingDone: boolean }) {
  const router = useRouter();
  const [url, setUrl] = useState("");
  const [open, setOpen] = useState(audits.length === 0);
  const [tab, setTab] = useState<"all" | "seen" | "unseen">("all");
  const [q, setQ] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<string | null>(null);
  const [createdId, setCreatedId] = useState<string | null>(null);
  const [doneAt, setDoneAt] = useState(0);
  const [running, start] = useTransition();
  const [, startDelete] = useTransition();

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setCreated(null);
    start(async () => {
      const res = await createAudit({ url });
      if (!res.ok) return setError(res.message);
      setUrl("");
      setCreated(`${origin}/check/${res.token}`);
      setCreatedId(res.id);
      setDoneAt(Date.now());
      router.refresh();
    });
  };

  const seen = audits.filter((a) => a.views > 0);
  const month = new Date().toISOString().slice(0, 7);
  const thisMonth = audits.filter((a) => a.createdAt.slice(0, 7) === month).length;
  const fold = (v: string) => v.toLowerCase();
  const shown = audits
    .filter((a) => (tab === "seen" ? a.views > 0 : tab === "unseen" ? !a.views : true))
    .filter((a) => !q.trim() || fold(`${a.companyName ?? ""} ${a.url}`).includes(fold(q.trim())));

  return (
    <>
      <div className="sn-head">
        <div className="sn-head__text">
          <h1 className="sn-h1">Audits</h1>
          <p className="sn-sub">Korte rapporten over hun website, met jouw voorstel erin. Je stuurt de link zelf.</p>
        </div>
        <div className="sn-head__actions">
          <button type="button" className="sn-pbtn sn-pbtn--ink" onClick={() => setOpen(true)} aria-expanded={open} aria-controls="audit-new"><Plus aria-hidden="true" />Nieuwe audit</button>
        </div>
      </div>

      <section className="sn-kpis" aria-label="Je cijfers">
        <div className="sn-kpi g-sun"><div className="sn-kpi__top"><span className="sn-kpi__ico" aria-hidden="true"><FileText size={18} /></span>{thisMonth > 0 && <span className="sn-delta">{thisMonth} deze maand</span>}</div><div><p className="sn-kpi__num">{audits.length}</p><p className="sn-kpi__lab">Gemaakt</p></div></div>
        <div className="sn-kpi g-blue"><div className="sn-kpi__top"><span className="sn-kpi__ico" aria-hidden="true"><Globe size={18} /></span></div><div><p className="sn-kpi__num">{audits.length ? `${Math.round((seen.length / audits.length) * 100)}%` : "0%"}</p><p className="sn-kpi__lab">Geopend door de klant</p></div></div>
        <div className="sn-kpi g-mint"><div className="sn-kpi__top"><span className="sn-kpi__ico" aria-hidden="true"><Eye size={18} /></span></div><div><p className="sn-kpi__num">{audits.reduce((n, a) => n + a.views, 0)}</p><p className="sn-kpi__lab">Keer bekeken</p></div></div>
      </section>

      {open && (
        <form id="audit-new" className="sn-bx sn-glow g-mix" onSubmit={submit}>
          <div className="sn-bx__head"><h2 className="sn-bx__title">Nieuwe audit</h2></div>
          <div className="sn-field">
            <label className="sn-field__label" htmlFor="audit-url">Webadres</label>
            <div className="sn-auditform">
              <input id="audit-url" className="sn-input" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="bijvoorbeeld bakkerijjansen.nl" maxLength={300} required disabled={running} autoFocus={audits.length > 0} />
              <button className="sn-pbtn sn-pbtn--ink sn-pbtn--lg" disabled={running || !url.trim()}>
                {running ? <Spinner /> : <FileText aria-hidden="true" />}
                {running ? "Bezig met het voorstel" : "Maak audit en voorstel"}
              </button>
            </div>
            <span className="sn-field__hint" aria-live="polite">
              {running ? "Seinlo leest de website en schrijft het voorstel. Dat duurt meestal 30 tot 90 seconden." : "Seinlo leest de website van het bedrijf en koppelt wat het ziet aan jouw diensten."}
            </span>
          </div>
          <DoneToast stamp={doneAt} text="Het voorstel staat klaar" />
          {error && <p className="sn-notice sn-notice--error" role="alert">{error}</p>}
          {created && (
            <div className="sn-notice sn-notice--ok sn-auditdone" role="status">
              <span>Het voorstel staat klaar.</span>
              <span className="sn-auditdone__actions">
                <a className="sn-pbtn sn-pbtn--line" href={created} target="_blank" rel="noopener noreferrer"><ExternalLink aria-hidden="true" />Bekijk</a>
                {createdId && <Link className="sn-pbtn sn-pbtn--line" href={`/app/websitechecks/${createdId}`}><Pencil aria-hidden="true" />Bewerken</Link>}
                <CopyAuditLink url={created} />
              </span>
            </div>
          )}
          {!brandingDone && (
            <p className="sn-body-s sn-muted">Tip: zet eerst je logo, kleur en contactgegevens bij <Link className="sn-link" href="/app/profiel#huisstijl">Instellingen</Link>.</p>
          )}
        </form>
      )}

      <section className="sn-bx" aria-label="Gemaakte audits">
        <div className="sn-bx__head">
          <div className="sn-segs" role="tablist" aria-label="Filter">
            {([["all", "Alle", audits.length], ["seen", "Bekeken", seen.length], ["unseen", "Nog niet bekeken", audits.length - seen.length]] as const).map(([id, label, n]) => (
              <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)}>{label} <span className="c">{n}</span></button>
            ))}
          </div>
          <label className="sn-fld sn-fld--search">
            <Search aria-hidden="true" />
            <span className="sn-visually-hidden">Zoek een audit</span>
            <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Zoek een audit" maxLength={80} />
          </label>
        </div>
        {shown.length === 0 ? (
          <p className="sn-empty-row">{audits.length === 0 ? "Nog geen audits. Vul hierboven een webadres in, of maak er een vanaf de pagina van een lead." : "Geen audits gevonden."}</p>
        ) : (
          <div className="sn-tblwrap">
            <table className="sn-tbl">
              <thead><tr><th scope="col">Bedrijf</th><th scope="col">Status</th><th scope="col" className="hide-s">Gemaakt</th><th scope="col" className="hide-s">Activiteit</th><th scope="col"><span className="sn-visually-hidden">Acties</span></th></tr></thead>
              <tbody>
                {shown.map((a) => {
                  const link = `${origin}/check/${a.token}`;
                  const name = a.companyName ?? host(a.url);
                  return (
                    <tr key={a.id}>
                      <td>
                        <span className="sn-co">
                          <span className="sn-tile sn-tile--seo" aria-hidden="true"><FileText size={16} /></span>
                          <span style={{ minWidth: 0 }}>
                            <b>{a.leadId ? <Link className="sn-tbl__link" href={`/app/leads/${a.leadId}`}>{name}</Link> : name}</b>
                            <small>{a.kind === "check" ? "Websitecheck" : host(a.url)}</small>
                          </span>
                        </span>
                      </td>
                      <td>{a.views ? <span className="sn-st sn-st--blue">Geopend</span> : <span className="sn-st sn-st--grey">Nog niet geopend</span>}</td>
                      <td className="hide-s muted">{short(a.createdAt)}</td>
                      <td className="hide-s muted">{viewsText(a)}</td>
                      <td className="act">
                        <span className="sn-hz">
                          <a className="sn-pbtn sn-pbtn--line" href={link} target="_blank" rel="noopener noreferrer">Open<span className="sn-visually-hidden"> (nieuw venster)</span></a>
                          {a.kind === "proposal" && <Link className="sn-save" href={`/app/websitechecks/${a.id}`} aria-label={`Bewerk de audit voor ${name}`} title="Bewerken"><Pencil aria-hidden="true" /></Link>}
                          <CopyAuditLink url={link} />
                          <button type="button" className="sn-save" aria-label={`Verwijder de audit voor ${name}`} title="Verwijderen"
                            onClick={() => {
                              if (!window.confirm("Deze audit verwijderen? De link werkt daarna niet meer.")) return;
                              startDelete(async () => { await deleteAudit(a.id); router.refresh(); });
                            }}>
                            <Trash2 aria-hidden="true" />
                          </button>
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
