"use client";

import { useEffect, useState } from "react";

export type LeadTab = { id: string; label: string; content: React.ReactNode };

// Tabs inside the lead page. The address can open one directly: /app/leads/…#bericht
export function LeadTabs({ tabs }: { tabs: LeadTab[] }) {
  const [current, setCurrent] = useState(tabs[0]?.id);
  useEffect(() => {
    const pick = () => { const h = window.location.hash.slice(1); if (tabs.some((t) => t.id === h)) setCurrent(h); };
    pick();
    window.addEventListener("hashchange", pick);
    return () => window.removeEventListener("hashchange", pick);
  }, [tabs]);
  const choose = (id: string) => { setCurrent(id); history.replaceState(null, "", `#${id}`); };
  return (
    <section className="sn-bx" aria-label="Over deze lead">
      <div className="sn-bx__head">
        <h2 className="sn-bx__title">{tabs.find((t) => t.id === current)?.label}</h2>
        <div className="sn-segs" role="tablist" aria-label="Onderdelen">
          {tabs.map((t) => (
            <button key={t.id} type="button" role="tab" id={`tab-${t.id}`} aria-controls={`panel-${t.id}`} aria-selected={current === t.id} onClick={() => choose(t.id)}>
              {t.label}
            </button>
          ))}
        </div>
      </div>
      {tabs.map((t) => (
        <div key={t.id} role="tabpanel" id={`panel-${t.id}`} aria-labelledby={`tab-${t.id}`} hidden={current !== t.id} className="sn-tabpanel">
          {t.content}
        </div>
      ))}
    </section>
  );
}
