import Link from "next/link";
import { AuthHead, AuthShell } from "@/components/AuthShell";
import { PLANS, planById, toOfferedPlanId } from "@/lib/plans";
import { GoogleButton, SignUpForm } from "../AuthForms";

export const metadata = { title: "Probeer Seinlo 14 dagen gratis" };

export default async function SignUpPage({ searchParams }: { searchParams: Promise<{ plan?: string }> }) {
  const chosen = toOfferedPlanId((await searchParams).plan);
  const others = PLANS.filter((p) => p.id !== chosen);
  return (
    <AuthShell>
      <AuthHead
        title="Probeer Seinlo 14 dagen gratis"
        sub={<>Je probeert {planById(chosen).name} (€{planById(chosen).monthly} per maand na de proefperiode). Liever{" "}
          {others.map((p, i) => <span key={p.id}>{i > 0 && " of "}<Link className="sn-auth2__link" href={`/aanmelden?plan=${p.id}`}>{p.name}</Link></span>)}?</>}
      />
      <GoogleButton note={<>Met Google ga je akkoord met de <Link href="/voorwaarden">voorwaarden</Link> en de <Link href="/verwerkersovereenkomst">verwerkersovereenkomst</Link>.</>} />
      <SignUpForm plan={chosen} />
    </AuthShell>
  );
}
