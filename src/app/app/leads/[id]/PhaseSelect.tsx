"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { STATUS_LABELS, STATUSES, type LeadStatus } from "@/lib/leads-shared";
import { setLeadStatus } from "../actions";
import { toast } from "@/components/Feedback";

// "Fase": where this lead is in your pipeline.
export function PhaseSelect({ leadId, status }: { leadId: string; status: LeadStatus }) {
  const router = useRouter();
  const [value, setValue] = useState(status);
  const [pending, start] = useTransition();
  return (
    <label className="sn-fld">
      Fase
      <select value={value} disabled={pending} onChange={(e) => {
        const next = e.target.value as LeadStatus;
        const before = value;
        setValue(next);
        start(async () => { const r = await setLeadStatus(leadId, next); if (!r.ok) { setValue(before); toast(r.message, "error"); } else toast(`Fase veranderd naar ${STATUS_LABELS[next]}.`); router.refresh(); });
      }}>
        {STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
      </select>
    </label>
  );
}
