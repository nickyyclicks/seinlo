// Who may use Seinlo right now. Pure, so it can be tested without a database.
// - Test accounts always.
// - During the free trial, until trial_ends_at.
// - With a paid plan, until paid_until plus a few days of grace (a direct debit can take days).
// When access ends, people can still see their leads and choose a plan, but the parts that
// cost money (searching, AI messages, deal plans, audits, profiles) stop.
export const GRACE_DAYS = 3;

export type AccessAgency = {
  plan: string;
  trial_ends_at: string;
  paid_until?: string | null;
  is_tester?: boolean | null;
};

export type Access = { active: boolean; reason: "tester" | "trial" | "paid" | "trial_over" | "unpaid" };

export function accessFor(a: AccessAgency, now: number = Date.now()): Access {
  if (a.is_tester) return { active: true, reason: "tester" };
  if (a.plan === "trial") {
    return new Date(a.trial_ends_at).getTime() > now ? { active: true, reason: "trial" } : { active: false, reason: "trial_over" };
  }
  // A plan set by hand, without a payment, keeps working.
  if (!a.paid_until) return { active: true, reason: "paid" };
  const until = new Date(a.paid_until).getTime() + GRACE_DAYS * 86_400_000;
  return until > now ? { active: true, reason: "paid" } : { active: false, reason: "unpaid" };
}

export const LOCKED_MESSAGE = "Je proefperiode of abonnement is afgelopen. Kies een abonnement om verder te gaan.";

// Pages that stay open when access has ended.
export const OPEN_WHEN_LOCKED = ["/app/abonnement", "/app/profiel"];
