"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { ExternalLink, FileText } from "lucide-react";
import type { AuditListItem } from "@/lib/audit/store";
import { createAudit } from "../../websitechecks/actions";
import { CopyAuditLink, viewsText } from "../../websitechecks/AuditsView";

export function LeadAudit({ leadId, audits, origin, hasWebsite, blocked }: { leadId: string; audits: AuditListItem[]; origin: string; hasWebsite: boolean; blocked: boolean }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [running, start] = useTransition();
  const latest = audits[0];

  const run = () => {
    setError(null);
    start(async () => {
      const res = await createAudit({ leadId });
      if (!res.ok) return setError(res.message);
      router.refresh();
    });
  };

  return (
    <section className="sn-card sn-stack sn-stack--s" aria-labelledby="h-audit">
      <h2 id="h-audit" className="sn-section__title">Audit en voorstel</h2>
      {blocked ? (
        <p className="sn-body-s sn-muted">Niet beschikbaar: dit bedrijf wil niet benaderd worden.</p>
      ) : !hasWebsite ? (
        <p className="sn-body-s sn-muted">Van dit bedrijf is geen website bekend.</p>
      ) : (
        <>
          {latest ? (
            <div className="sn-stack sn-stack--s">
              <p className="sn-body-s">
                {latest.kind === "check" ? "Eerdere websitecheck. " : "Voorstel klaar. "}
                <span className="sn-muted">{viewsText(latest)}.</span>
              </p>
              <div className="sn-auditdone__actions">
                <a className="sn-btn sn-btn--ghost sn-btn--small" href={`${origin}/check/${latest.token}`} target="_blank" rel="noopener noreferrer"><ExternalLink aria-hidden="true" />Bekijk</a>
                <CopyAuditLink url={`${origin}/check/${latest.token}`} />
              </div>
            </div>
          ) : (
            <p className="sn-body-s sn-muted">Een voorstel in je eigen huisstijl: wat je op hun website zag, wat het voor hen kan betekenen en wat jij met je diensten kunt doen. Je stuurt de link zelf.</p>
          )}
          {error && <p className="sn-notice sn-notice--error" role="alert">{error}</p>}
          <div>
            <button type="button" className={`sn-btn sn-btn--small ${latest ? "sn-btn--secondary" : "sn-btn--beacon"}`} onClick={run} disabled={running}>
              <FileText aria-hidden="true" />
              {running ? "Bezig met het voorstel…" : latest ? "Maak een nieuw voorstel" : "Maak audit en voorstel"}
            </button>
          </div>
          {running && <p className="sn-body-s sn-muted" aria-live="polite">Seinlo leest hun website en schrijft het voorstel. Dit duurt meestal 30 tot 90 seconden.</p>}
        </>
      )}
    </section>
  );
}
