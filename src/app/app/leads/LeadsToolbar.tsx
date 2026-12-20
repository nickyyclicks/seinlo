"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { SIGNAL_LABELS, type SignalType } from "@/components/SignalBadge";
import { SORTS, filterHref, type LeadFilters } from "@/lib/leads-shared";

// No "tender": TenderNed is not built yet, so no lead can have that signal.
const SIGNALS: SignalType[] = ["video", "grow", "seo", "job", "speed", "social"];

// Search, signal and place filters, and sort. The list updates while you type.
export function LeadsToolbar({ filters, team, places }: { filters: LeadFilters; team: boolean; places: string[] }) {
  const router = useRouter();
  const [q, setQ] = useState(filters.q);
  const [pending, start] = useTransition();
  const first = useRef(true);
  const go = (change: Partial<LeadFilters>) => start(() => router.replace(filterHref("/app/leads", filters, change), { scroll: false }));

  useEffect(() => {
    if (first.current) { first.current = false; return; }
    const t = setTimeout(() => { if (q.trim() !== filters.q) go({ q: q.trim() }); }, 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  return (
    <form className="sn-tool sn-tool--wrap" role="search" onSubmit={(e) => { e.preventDefault(); go({ q: q.trim() }); }} aria-busy={pending}>
      <label className="sn-fld sn-fld--search">
        <Search aria-hidden="true" />
        <span className="sn-visually-hidden">Zoek een bedrijf</span>
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Zoek een bedrijf" maxLength={80} />
      </label>
      <label className="sn-fld">
        Signaal
        <select value={filters.signal} onChange={(e) => go({ signal: e.target.value as LeadFilters["signal"] })}>
          <option value="all">Alle</option>
          {SIGNALS.map((s) => <option key={s} value={s}>{SIGNAL_LABELS[s]}</option>)}
        </select>
      </label>
      {places.length > 1 && (
        <label className="sn-fld">
          Plaats
          <select value={filters.place} onChange={(e) => go({ place: e.target.value })}>
            <option value="">Alle</option>
            {places.map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
        </label>
      )}
      <label className="sn-fld">
        <span className="sn-visually-hidden">Sorteren</span>
        <select value={filters.sort} onChange={(e) => go({ sort: e.target.value as LeadFilters["sort"] })}>
          {Object.entries(SORTS).map(([k, label]) => <option key={k} value={k}>{label}</option>)}
        </select>
      </label>
      {team && (
        <button type="button" className="sn-fld" aria-pressed={filters.mine} onClick={() => go({ mine: !filters.mine })}>
          {filters.mine ? <b>Opgepakt door mij</b> : "Opgepakt door mij"}
        </button>
      )}
    </form>
  );
}
