import Link from "next/link";
import { AuthHead, AuthShell } from "@/components/AuthShell";
import { createClient } from "@/lib/supabase/server";
import { SignUpForm } from "../../AuthForms";

export const metadata = { title: "Uitnodiging voor Seinlo" };

export default async function InvitePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const supabase = await createClient();
  const [{ data: invite }, { data: auth }] = await Promise.all([
    supabase.rpc("invite_info", { p_token: token }),
    supabase.auth.getUser(),
  ]);
  const agencyName: string | undefined = invite?.[0]?.agency_name;

  return (
    <AuthShell>
        {!agencyName ? (
          <>
            <AuthHead title="Deze uitnodiging werkt niet meer" sub="De link is verlopen of al gebruikt. Vraag degene die je uitnodigde om een nieuwe link." />
            <Link href="/" className="sn-pbtn sn-pbtn--line sn-pbtn--lg sn-pbtn--block">Naar de homepage</Link>
          </>
        ) : auth.user ? (
          <>
            <AuthHead title="Je bent al ingelogd" sub={`Deze uitnodiging van ${agencyName} is voor een nieuw account. Log uit en open de link opnieuw om je aan te melden.`} />
            <Link href="/app" className="sn-pbtn sn-pbtn--line sn-pbtn--lg sn-pbtn--block">Naar de app</Link>
          </>
        ) : (
          <>
            <AuthHead title="Werk mee in Seinlo" sub={`${agencyName} nodigt je uit. Maak een account en je ziet meteen dezelfde leads.`} />
            <SignUpForm plan="agency" inviteToken={token} />
          </>
        )}
    </AuthShell>
  );
}
