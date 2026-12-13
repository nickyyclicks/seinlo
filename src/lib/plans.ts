// Plan limits. Billing (Mollie) is wired in a later phase. null means unlimited (fair use).
export type PlanId = "start" | "freelancer" | "agency";

export type PlanLimits = {
  users: number;
  leadsPerSearch: number;
  trackedCompanies: number;
  auditsPerMonth: number | null;
  aiMessagesPerMonth: number | null;
  dealPlansPerMonth: number | null;
  tenders: boolean;
};

export const PLANS: { id: PlanId; name: string; monthly: number; yearly: number; highlight: boolean; limits: PlanLimits; features: string[] }[] = [
  {
    id: "start",
    name: "Start",
    monthly: 7,
    yearly: 70,
    highlight: false,
    limits: { users: 1, leadsPerSearch: 5, trackedCompanies: 10, auditsPerMonth: 5, aiMessagesPerMonth: 10, dealPlansPerMonth: 3, tenders: false },
    features: ["Elke week tot 5 nieuwe bedrijven", "3 stappenplannen per maand", "5 audits en voorstellen per maand", "Heel Nederland of je eigen regio"],
  },
  {
    id: "freelancer",
    name: "Freelancer",
    monthly: 24,
    yearly: 240,
    highlight: true,
    limits: { users: 1, leadsPerSearch: 10, trackedCompanies: 50, auditsPerMonth: 20, aiMessagesPerMonth: 50, dealPlansPerMonth: 20, tenders: false },
    features: ["Elke week tot 10 nieuwe bedrijven", "20 stappenplannen per maand", "20 audits en voorstellen per maand", "Heel Nederland of je eigen regio"],
  },
  {
    id: "agency",
    name: "Bureau",
    monthly: 64,
    yearly: 640,
    highlight: false,
    limits: { users: 5, leadsPerSearch: 15, trackedCompanies: 500, auditsPerMonth: null, aiMessagesPerMonth: null, dealPlansPerMonth: null, tenders: true },
    features: ["Elke week tot 15 nieuwe bedrijven, 5 gebruikers", "Stappenplannen zonder limiet", "Voorstellen en berichten zonder limiet", "Heel Nederland en aanbestedingen"],
  },
];

export const TRIAL_DAYS = 14;
export const LOWEST_PRICE = Math.min(...PLANS.map((p) => p.monthly));

export const planById = (id: PlanId) => PLANS.find((p) => p.id === id)!;

// Turns whatever a form or link sends into a known plan; anything else becomes Freelancer.
export const toPlanId = (v: unknown): PlanId => (v === "start" || v === "agency" ? v : "freelancer");

// The limits that apply to an agency right now. During the trial the chosen plan applies, but never more
// than Freelancer for the things that cost AI money: a trial on Bureau tries Freelancer's numbers.
// Test accounts get the plan they picked, so every plan can be tried (test report 13 December 2026).
export function limitsFor(agency: { plan: "trial" | PlanId; chosen_plan: PlanId; is_tester?: boolean | null }): PlanLimits {
  if (agency.plan !== "trial") return planById(agency.plan).limits;
  if (agency.is_tester) return planById(toPlanId(agency.chosen_plan)).limits;
  return planById(agency.chosen_plan === "start" ? "start" : "freelancer").limits;
}
