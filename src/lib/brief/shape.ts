// The company brief: what a company's own website says about it, in a few short parts, each with the
// page it comes from. Pure code (no server imports), so it can be tested on its own.

export const BRIEF_PARTS = [
  { key: "profiel", label: "Wat ze doen" },
  { key: "positionering", label: "Positionering" },
  { key: "doelgroep", label: "Doelgroep" },
  { key: "markt", label: "Markt en werkgebied" },
  { key: "merkstem", label: "Merkstem" },
  { key: "marketing", label: "Marketing nu" },
] as const;

export type BriefKey = (typeof BRIEF_PARTS)[number]["key"];
export type BriefPart = { text: string; url: string };
export type Brief = Partial<Record<BriefKey, BriefPart>> & { keywords?: { words: string[]; url: string } };

// What the AI returns before cleaning: every part may be missing or empty.
export type RawBrief = Partial<Record<BriefKey, { tekst?: string | null; bron?: string | null } | null>> & {
  trefwoorden?: { woorden?: string[] | null; bron?: string | null } | null;
};

const clean = (s: string, max: number) => s.replace(/\s+/g, " ").trim().slice(0, max);
const VAGUE = /^(onbekend|niet bekend|geen informatie|n\.?v\.?t\.?|niet duidelijk|-)\.?$/i;

// Keeps only parts that say something and point to a page Seinlo really read; anything else is left out
// (an unknown part is not shown at all).
export function cleanBrief(raw: RawBrief | null | undefined, pageUrls: string[]): Brief {
  const read = new Set(pageUrls);
  const out: Brief = {};
  if (!raw) return out;
  for (const { key } of BRIEF_PARTS) {
    const p = raw[key];
    const text = clean(p?.tekst ?? "", 400);
    const url = (p?.bron ?? "").trim();
    if (text.length >= 8 && !VAGUE.test(text) && read.has(url)) out[key] = { text, url };
  }
  const words = [...new Set((raw.trefwoorden?.woorden ?? []).map((w) => clean(w, 40).toLowerCase()).filter((w) => w.length >= 3))].slice(0, 8);
  const kwUrl = (raw.trefwoorden?.bron ?? "").trim();
  if (words.length >= 2 && read.has(kwUrl)) out.keywords = { words, url: kwUrl };
  return out;
}

export const briefIsEmpty = (b: Brief) => !b.keywords && BRIEF_PARTS.every(({ key }) => !b[key]);
