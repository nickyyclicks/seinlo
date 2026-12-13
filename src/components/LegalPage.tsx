import { COMPANY, KOR, filled } from "@/lib/company";

// Layout for the legal pages: a readable column of numbered articles.
export type LegalSection = { title: string; body: React.ReactNode[] };

export function LegalPage({ title, lead, updated, sections }: { title: string; lead: string; updated: string; sections: LegalSection[] }) {
  return (
    <div className="sn-wrap">
      <header className="sn-pagehead">
        <h1 className="sn-display-xl">{title}</h1>
        <p className="sn-pagehead__lead">{lead}</p>
        <p className="sn-body-s sn-muted">Laatst bijgewerkt op {updated}.</p>
      </header>
      <div className="sn-legal4">
        <nav className="sn-bx sn-legal4__toc" aria-label="Inhoud">
          <p className="sn-lab">Inhoud</p>
          <ol>{sections.map((s, i) => <li key={s.title}><a href={`#artikel-${i + 1}`}>{s.title}</a></li>)}</ol>
        </nav>
      <div className="sn-legal sn-bx">
        {sections.map((s, i) => (
          <section key={s.title} id={`artikel-${i + 1}`} className="sn-stack sn-stack--s">
            <h2 className="sn-heading">{i + 1}. {s.title}</h2>
            {s.body.map((b, j) => (typeof b === "string" ? <p key={j} className="sn-body">{b}</p> : <div key={j}>{b}</div>))}
          </section>
        ))}
      </div>
      </div>
    </div>
  );
}

// Seinlo's company details as one block, used at the top and bottom of the legal pages.
export function CompanyBlock() {
  return (
    <p className="sn-body">
      {COMPANY.brand} is een handelsnaam van {filled(COMPANY.legalName)}, {filled(COMPANY.address)}, {filled(COMPANY.postcode)} {filled(COMPANY.city)}.
      KVK-nummer {filled(COMPANY.kvk)}{!KOR && <>, btw-nummer {filled(COMPANY.vat)}</>}. E-mail: {filled(COMPANY.email)}.
    </p>
  );
}
