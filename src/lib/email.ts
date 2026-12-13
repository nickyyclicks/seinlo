import "server-only";
import { hasEnv, requireEnv } from "@/lib/env.server";

// Seinlo's own e-mails, sent with Resend (resend.com). Only Seinlo's own messages to its own users
// and to the owner, never outreach to companies: Seinlo never sends messages on behalf of agencies.
// Without RESEND_API_KEY nothing is sent and the function returns false.

const FROM = process.env.EMAIL_FROM || "Seinlo <noreply@seinlo.com>";

export async function sendEmail(input: { to: string; subject: string; text: string }): Promise<boolean> {
  if (!hasEnv("RESEND_API_KEY")) return false;
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${requireEnv("RESEND_API_KEY")}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: FROM, to: [input.to], subject: input.subject, text: input.text }),
      signal: AbortSignal.timeout(15_000),
      cache: "no-store",
    });
    if (!res.ok) console.error("resend", res.status, (await res.text()).slice(0, 200));
    return res.ok;
  } catch (e) {
    console.error("resend", (e as Error).message);
    return false;
  }
}
