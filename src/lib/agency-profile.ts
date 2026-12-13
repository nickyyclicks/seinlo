// The agency profile: what the agency offers, to whom and where.
// It is saved during onboarding and is the input for lead discovery and AI scoring later on.

export const PROVINCES = [
  "Groningen", "Friesland", "Drenthe", "Overijssel", "Flevoland", "Gelderland",
  "Utrecht", "Noord-Holland", "Zuid-Holland", "Zeeland", "Noord-Brabant", "Limburg",
] as const;
export type Province = (typeof PROVINCES)[number];

export const COMPANY_SIZES = [
  { id: "zzp", label: "Zzp'ers", hint: "1 persoon" },
  { id: "klein", label: "Kleine bedrijven", hint: "2 tot 9 mensen" },
  { id: "mkb", label: "Mkb", hint: "10 tot 49 mensen" },
  { id: "middel", label: "Middelgroot", hint: "50 tot 249 mensen" },
  { id: "groot", label: "Groot", hint: "250 of meer" },
] as const;
export const SIZE_IDS = ["zzp", "klein", "mkb", "middel", "groot"] as const;
export type CompanySize = (typeof SIZE_IDS)[number];

export type ProfileInput = {
  website: string;
  services: string[];
  target_audience: string;
  positioning: string;
  tone: string;
  default_formality: "je" | "u";
  ideal_clients: string;
  // "Welke problemen los je voor klanten op?": the search looks for companies with these problems.
  problems_solved: string;
  ideal_sectors: string[];
  // Only companies from ideal_sectors become leads (a restaurant agency gets only restaurants).
  sectors_only: boolean;
  // The kinds of businesses that buy the agency's services, e.g. "trouwlocaties" for a photographer.
  buyer_types: string[];
  ideal_sizes: CompanySize[];
  provinces: Province[];
  whole_country: boolean;
  analysis_id: string | null;
};
// signal_fit: which signals fit the agency's services, judged by AI (see src/lib/scoring/fit.ts).
export type AgencyProfile = ProfileInput & { onboarded_at: string | null; signal_fit: unknown };

export const PROFILE_COLUMNS =
  "website, services, target_audience, positioning, tone, default_formality, ideal_clients, problems_solved, ideal_sectors, sectors_only, buyer_types, ideal_sizes, provinces, whole_country, analysis_id, onboarded_at, signal_fit";

export function emptyProfile(): AgencyProfile {
  return {
    website: "", services: [], target_audience: "", positioning: "", tone: "", default_formality: "je",
    ideal_clients: "", problems_solved: "", ideal_sectors: [], sectors_only: false, buyer_types: [], ideal_sizes: [], provinces: [], whole_country: false,
    analysis_id: null, onboarded_at: null, signal_fit: null,
  };
}

// Turns a database row into a profile with no empty values.
export function profileFromRow(row: Record<string, unknown> | null): AgencyProfile {
  const base = emptyProfile();
  if (!row) return base;
  const out = { ...base } as Record<string, unknown>;
  for (const key of Object.keys(base)) if (row[key] !== null && row[key] !== undefined) out[key] = row[key];
  return out as AgencyProfile;
}

// The regions to search in: every province when the agency works nationwide.
export function searchProvinces(p: Pick<AgencyProfile, "provinces" | "whole_country">): Province[] {
  return p.whole_country ? [...PROVINCES] : (p.provinces as Province[]);
}

// A short, plain description of the agency for AI prompts (lead scoring and first messages).
// Only facts the agency itself confirmed in onboarding.
export function profileForPrompt(p: AgencyProfile, agencyName: string): string {
  const sizes = COMPANY_SIZES.filter((s) => p.ideal_sizes.includes(s.id)).map((s) => `${s.label} (${s.hint})`);
  const lines = [
    `Bureau: ${agencyName}${p.website ? ` (${p.website})` : ""}`,
    `Diensten: ${p.services.join(", ")}`,
    `Doelgroep: ${p.target_audience}`,
    p.positioning && `Positionering: ${p.positioning}`,
    p.tone && `Tone of voice: ${p.tone} (spreekt klanten aan met "${p.default_formality}")`,
    p.ideal_clients && `Ideale klant: ${p.ideal_clients}`,
    p.problems_solved && `Problemen die het bureau oplost: ${p.problems_solved}`,
    p.buyer_types.length > 0 && `Soorten klanten (bedrijven die deze diensten kopen): ${p.buyer_types.join(", ")}`,
    p.ideal_sectors.length > 0 && `Sectoren: ${p.ideal_sectors.join(", ")}${p.sectors_only ? " (alleen deze sectoren)" : ""}`,
    sizes.length > 0 && `Bedrijfsgrootte: ${sizes.join(", ")}`,
    `Werkgebied: ${p.whole_country ? "heel Nederland" : p.provinces.join(", ")}`,
  ];
  return lines.filter(Boolean).join("\n");
}
