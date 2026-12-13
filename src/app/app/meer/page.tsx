import Link from "next/link";
import { ChevronRight, CreditCard, Settings, TrendingUp } from "lucide-react";
import { getSession } from "@/lib/session";

export const metadata = { title: "Meer | Seinlo" };

// Phones only reach this page from the tab bar: the pages that do not fit in it.
export default async function MorePage() {
  const { role } = await getSession();
  const items = [
    { href: "/app/resultaten", label: "Resultaten", sub: "Wat Seinlo je opleverde", Icon: TrendingUp },
    { href: "/app/profiel", label: "Instellingen", sub: "Je bureau, diensten en zoekgebied", Icon: Settings },
    ...(role === "owner" ? [{ href: "/app/abonnement", label: "Abonnement", sub: "Je plan, betalingen en facturen", Icon: CreditCard }] : []),
  ];
  return (
    <>
      <div className="sn-head"><div><h1 className="sn-h1">Meer</h1></div></div>
      <nav className="sn-plist" aria-label="Meer">
        {items.map(({ href, label, sub, Icon }) => (
          <Link key={href} href={href} className="sn-li" style={{ color: "inherit", textDecoration: "none" }}>
            <span className="sn-tile" aria-hidden="true"><Icon size={18} strokeWidth={2} /></span>
            <span className="sn-li__m"><b>{label}</b><span>{sub}</span></span>
            <ChevronRight size={18} aria-hidden="true" />
          </Link>
        ))}
      </nav>
    </>
  );
}
