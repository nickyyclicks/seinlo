"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Bell, Search } from "lucide-react";

export type Notice = { id: string; text: string; when: string; href: string };

// Search and notifications in the top bar, as in the design. Each opens a small panel;
// a click outside or Escape closes it.
export function TopTools({ notices }: { notices: Notice[] }) {
  const [open, setOpen] = useState<"search" | "bell" | null>(null);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(null); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(null); };
    document.addEventListener("mousedown", away);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", away); document.removeEventListener("keydown", esc); };
  }, [open]);
  const toggle = (w: "search" | "bell") => setOpen((o) => (o === w ? null : w));
  return (
    <div className="sn-toptools" ref={box}>
      <button type="button" className="sn-round" aria-label="Zoek een bedrijf" aria-expanded={open === "search"} onClick={() => toggle("search")}>
        <Search aria-hidden="true" />
      </button>
      <button type="button" className="sn-round" aria-label={notices.length ? `Meldingen, ${notices.length} nieuw` : "Meldingen"} aria-expanded={open === "bell"} onClick={() => toggle("bell")}>
        <Bell aria-hidden="true" />
        {notices.length > 0 && <i aria-hidden="true" />}
      </button>
      {open === "search" && (
        <form action="/app/leads" method="get" className="sn-topop" role="search">
          <label className="sn-label" htmlFor="top-q">Zoek in je leads</label>
          <input id="top-q" name="q" type="search" className="sn-input" placeholder="Naam van een bedrijf of plaats" autoFocus maxLength={80} />
          <input type="hidden" name="status" value="all" />
        </form>
      )}
      {open === "bell" && (
        <div className="sn-topop" role="region" aria-label="Meldingen">
          <p className="sn-topop__h">Meldingen</p>
          {notices.length ? (
            <ul className="sn-topop__list">
              {notices.map((n) => (
                <li key={n.id}>
                  <Link href={n.href} onClick={() => setOpen(null)}>
                    <span>{n.text}</span>
                    <span className="sn-muted">{n.when}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="sn-body-s sn-muted">Niets nieuws. Je hoort het hier als er nieuwe bedrijven zijn of iemand je websitecheck opent.</p>
          )}
        </div>
      )}
    </div>
  );
}
