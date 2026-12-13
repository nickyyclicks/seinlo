import Link from "next/link";
import { LOWEST_PRICE } from "@/lib/plans";

// Closing call to action used at the bottom of every website page.
export function CtaBlock({
  title = "Deze week nog je eerste signalen",
  link = { href: "/prijzen", label: "Bekijk de prijzen" },
}: { title?: string; link?: { href: string; label: string } }) {
  return (
    <section className="sn-wrap sn-gap-section">
      <div className="sn-glow g-mix sn-cta4">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/seinlo-mark.svg" alt="" width={56} height={56} className="sn-cta4__mark" />
        <h2 className="sn-cta4__title">{title}</h2>
        <p className="sn-cta4__sub">14 dagen gratis, daarna vanaf €{LOWEST_PRICE} per maand. Opzeggen kan altijd.</p>
        <div className="sn-cta4__actions">
          <Link href="/aanmelden" className="sn-pbtn sn-pbtn--ink sn-pbtn--lg">Probeer 14 dagen gratis</Link>
          <Link href={link.href} className="sn-pbtn sn-pbtn--line sn-pbtn--lg">{link.label}</Link>
        </div>
      </div>
    </section>
  );
}
