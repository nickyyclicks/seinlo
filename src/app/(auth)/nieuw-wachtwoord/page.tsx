import { redirect } from "next/navigation";
import { AuthHead, AuthShell } from "@/components/AuthShell";
import { createClient } from "@/lib/supabase/server";
import { NewPasswordForm } from "../AuthForms";

export const metadata = { title: "Nieuw wachtwoord | Seinlo" };
export const dynamic = "force-dynamic";

// Reached from the link in the reset e-mail, which logs the person in first.
export default async function NewPasswordPage() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect("/wachtwoord-vergeten?fout=link");
  return (
    <AuthShell>
      <AuthHead title="Kies een nieuw wachtwoord" sub={`Voor ${data.user.email}.`} />
      <NewPasswordForm />
    </AuthShell>
  );
}
