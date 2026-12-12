import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { listAudits } from "@/lib/audit/store";
import { getSession } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";
import { originFromHeaders } from "@/lib/url";
import { AuditsView } from "./AuditsView";

export const metadata = { title: "Audits en voorstellen | Seinlo" };
// Reading the website, an optional Lighthouse measurement and writing the proposal can take a few minutes.
export const maxDuration = 300;

export default async function AuditsPage() {
  const { agency } = await getSession();
  if (!agency) redirect("/app");
  const db = await createClient();
  const [audits, { data: brand }] = await Promise.all([
    listAudits(db, agency.id),
    db.from("agency_profiles").select("logo_data, contact_email").eq("agency_id", agency.id).maybeSingle(),
  ]);
  const origin = originFromHeaders(await headers());
  return <AuditsView audits={audits} origin={origin} brandingDone={!!(brand?.logo_data || brand?.contact_email)} />;
}
