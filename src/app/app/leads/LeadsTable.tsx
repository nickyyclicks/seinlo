"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Company, Dots, SignalPill, StatusPill } from "@/components/Pieces";
import { SaveButton } from "@/components/SaveButton";
import { dayText, type LeadListItem } from "@/lib/leads-shared";
import { deleteLeads, setLeadSaved } from "./actions";
import { toast } from "@/components/Feedback";

// The leads table. Ticking leads lets you save several new ones at once, or delete leads you do not want.
export function LeadsTable({ rows, children }: { rows: LeadListItem[]; children: React.ReactNode }) {
  const router = useRouter();
  const [picked, setPicked] = useState<string[]>([]);
  const [pending, start] = useTransition();
  const canSave = picked.filter((id) => rows.find((r) => r.id === id)?.status === "new");
  const toggle = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  const all = rows.length > 0 && picked.length === rows.length;
  const saveAll = () => start(async () => {
    const r = await setLeadSaved(canSave, true);
    toast(r.ok ? `${canSave.length} ${canSave.length === 1 ? "lead" : "leads"} bewaard.` : r.message, r.ok ? "ok" : "error");
    setPicked([]); router.refresh();
  });
  const removeAll = () => {
    const n = picked.length;
    if (!window.confirm(`${n} ${n === 1 ? "lead" : "leads"} verwijderen? Berichten, stappenplannen en taken van deze leads gaan ook weg. Seinlo stelt deze bedrijven daarna niet meer voor.`)) return;
    start(async () => {
      const r = await deleteLeads(picked);
      toast(r.ok ? `${n} ${n === 1 ? "lead" : "leads"} verwijderd.` : r.message, r.ok ? "ok" : "error");
      setPicked([]); router.refresh();
    });
  };

  return (
    <>
      <div className="sn-tblwrap">
        <table className="sn-tbl">
          <thead>
            <tr>
              <th scope="col"><input type="checkbox" aria-label="Kies alle leads op deze pagina" checked={all} onChange={() => setPicked(all ? [] : rows.map((r) => r.id))} /></th>
              <th scope="col">Bedrijf</th>
              <th scope="col" className="hide-s hide-m">Signaal</th>
              <th scope="col" className="hide-s">Wat Seinlo zag</th>
              <th scope="col" className="hide-s">Plaats</th>
              <th scope="col">Match</th>
              <th scope="col" className="hide-s">Gevonden</th>
              <th scope="col" className="hide-s">Status</th>
              <th scope="col"><span className="sn-visually-hidden">Bewaren</span></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((l) => (
              <tr key={l.id} className={picked.includes(l.id) ? "on" : undefined}>
                <td><input type="checkbox" aria-label={`Kies ${l.name}`} checked={picked.includes(l.id)} onChange={() => toggle(l.id)} /></td>
                <td><Link href={`/app/leads/${l.id}`} className="sn-co"><Company type={l.signals[0]} name={l.name} sub={l.website ?? l.place} /></Link></td>
                <td className="hide-s hide-m">{l.signals[0] ? <SignalPill type={l.signals[0]} /> : <span className="muted">Past bij je profiel</span>}</td>
                <td className="cut hide-s" title={l.reason}>{l.reason}</td>
                <td className="hide-s">{l.place || "Onbekend"}</td>
                <td><Dots score={l.score} /></td>
                <td className="hide-s muted">{dayText(l.shortlistedOn, new Date(), true)}</td>
                <td className="hide-s"><StatusPill status={l.status} /></td>
                <td className="act"><SaveButton key={`${l.id}-${l.status}`} leadId={l.id} status={l.status} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="sn-foot">
        <span>
          {picked.length > 0 ? (
            <>
              {picked.length} geselecteerd.{" "}
              {canSave.length > 0 && <><button type="button" className="sn-link" onClick={saveAll} disabled={pending}>Bewaar selectie</button>{" of "}</>}
              <button type="button" className="sn-link" onClick={removeAll} disabled={pending}>{pending ? "Bezig…" : "Verwijder selectie"}</button>
            </>
          ) : "Kies leads om er meer tegelijk te bewaren of te verwijderen."}
        </span>
        {children}
      </div>
    </>
  );
}
