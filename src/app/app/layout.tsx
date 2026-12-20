import Link from "next/link";
import { headers } from "next/headers";
import { accessFor, OPEN_WHEN_LOCKED } from "@/lib/access";
import { getSession, trialDaysLeft } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";
import { planById } from "@/lib/plans";
import { TabBar, TopBar, type NavAgency } from "./AppNav";
import { ToastHost } from "@/components/Feedback";
import type { Notice } from "./TopTools";
import { listAudits } from "@/lib/audit/store";
import { amsterdamToday } from "@/lib/dashboard";

export const metadata = { title: "Seinlo" };
export const dynamic = "force-dynamic";


export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { agency, role } = await getSession();
  const path = (await headers()).get("x-seinlo-path") ?? "";
  const access = agency ? accessFor(agency) : null;
  const locked = Boolean(access && !access.active && !OPEN_WHEN_LOCKED.some((p) => path.startsWith(p)));
  let nav: NavAgency | null = null;
  let notices: Notice[] = [];
  if (agency) {
    const days = trialDaysLeft(agency.trial_ends_at);
    const db = await createClient();
    // The count next to Vandaag: companies from the latest search that are still new.
    const { data: run } = await db.from("discovery_runs").select("id, finished_at").eq("agency_id", agency.id).eq("status", "succeeded")
      .order("started_at", { ascending: false }).limit(1).maybeSingle();
    const today = run
      ? await db.from("leads").select("id", { count: "exact", head: true }).eq("discovery_run_id", run.id).eq("status", "new")
      : { count: 0 };
    notices = await noticesFor(db, agency.id, run, today.count ?? 0);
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
        <TopBar agency={nav} notices={notices} />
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

// The bell: only real events from the last week. A finished search, a website check someone opened, tasks for today.
async function noticesFor(db: Awaited<ReturnType<typeof createClient>>, agencyId: string, run: { id: string; finished_at: string | null } | null, fresh: number): Promise<Notice[]> {
  const weekAgo = Date.now() - 7 * 864e5;
  const out: (Notice & { at: number })[] = [];
  const ranAt = run?.finished_at ? Date.parse(run.finished_at) : 0;
  if (fresh > 0 && ranAt > weekAgo) {
    out.push({ id: "run", text: `${fresh} ${fresh === 1 ? "nieuw bedrijf" : "nieuwe bedrijven"} gevonden`, when: ago(ranAt), href: "/app", at: ranAt });
  }
  const [audits, tasks] = await Promise.all([
    listAudits(db, agencyId, { limit: 50 }),
    db.from("tasks").select("id", { count: "exact", head: true }).eq("agency_id", agencyId).is("done_at", null).lte("due_on", amsterdamToday()),
  ]);
  for (const a of audits) {
    const at = a.lastViewedAt ? Date.parse(a.lastViewedAt) : 0;
    if (at > weekAgo) out.push({ id: `a-${a.id}`, text: `${a.companyName ?? a.url} opende je ${a.kind === "proposal" ? "voorstel" : "websitecheck"}`, when: ago(at), href: `/app/websitechecks/${a.id}`, at });
  }
  const due = tasks.count ?? 0;
  if (due > 0) out.push({ id: "tasks", text: `${due} ${due === 1 ? "taak staat" : "taken staan"} klaar voor vandaag`, when: "vandaag", href: "/app/planning", at: Date.now() });
  return out.sort((x, y) => y.at - x.at).slice(0, 6).map((n) => ({ id: n.id, text: n.text, when: n.when, href: n.href }));
}

function ago(at: number) {
  const min = Math.max(1, Math.round((Date.now() - at) / 60000));
  if (min < 60) return `${min} min geleden`;
  const h = Math.round(min / 60);
  if (h < 24) return `${h} uur geleden`;
  const d = Math.round(h / 24);
  return d === 1 ? "gisteren" : `${d} dagen geleden`;
}

function initialsOf(name: string) {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const letters = words.length > 1 ? words[0][0] + words[1][0] : (words[0] ?? "?").slice(0, 2);
  return letters.toUpperCase();
}
