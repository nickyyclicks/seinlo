import Link from "next/link";
import { notFound } from "next/navigation";
import { getSession } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";
import { euroText } from "@/lib/billing";
import { filled } from "@/lib/company";
import { PrintButton } from "./PrintButton";

export const metadata = { title: "Factuur | Seinlo" };

type Details = {
  date: string; line: string; vat_rate: number; amount_excl_cents: number; vat_cents: number; amount_cents: number;
  seller: { legalName: string; address: string; postcode: string; city: string; kvk: string; vat: string; email: string; brand: string };
  buyer: { name: string; address: string | null; postcode: string | null; city: string | null; vat: string | null };
};

const longDate = (iso: string) =>
  new Intl.DateTimeFormat("nl-NL", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Amsterdam" }).format(new Date(iso));

export default async function InvoicePage({ params }: { params: Promise<{ id: string }> }) {
  const { agency, role } = await getSession();
  if (!agency || role !== "owner") notFound();
  const { id } = await params;
  const supabase = await createClient();
  const { data } = await supabase.from("payments").select("invoice_number, invoice_details").eq("id", id).maybeSingle();
  if (!data?.invoice_number || !data.invoice_details) notFound();
  const d = data.invoice_details as Details;
  const s = d.seller;
  return (
    <article className="sn-stack">
      <div className="sn-inline sn-noprint">
        <Link href="/app/abonnement" className="sn-btn sn-btn--ghost sn-btn--small">Terug naar Abonnement</Link>
        <PrintButton />
      </div>
      <div className="sn-card sn-stack">
        <div className="sn-stack sn-stack--s">
          <h1 className="sn-display-l">Factuur {data.invoice_number}</h1>
          <p className="sn-body">Datum: {longDate(d.date)}</p>
        </div>
        <div className="sn-split sn-split--top">
          <div className="sn-stack sn-stack--s">
            <h2 className="sn-label">Van</h2>
            <p className="sn-body">
              {filled(s.legalName || s.brand)}<br />{filled(s.address)}<br />{filled(s.postcode)} {filled(s.city)}<br />
              KVK {filled(s.kvk)}<br />{d.vat_rate > 0 && <>Btw {filled(s.vat)}<br /></>}{filled(s.email)}
            </p>
          </div>
          <div className="sn-stack sn-stack--s">
            <h2 className="sn-label">Aan</h2>
            <p className="sn-body">
              {d.buyer.name}<br />{d.buyer.address}<br />{d.buyer.postcode} {d.buyer.city}
              {d.vat_rate > 0 && d.buyer.vat && <><br />Btw {d.buyer.vat}</>}
            </p>
          </div>
        </div>
        <div className="sn-table-wrap">
          <table className="sn-table">
            <thead><tr><th scope="col">Omschrijving</th><th scope="col">Bedrag</th></tr></thead>
            <tbody>
              <tr><td>{d.line}</td><td>{euroText(d.amount_excl_cents)}</td></tr>
              {d.vat_rate > 0 && <tr><td>Btw {Math.round(d.vat_rate * 100)}%</td><td>{euroText(d.vat_cents)}</td></tr>}
              <tr><th scope="row">Totaal</th><th>{euroText(d.amount_cents)}</th></tr>
            </tbody>
          </table>
        </div>
        {d.vat_rate === 0 && <p className="sn-body">Geen btw: vrijgesteld op grond van de kleineondernemersregeling (KOR).</p>}
        <p className="sn-body-s sn-muted">Betaald via Mollie op {longDate(d.date)}. Je hoeft niets meer te doen.</p>
      </div>
    </article>
  );
}
