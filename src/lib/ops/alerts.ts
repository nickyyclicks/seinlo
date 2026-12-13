import "server-only";
import { COMPANY } from "@/lib/company";
import { sendEmail } from "@/lib/email";
import { createAdminClient } from "@/lib/supabase/admin";

// Errors are written to the database (table app_errors). The owner gets at most one e-mail per
// 30 minutes about them, so a burst of errors never floods the inbox.

const ownerEmail = () => process.env.ALERT_EMAIL || COMPANY.email;

export async function reportError(message: string, path?: string | null, digest?: string | null) {
  try {
    const db = createAdminClient();
    const since = new Date(Date.now() - 30 * 60_000).toISOString();
    const { count } = await db.from("app_errors").select("id", { count: "exact", head: true }).eq("alerted", true).gte("created_at", since);
    const { data } = await db.from("app_errors").insert({ message: message.slice(0, 2000), path: path?.slice(0, 300) ?? null, digest: digest ?? null }).select("id").single();
    if ((count ?? 0) > 0 || !data) return;
    const sent = await sendEmail({
      to: ownerEmail(),
      subject: "Seinlo: er ging iets mis",
      text: `Op ${path ?? "een pagina"} ging iets mis:\n\n${message.slice(0, 1000)}\n\nAlle meldingen staan in Supabase, tabel app_errors. Je krijgt hooguit één mail per half uur.`,
    });
    if (sent) await db.from("app_errors").update({ alerted: true }).eq("id", data.id);
  } catch (e) {
    console.error("reportError failed", (e as Error).message);
  }
}

// A one-off message to the owner (for example about the AI budget), at most once per key per day.
const sentToday = new Map<string, string>();
export async function alertOwnerOnce(key: string, subject: string, text: string) {
  const day = new Date().toISOString().slice(0, 10);
  if (sentToday.get(key) === day) return;
  sentToday.set(key, day);
  await sendEmail({ to: ownerEmail(), subject, text });
}
