// Which signals fit an agency's own services. Everything Seinlo shows or writes for a lead (signals,
// pain points, messages, deal plans, proposals) only uses signals that fit.
//
// The judgement comes from AI reading the agency's services (signal_fit on the profile, see
// src/lib/ai/signal-fit.ts). Until that exists, or when the services changed since, the dictionary
// below is used; services it does not recognise count as not fitting, so a niche agency never gets
// leads about website speed just because Seinlo did not understand what it does.
// Pure code: no server imports, so it can be tested on its own.

import { readServices, type ServiceKind } from "./dictionaries";

export const SIGNAL_TYPES = ["job", "speed", "seo", "grow", "tender", "video", "social"] as const;
export type FitType = (typeof SIGNAL_TYPES)[number];
export type FitMap = Record<FitType, number>;
export type SignalFit = { services: string[]; fit: Partial<Record<FitType, number>>; reasons?: Partial<Record<FitType, string>>; madeAt: string; model?: string };

const UNKNOWN = 0.3;

// How well each signal fits each kind of agency work (0..1).
// A signal below FIT does not fit the agency's work: it is shown, but never makes a company a lead.
const RELEVANCE: Record<FitType, Record<ServiceKind, number>> = {
  speed: { web: 1, seo: 0.6, branding: 0.3, marketing: 0.3, content: 0.2, social: 0.1, communicatie: 0.1, video: 0.05 },
  seo: { seo: 1, web: 0.7, marketing: 0.6, content: 0.6, communicatie: 0.3, social: 0.2, branding: 0.1, video: 0.1 },
  job: { marketing: 1, social: 1, content: 0.8, communicatie: 0.8, seo: 0.7, video: 0.6, branding: 0.5, web: 0.4 },
  grow: { branding: 0.9, web: 0.8, marketing: 0.8, communicatie: 0.7, video: 0.7, content: 0.6, social: 0.6, seo: 0.5 },
  tender: { communicatie: 0.9, marketing: 0.8, branding: 0.8, web: 0.7, content: 0.7, video: 0.6, social: 0.5, seo: 0.4 },
  video: { video: 1, social: 0.7, content: 0.6, marketing: 0.5, branding: 0.5, communicatie: 0.4, web: 0.3, seo: 0.1 },
  social: { social: 1, content: 0.7, video: 0.7, marketing: 0.6, communicatie: 0.5, branding: 0.3, web: 0.2, seo: 0.1 },
};
export const FIT = 0.5;

// How well a signal fits the agency's work (0..1). Unknown services: below FIT.
export function serviceRelevance(type: FitType, kinds: ServiceKind[]): number {
  return kinds.length ? Math.max(...kinds.map((k) => RELEVANCE[type]?.[k] ?? 0)) : UNKNOWN;
}

const servicesKey = (s: string[]) => s.map((x) => x.trim().toLowerCase()).filter(Boolean).sort().join("|");

// Is the stored AI judgement made for the services the agency lists now?
export function fitIsCurrent(sf: unknown, services: string[]): sf is SignalFit {
  const v = sf as SignalFit | null;
  return !!v && typeof v === "object" && Array.isArray(v.services) && !!v.fit && typeof v.fit === "object" && servicesKey(v.services) === servicesKey(services);
}

export function fitMapFor(p: { services: string[]; signal_fit?: unknown }): FitMap {
  const out = {} as FitMap;
  if (fitIsCurrent(p.signal_fit, p.services)) {
    for (const t of SIGNAL_TYPES) out[t] = Number(p.signal_fit.fit[t] ?? 0);
    return out;
  }
  const kinds = readServices(p.services);
  for (const t of SIGNAL_TYPES) out[t] = serviceRelevance(t, kinds);
  return out;
}

export const fits = (map: FitMap, type: string) => (map[type as FitType] ?? 0) >= FIT;
