"use client";

import { useState, useTransition } from "react";
import { FileText } from "lucide-react";
import { briefForLead } from "./refresh-actions";

export function BriefButton({ leadId }: { leadId: string }) {
  const [pending, start] = useTransition();
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);
  return (
    <div className="sn-refresh">
      <button type="button" className="sn-btn sn-btn--secondary sn-btn--small" disabled={pending}
        onClick={() => start(async () => setResult(await briefForLead(leadId)))}>
        <FileText strokeWidth={2} aria-hidden="true" />
        {pending ? "Website wordt gelezen" : "Maak bedrijfsprofiel"}
      </button>
      {result && <p className={`sn-body-s${result.ok ? " sn-muted" : " sn-refresh__error"}`} role="status">{result.message}</p>}
    </div>
  );
}
