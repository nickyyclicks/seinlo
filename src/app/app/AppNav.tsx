"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarDays, FileText, LayoutGrid, ListChecks, Sun, TrendingUp } from "lucide-react";
import { Logo } from "@/components/Logo";
import { TopTools, type Notice } from "./TopTools";

const ITEMS = [
  { href: "/app", label: "Vandaag", Icon: Sun },
  { href: "/app/leads", label: "Leads", Icon: ListChecks },
  { href: "/app/planning", label: "Planning", Icon: CalendarDays },
  { href: "/app/websitechecks", label: "Audits", Icon: FileText },
  { href: "/app/resultaten", label: "Resultaten", Icon: TrendingUp },
];

export type NavAgency = { name: string; initials: string; status: string; todayCount: number; choosePlan: boolean };

function useCurrent() {
  const path = usePathname();
  return (href: string) => (path === href || (href !== "/app" && path.startsWith(`${href}/`)) ? "page" : undefined);
}

// Computers: logo, the five pages as pills, then the plan status and the avatar (which opens Instellingen).
export function TopBar({ agency, notices }: { agency: NavAgency | null; notices: Notice[] }) {
  const current = useCurrent();
  return (
    <header className="sn-top">
      <Link href="/app" className="sn-top__logo" aria-label="Seinlo, naar Vandaag"><Logo /></Link>
      <nav className="sn-top__nav" aria-label="App">
        {ITEMS.map(({ href, label, Icon }) => (
          <Link key={href} href={href} className="sn-top__pill" aria-current={current(href)} title={label}>
            <Icon strokeWidth={2} aria-hidden="true" />
            <span className="l">{label}</span>
            {href === "/app" && agency && agency.todayCount > 0 && <span className="n" aria-label={`${agency.todayCount} nieuw`}>{agency.todayCount}</span>}
          </Link>
        ))}
      </nav>
      <div className="sn-top__right">
        {agency && (
          <div className={`sn-trialpill${agency.choosePlan ? "" : " sn-trialpill--plain"}`}>
            <span className="t">{agency.status}</span>
            {agency.choosePlan && <Link href="/app/abonnement">Kies abonnement</Link>}
          </div>
        )}
        {agency && <TopTools notices={notices} />}
        {agency && (
          <Link href="/app/profiel" className="sn-me" aria-label={`Instellingen van ${agency.name}`} aria-current={current("/app/profiel")}>
            {agency.initials}
          </Link>
        )}
      </div>
    </header>
  );
}

// Phones: a floating bar with four pages and Meer (Resultaten and Instellingen).
export function TabBar() {
  const current = useCurrent();
  const path = usePathname();
  const more = ["/app/meer", "/app/resultaten", "/app/profiel", "/app/abonnement"].some((p) => path.startsWith(p));
  return (
    <nav className="sn-ph__tabs" aria-label="App">
      {ITEMS.slice(0, 4).map(({ href, label, Icon }) => (
        <Link key={href} href={href} aria-current={current(href)}>
          <Icon strokeWidth={2} aria-hidden="true" />
          {label}
        </Link>
      ))}
      <Link href="/app/meer" aria-current={more ? "page" : undefined}>
        <LayoutGrid strokeWidth={2} aria-hidden="true" />
        Meer
      </Link>
    </nav>
  );
}
