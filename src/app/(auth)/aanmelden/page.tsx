import Link from "next/link";
import { Logo } from "@/components/Logo";
import { PLANS, planById, toPlanId } from "@/lib/plans";
import { SignUpForm } from "../AuthForms";

export const metadata = { title: "Probeer Seinlo 14 dagen gratis" };

export default async function SignUpPage({ searchParams }: { searchParams: Promise<{ plan?: string }> }) {
  const chosen = toPlanId((await searchParams).plan);
  const others = PLANS.filter((p) => p.id !== chosen);
  return (
    <main className="sn-auth">
      <div className="sn-auth__card">
        <Link href="/" aria-label="Seinlo, naar de homepage"><Logo /></Link>
        <div className="sn-stack sn-stack--s">
          <h1 className="sn-display-l">Probeer Seinlo 14 dagen gratis</h1>
          <p className="sn-body sn-muted">
            Je probeert {planById(chosen).name} (€ {planById(chosen).monthly} per maand na de proefperiode). Liever{" "}
            {others.map((p, i) => (
              <span key={p.id}>{i > 0 && " of "}<Link href={`/aanmelden?plan=${p.id}`}>{p.name}</Link></span>
            ))}?
          </p>
        </div>
        <SignUpForm plan={chosen} />
      </div>
    </main>
  );
}
