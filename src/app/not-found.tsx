import Link from "next/link";

export const metadata = { title: "Pagina niet gevonden | Seinlo" };

// Dutch 404 page instead of Next.js's English one (test report 13 December 2026).
export default function NotFound() {
  return (
    <main className="sn-wrap" style={{ paddingBlock: "var(--space-8)" }}>
      <section className="sn-card sn-empty">
        <h1 className="sn-empty__title">Deze pagina bestaat niet</h1>
        <p className="sn-empty__text">Misschien is het adres verkeerd getypt, of is de pagina verplaatst.</p>
        <div className="sn-hz">
          <Link href="/" className="sn-pbtn sn-pbtn--ink">Naar de homepage</Link>
          <Link href="/help" className="sn-pbtn sn-pbtn--line">Naar Help</Link>
        </div>
      </section>
    </main>
  );
}
