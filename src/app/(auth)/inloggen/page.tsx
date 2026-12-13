import { AuthHead, AuthShell } from "@/components/AuthShell";
import { GoogleButton, SignInForm } from "../AuthForms";

export const metadata = { title: "Inloggen bij Seinlo" };

export default async function SignInPage({ searchParams }: { searchParams: Promise<{ fout?: string }> }) {
  const { fout } = await searchParams;
  return (
    <AuthShell>
      <AuthHead title="Welkom terug" sub="Log in om je leads van deze week te zien." />
      <GoogleButton />
      <SignInForm notice={fout} />
    </AuthShell>
  );
}
