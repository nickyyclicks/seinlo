// Plan limits. null means unlimited (fair use).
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

type Plan = { id: PlanId; name: string; monthly: number; yearly: number; highlight: boolean; limits: PlanLimits; features: string[] };

// Every plan Seinlo knows, including Start (€ 7), which is no longer offered since 20 December 2026.
// It stays here so an agency that ever had it keeps working; the database keeps the value too.
const ALL_PLANS: Plan[] = [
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
    monthly: 29,
    yearly: 290,
    highlight: true,
    limits: { users: 1, leadsPerSearch: 10, trackedCompanies: 50, auditsPerMonth: 20, aiMessagesPerMonth: 50, dealPlansPerMonth: 20, tenders: false },
    features: ["Elke week tot 10 nieuwe bedrijven", "50 eerste berichten, klaar om te versturen", "20 stappenplannen, audits en voorstellen per maand", "Heel Nederland of je eigen regio"],
  },
  {
    id: "agency",
    name: "Bureau",
    monthly: 79,
    yearly: 790,
    highlight: false,
    limits: { users: 5, leadsPerSearch: 15, trackedCompanies: 500, auditsPerMonth: null, aiMessagesPerMonth: null, dealPlansPerMonth: null, tenders: true },
    features: ["Elke week tot 15 nieuwe bedrijven, 5 gebruikers", "Berichten, stappenplannen en voorstellen zonder limiet", "Aanbestedingen uit TenderNed", "Heel Nederland of je eigen regio"],
  },
];

// The plans on sale: Freelancer and Bureau.
export const PLANS: Plan[] = ALL_PLANS.filter((p) => p.id !== "start");

export const TRIAL_DAYS = 14;
export const LOWEST_PRICE = Math.min(...PLANS.map((p) => p.monthly));

export const planById = (id: PlanId) => ALL_PLANS.find((p) => p.id === id)!;

// Turns a stored plan (a payment, an agency) into a known plan; anything else becomes Freelancer.
export const toPlanId = (v: unknown): PlanId => (v === "start" || v === "agency" ? v : "freelancer");

// Turns what a form or link sends into a plan that is on sale: Start, or anything else, becomes Freelancer.
export const toOfferedPlanId = (v: unknown): PlanId => (v === "agency" ? "agency" : "freelancer");

// The limits that apply to an agency right now. During the trial the chosen plan applies, but never more
// than Freelancer for the things that cost AI money: a trial on Bureau tries Freelancer's numbers.
// Test accounts get the plan they picked, so every plan can be tried (test report 13 December 2026).
export function limitsFor(agency: { plan: "trial" | PlanId; chosen_plan: PlanId; is_tester?: boolean | null }): PlanLimits {
  if (agency.plan !== "trial") return planById(agency.plan).limits;
  if (agency.is_tester) return planById(toPlanId(agency.chosen_plan)).limits;
  return planById(agency.chosen_plan === "start" ? "start" : "freelancer").limits;
}
