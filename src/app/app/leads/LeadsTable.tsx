"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Company, Dots, SignalPill, StatusPill } from "@/components/Pieces";
import { SaveButton } from "@/components/SaveButton";
import { dayText, type LeadListItem } from "@/lib/leads-shared";
import { setLeadSaved } from "./actions";

// The leads table. Ticking new leads lets you save several at once.
export function LeadsTable({ rows, children }: { rows: LeadListItem[]; children: React.ReactNode }) {
  const router = useRouter();
  const [picked, setPicked] = useState<string[]>([]);
  const [pending, start] = useTransition();
  const canSave = picked.filter((id) => rows.find((r) => r.id === id)?.status === "new");
  const toggle = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  const all = rows.length > 0 && picked.length === rows.length;
  const saveAll = () => start(async () => { await setLeadSaved(canSave, true); setPicked([]); router.refresh(); });

  return (
    <>
      <div className="sn-tblwrap">
        <table className="sn-tbl">
          <thead>
            <tr>
              <th scope="col"><input type="checkbox" aria-label="Kies alle leads op deze pagina" checked={all} onChange={() => setPicked(all ? [] : rows.map((r) => r.id))} /></th>
              <th scope="col">Bedrijf</th>
              <th scope="col">Signaal</th>
              <th scope="col" className="hide-s">Wat Seinlo zag</th>
              <th scope="col" className="hide-s">Plaats</th>
              <th scope="col">Match</th>
              <th scope="col" className="hide-s">Gevonden</th>
              <th scope="col">Status</th>
              <th scope="col"><span className="sn-visually-hidden">Bewaren</span></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((l) => (
              <tr key={l.id} className={picked.includes(l.id) ? "on" : undefined}>
                <td><input type="checkbox" aria-label={`Kies ${l.name}`} checked={picked.includes(l.id)} onChange={() => toggle(l.id)} /></td>
                <td><Link href={`/app/leads/${l.id}`} className="sn-co"><Company type={l.signals[0]} name={l.name} sub={l.website ?? l.place} /></Link></td>
                <td>{l.signals[0] ? <SignalPill type={l.signals[0]} /> : <span className="muted">Geen</span>}</td>
                <td className="cut hide-s" title={l.reason}>{l.reason}</td>
                <td className="hide-s">{l.place || "Onbekend"}</td>
                <td><Dots score={l.score} /></td>
                <td className="hide-s muted">{dayText(l.shortlistedOn, new Date(), true)}</td>
                <td><StatusPill status={l.status} /></td>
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
              {canSave.length > 0 ? (
                <button type="button" className="sn-link" onClick={saveAll} disabled={pending}>{pending ? "Bewaren…" : "Bewaar selectie"}</button>
              ) : "Alleen nieuwe leads kun je bewaren."}
            </>
          ) : "Kies leads om er meer tegelijk te bewaren."}
        </span>
        {children}
      </div>
    </>
  );
}
