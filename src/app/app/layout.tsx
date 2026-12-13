import Link from "next/link";
import { headers } from "next/headers";
import { accessFor, OPEN_WHEN_LOCKED } from "@/lib/access";
import { getSession, trialDaysLeft } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";
import { planById } from "@/lib/plans";
import { TabBar, TopBar, type NavAgency } from "./AppNav";
import { ToastHost } from "@/components/Feedback";

export const metadata = { title: "Seinlo" };
export const dynamic = "force-dynamic";


export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { agency, role } = await getSession();
  const path = (await headers()).get("x-seinlo-path") ?? "";
  const access = agency ? accessFor(agency) : null;
  const locked = Boolean(access && !access.active && !OPEN_WHEN_LOCKED.some((p) => path.startsWith(p)));
  let nav: NavAgency | null = null;
  if (agency) {
    const days = trialDaysLeft(agency.trial_ends_at);
    const db = await createClient();
    // The count next to Vandaag: companies from the latest search that are still new.
    const { data: run } = await db.from("discovery_runs").select("id").eq("agency_id", agency.id).eq("status", "succeeded")
      .order("started_at", { ascending: false }).limit(1).maybeSingle();
    const today = run
      ? await db.from("leads").select("id", { count: "exact", head: true }).eq("discovery_run_id", run.id).eq("status", "new")
      : { count: 0 };
    nav = {
      name: agency.name,
      initials: initialsOf(agency.name),
      status: agency.is_tester
        ? "Testaccount"
        : agency.plan === "trial"
          ? days > 0 ? `Proefperiode, nog ${days} ${days === 1 ? "dag" : "dagen"}` : "Proefperiode afgelopen"
          : access?.active ? `Abonnement ${planById(agency.plan).name}` : "Abonnement afgelopen",
      todayCount: today.count ?? 0,
      // The owner sees "Kies abonnement" during the trial and once a plan has ended.
      choosePlan: role === "owner" && !agency.is_tester && (agency.plan === "trial" || !access?.active),
    };
  }
  return (
    <div className="sn-shell">
      <div className="sn-shell__in">
        <TopBar agency={nav} />
        <main className="sn-page">
          {locked && access ? <Locked reason={access.reason} owner={role === "owner"} /> : children}
        </main>
      </div>
      <TabBar />
      <ToastHost />
    </div>
  );
}

function Locked({ reason, owner }: { reason: string; owner: boolean }) {
  return (
    <section className="sn-glow g-mix sn-locked" aria-labelledby="h-locked">
      <h1 id="h-locked" className="sn-h1">
        {reason === "trial_over" ? "Je proefperiode is afgelopen" : "Je abonnement is afgelopen"}
      </h1>
      <p className="sn-sub">
        Je leads, stappenplannen en voorstellen blijven bewaard. Kies een abonnement, dan zoekt Seinlo weer elke week nieuwe bedrijven voor je.
      </p>
      {owner ? (
        <p><Link href="/app/abonnement" className="sn-pbtn sn-pbtn--ink sn-pbtn--lg">Kies een abonnement</Link></p>
      ) : (
        <p className="sn-body-s sn-muted">Vraag de eigenaar van je bureau om een abonnement te kiezen.</p>
      )}
    </section>
  );
}

function initialsOf(name: string) {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const letters = words.length > 1 ? words[0][0] + words[1][0] : (words[0] ?? "?").slice(0, 2);
  return letters.toUpperCase();
}
