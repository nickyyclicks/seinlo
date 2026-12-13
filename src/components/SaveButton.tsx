"use client";

import { useState, useTransition } from "react";
import { Bookmark } from "lucide-react";
import { setLeadSaved } from "@/app/app/leads/actions";
import type { LeadStatus } from "@/lib/leads-shared";
import { toast } from "@/components/Feedback";

// Bookmark for a lead. New leads can be saved; saved leads can be put back. Leads further along
// the pipeline count as saved and cannot be put back from here.
export function SaveButton({ leadId, status, withText = false }: { leadId: string; status: LeadStatus; withText?: boolean }) {
  const [saved, setSaved] = useState(status !== "new" && status !== "lost");
  const [pending, start] = useTransition();
  const fixed = !["new", "saved"].includes(status);
  const toggle = () => {
    const next = !saved;
    setSaved(next);
    start(async () => {
      const r = await setLeadSaved([leadId], next);
      if (!r.ok) { setSaved(!next); toast(r.message, "error"); return; }
      toast(next ? "Lead bewaard. Je vindt hem onder Bewaard." : "Lead teruggezet naar Nieuw.");
    });
  };
  const label = fixed ? "Staat al in je pijplijn" : saved ? "Bewaard, klik om terug te zetten" : "Bewaar deze lead";
  if (withText) {
    return (
      <button type="button" className={`sn-pbtn ${saved ? "sn-pbtn--peachsoft" : "sn-pbtn--line"}`} aria-pressed={saved} onClick={toggle} disabled={pending || fixed} title={label}>
        <Bookmark strokeWidth={2} fill={saved ? "currentColor" : "none"} aria-hidden="true" />
        {saved ? "Bewaard" : "Bewaar"}
      </button>
    );
  }
  return (
    <button type="button" className="sn-save" aria-pressed={saved} onClick={toggle} disabled={pending || fixed} aria-label={label} title={label}>
      <Bookmark strokeWidth={2} fill={saved ? "currentColor" : "none"} aria-hidden="true" />
    </button>
  );
}
