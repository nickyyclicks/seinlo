"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { ProposalResult } from "@/lib/audit/proposal";
import { getSession } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";

// Editing an audit and proposal: the agency may change every text and add its own pictures.
// Pictures are saved one at a time (each made smaller in the browser first), the texts together.

type Result = { ok: true } | { ok: false; message: string };

const Id = z.string().uuid();
const Key = z.string().regex(/^(hero|[a-z0-9]{6,24})$/);
const IMAGE = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;
const MAX_IMAGE = 1_600_000; // characters, about 1.2 MB
const MAX_IMAGES = 24;

const text = (max: number) => z.string().transform((v) => v.replace(/\r\n/g, "\n").trim()).pipe(z.string().max(max));
const Link = z.string().trim().max(500).refine((v) => /^https?:\/\/\S+$/.test(v), "Een link begint met http:// of https://").nullable();

const Edit = z.object({
  title: text(160).pipe(z.string().min(1, "Geef het voorstel een titel.")),
  intro: text(1500),
  nextStep: text(1000),
  findings: z.array(z.object({
    title: text(160).pipe(z.string().min(1, "Elke bevinding heeft een titel nodig.")),
    seen: text(1000), meaning: text(1000), url: Link, imageKey: Key.nullable(),
  })).max(10),
  offer: z.array(z.object({
    service: text(120).pipe(z.string().min(1, "Elk onderdeel van je aanbod heeft een naam nodig.")),
    approach: text(1500), imageKey: Key.nullable(),
  })).max(10),
});
export type ProposalEdit = z.input<typeof Edit>;

async function load(id: string) {
  if (!Id.safeParse(id).success) return null;
  const { agency } = await getSession();
  if (!agency) return null;
  const db = await createClient();
  const { data } = await db.from("audits").select("id, public_token, lead_id, results").eq("id", id).eq("agency_id", agency.id).maybeSingle();
  const results = data?.results as ProposalResult | null;
  if (!data || results?.version !== 2) return null;
  return { db, agencyId: agency.id, row: data as { id: string; public_token: string; lead_id: string | null }, results };
}

function refresh(row: { public_token: string; lead_id: string | null; id: string }) {
  revalidatePath("/app/websitechecks");
  revalidatePath(`/app/websitechecks/${row.id}`);
  revalidatePath(`/check/${row.public_token}`);
  if (row.lead_id) revalidatePath(`/app/leads/${row.lead_id}`);
}

export async function saveProposalEdit(id: string, input: ProposalEdit): Promise<Result> {
  const parsed = Edit.safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "Er klopt iets niet in het voorstel." };
  const found = await load(id);
  if (!found) return { ok: false, message: "Dit voorstel kon niet gevonden worden." };
  const e = parsed.data;
  if (!e.findings.length && !e.offer.length) return { ok: false, message: "Laat minstens één bevinding of één dienst staan." };

  // Keep only the pictures that are still used.
  const used = new Set(["hero", ...e.findings.map((f) => f.imageKey), ...e.offer.map((o) => o.imageKey)].filter(Boolean) as string[]);
  const images = Object.fromEntries(Object.entries(found.results.images ?? {}).filter(([k]) => used.has(k)));

  const results: ProposalResult = { ...found.results, ...e, images, editedAt: new Date().toISOString() };
  const { error } = await found.db.from("audits").update({ results, quick_wins: e.offer }).eq("id", id).eq("agency_id", found.agencyId);
  if (error) return { ok: false, message: "Opslaan lukte niet. Probeer het opnieuw." };
  refresh(found.row);
  return { ok: true };
}

// Saves (or with null removes) one picture.
export async function saveProposalImage(id: string, key: string, data: string | null): Promise<Result> {
  if (!Key.safeParse(key).success) return { ok: false, message: "Deze afbeelding kon niet bewaard worden." };
  if (data !== null && (data.length > MAX_IMAGE || !IMAGE.test(data))) return { ok: false, message: "Kies een JPG, PNG of WebP. De afbeelding is misschien te groot." };
  const found = await load(id);
  if (!found) return { ok: false, message: "Dit voorstel kon niet gevonden worden." };
  const images = { ...(found.results.images ?? {}) };
  if (data === null) delete images[key];
  else images[key] = data;
  if (Object.keys(images).length > MAX_IMAGES) return { ok: false, message: `Een voorstel kan maximaal ${MAX_IMAGES} afbeeldingen hebben.` };
  const { error } = await found.db.from("audits").update({ results: { ...found.results, images } }).eq("id", id).eq("agency_id", found.agencyId);
  if (error) return { ok: false, message: "De afbeelding opslaan lukte niet. Probeer het opnieuw." };
  refresh(found.row);
  return { ok: true };
}
