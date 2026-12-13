import Link from "next/link";

export const metadata = { title: "Account verwijderd | Seinlo", robots: { index: false } };

export default function AccountDeletedPage() {
  return (
    <div className="sn-wrap">
      <header className="sn-pagehead">
        <h1 className="sn-display-xl">Je account is verwijderd.</h1>
        <p className="sn-pagehead__lead">Je gegevens zijn gewist en er wordt niets meer afgeschreven. Bedankt dat je Seinlo hebt geprobeerd.</p>
        <p><Link href="/" className="sn-btn sn-btn--secondary">Naar de homepage</Link></p>
      </header>
    </div>
  );
}
