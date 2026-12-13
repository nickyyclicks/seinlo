import { AuthHead, AuthShell } from "@/components/AuthShell";
import { ResetRequestForm } from "../AuthForms";

export const metadata = { title: "Wachtwoord vergeten | Seinlo" };

export default async function ForgotPasswordPage({ searchParams }: { searchParams: Promise<{ fout?: string }> }) {
  const { fout } = await searchParams;
  return (
    <AuthShell>
      <AuthHead title="Wachtwoord vergeten" sub="Vul je e-mailadres in. Je krijgt een link waarmee je een nieuw wachtwoord kiest." />
      <ResetRequestForm notice={fout} />
    </AuthShell>
  );
}
