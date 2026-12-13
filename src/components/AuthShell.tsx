import Link from "next/link";
import { Logo } from "@/components/Logo";
import { Shape } from "@/components/Pieces";

const SIGNALS = [
  { type: "video", label: "Geen video", text: "Een website zonder video, terwijl concurrenten die wel hebben." },
  { type: "job", label: "Vacature", text: "Ze zoeken een marketeer en kunnen hulp van buiten gebruiken." },
  { type: "speed", label: "Trage site", text: "De website laadt traag op een telefoon." },
  { type: "grow", label: "Groei", text: "Een nieuwe vestiging, nieuwe diensten of een groeiend team." },
] as const;

// The login and sign-up pages: the form on the left, a gradient panel on the right that says what
// Seinlo does. The panel shows the kinds of signals, never made-up companies or scores.
export function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="sn-auth2">
      <div className="sn-auth2__side">
        <Link href="/" aria-label="Seinlo, naar de homepage"><Logo height={30} /></Link>
        <main className="sn-auth2__form">{children}</main>
        <p className="sn-auth2__foot">© {new Date().getFullYear()} Seinlo, Groningen</p>
      </div>
      <aside className="sn-auth2__panel sn-glow g-mix" aria-label="Wat Seinlo doet">
        <div className="sn-auth2__pitch">
          <p className="sn-auth2__big">Elke week een lijst bedrijven die jou nu nodig hebben.</p>
          <p className="sn-auth2__sub">Seinlo leest websites en vacatures, en vertelt je waarom het nu het moment is.</p>
        </div>
        <div className="sn-auth2__demo">
          <ul className="sn-auth2__pills" aria-hidden="true">
            {SIGNALS.map((s) => <li key={s.type} className={`sn-sig sn-sig--${s.type}`}><Shape type={s.type} />{s.label}</li>)}
          </ul>
          <ul className="sn-auth2__card">
            {SIGNALS.map((s) => (
              <li key={s.type}>
                <span className={`sn-tile sn-tile--${s.type}`} aria-hidden="true"><Shape type={s.type} /></span>
                <span><b>{s.label}</b><small>{s.text}</small></span>
              </li>
            ))}
          </ul>
        </div>
      </aside>
    </div>
  );
}

export function AuthHead({ title, sub }: { title: string; sub?: React.ReactNode }) {
  return (
    <div className="sn-auth2__head">
      <h1 className="sn-h1">{title}</h1>
      {sub && <p className="sn-sub">{sub}</p>}
    </div>
  );
}
