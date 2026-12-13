import { notFound, redirect } from "next/navigation";
import type { ProposalResult } from "@/lib/audit/proposal";
import { hostOf } from "@/lib/audit/store";
import { getSession } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";
import { ProposalEditor } from "./ProposalEditor";

export const metadata = { title: "Audit bewerken | Seinlo" };

export default async function EditAuditPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { agency } = await getSession();
  if (!agency) redirect("/app");
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const db = await createClient();
  const { data } = await db.from("audits").select("id, public_token, company_name, results, screenshots").eq("id", id).eq("agency_id", agency.id).maybeSingle();
  const { data: prof } = await db.from("agency_profiles").select("contact_email, contact_phone").eq("agency_id", agency.id).maybeSingle();
  const noContact = !prof?.contact_email && !prof?.contact_phone;
  const r = data?.results as ProposalResult | null;
  if (!data || r?.version !== 2) notFound();
  const shots = (data.screenshots ?? {}) as { desktop?: string | null };
  return (
    <ProposalEditor
      id={data.id as string}
      link={`/check/${data.public_token}`}
      noContact={noContact}
      subject={(data.company_name as string | null) ?? hostOf(r.finalUrl)}
      screenshot={shots.desktop ?? null}
      images={r.images ?? {}}
      initial={{
        title: r.title, intro: r.intro, nextStep: r.nextStep,
        findings: r.findings.map((f) => ({ title: f.title, seen: f.seen, meaning: f.meaning, url: f.url, imageKey: f.imageKey ?? null })),
        offer: r.offer.map((o) => ({ service: o.service, approach: o.approach, imageKey: o.imageKey ?? null })),
      }}
    />
  );
}
