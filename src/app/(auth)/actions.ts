"use server";

import { siteUrl } from "@/lib/url";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { toOfferedPlanId } from "@/lib/plans";
import { originFromHeaders } from "@/lib/url";

export type FormState = { error?: string; sent?: boolean; email?: string };

const text = (fd: FormData, key: string) => String(fd.get(key) ?? "").trim();

export async function signIn(_: FormState, fd: FormData): Promise<FormState> {
  const email = text(fd, "email");
  const password = String(fd.get("password") ?? "");
  if (!email || !password) return { error: "Vul je e-mailadres en wachtwoord in.", email };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    if (error.code === "email_not_confirmed") return { error: "Bevestig eerst je e-mailadres via de link in je mail.", email };
    return { error: "Dat e-mailadres en wachtwoord horen niet bij elkaar.", email };
  }
  redirect("/app");
}

export async function signUp(_: FormState, fd: FormData): Promise<FormState> {
  const email = text(fd, "email");
  const password = String(fd.get("password") ?? "");
  const fullName = text(fd, "full_name");
  const agencyName = text(fd, "agency_name");
  const plan = toOfferedPlanId(text(fd, "plan"));
  const inviteToken = text(fd, "invite_token");

  if (!fullName || (!agencyName && !inviteToken) || !email) return { error: "Vul alle velden in.", email };
  if (password.length < 8) return { error: "Kies een wachtwoord van minstens 8 tekens.", email };

  const origin = (await headers()).get("origin") ?? (process.env.NEXT_PUBLIC_SITE_URL ? siteUrl() : "");
  const supabase = await createClient();
  if (inviteToken) {
    const { data: invite } = await supabase.rpc("invite_info", { p_token: inviteToken });
    if (!invite?.length) return { error: "Deze uitnodiging is verlopen of al gebruikt. Vraag een nieuwe link.", email };
  }
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: inviteToken ? { full_name: fullName, invite_token: inviteToken } : { full_name: fullName, agency_name: agencyName, plan },
      emailRedirectTo: `${origin}/auth/confirm`,
    },
  });
  if (error) {
    if (error.code === "user_already_exists") return { error: "Er is al een account met dit e-mailadres. Log in.", email };
    if (error.code === "weak_password") return { error: "Dit wachtwoord is te zwak. Kies een langer wachtwoord.", email };
    return { error: "Aanmelden lukte niet. Probeer het zo nog eens.", email };
  }
  if (data.session) redirect("/app");
  return { sent: true, email };
}

// "Ga verder met Google": Supabase sends the visitor to Google and back to /auth/confirm.
// A new Google user gets an agency automatically (database trigger) and lands on the welcome steps.
export async function signInWithGoogle() {
  const origin = originFromHeaders(await headers());
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${origin}/auth/confirm?via=google`, queryParams: { prompt: "select_account" } },
  });
  if (error || !data.url) redirect("/inloggen?fout=google");
  redirect(data.url);
}

// Sends the reset link. The answer is the same whether or not the address has an account,
// so nobody can use this form to find out who uses Seinlo.
export async function requestPasswordReset(_: FormState, fd: FormData): Promise<FormState> {
  const email = text(fd, "email");
  if (!email || !email.includes("@")) return { error: "Vul je e-mailadres in.", email };
  const origin = (await headers()).get("origin") ?? (process.env.NEXT_PUBLIC_SITE_URL ? siteUrl() : "");
  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${origin}/auth/confirm?next=/nieuw-wachtwoord`,
  });
  if (error?.code === "over_email_send_rate_limit" || error?.status === 429) {
    return { error: "Er zijn net te veel mails verstuurd. Probeer het over een uur nog eens.", email };
  }
  return { sent: true, email };
}

export async function setNewPassword(_: FormState, fd: FormData): Promise<FormState> {
  const password = String(fd.get("password") ?? "");
  const again = String(fd.get("password_again") ?? "");
  if (password.length < 8) return { error: "Kies een wachtwoord van minstens 8 tekens." };
  if (password !== again) return { error: "De twee wachtwoorden zijn niet hetzelfde." };
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return { error: "Je link is verlopen. Vraag een nieuwe aan via Wachtwoord vergeten." };
  const { error } = await supabase.auth.updateUser({ password });
  if (error) {
    if (error.code === "same_password") return { error: "Dit is je oude wachtwoord. Kies een nieuw wachtwoord." };
    if (error.code === "weak_password") return { error: "Dit wachtwoord is te zwak. Kies een langer wachtwoord." };
    return { error: "Opslaan lukte niet. Probeer het zo nog eens." };
  }
  redirect("/app?wachtwoord=nieuw");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}
