import { redirect } from "next/navigation";
import { PROFILE_COLUMNS, profileFromRow } from "@/lib/agency-profile";
import { getSession } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";
import { joinNl } from "@/components/SearchSentence";
import { pipelineCounts, searchLeads } from "@/lib/dashboard";
import { searchState, type SearchState } from "@/lib/discovery/status";
import { limitsFor, planById } from "@/lib/plans";
import { agencyTasks } from "@/lib/tasks/load";
import { amsterdamDay } from "@/lib/tasks/shape";
import { TodayView } from "./TodayView";


export default async function TodayPage({ searchParams }: { searchParams: Promise<{ welkom?: string }> }) {
  const { fullName, agency } = await getSession();
  const firstName = fullName.includes("@") ? "" : fullName.split(" ")[0];

  // New agencies first tell Seinlo what they offer; lead discovery needs that profile.
  const supabase = await createClient();
  const { data } = agency
    ? await supabase.from("agency_profiles").select(PROFILE_COLUMNS).eq("agency_id", agency.id).maybeSingle()
    : { data: null };
  const profile = profileFromRow(data as Record<string, unknown> | null);
  if (agency && !profile.onboarded_at) redirect("/app/welkom");
  const justOnboarded = (await searchParams).welkom === "1";
  const { greeting, date } = now();

  const search: SearchState = agency
    ? await searchState(supabase, agency.id)
    : { running: false, lastFound: null, lastProblem: null, nextAt: null, triesLeft: 0, tester: false };
  const [leads, pipeline] = agency
    ? await Promise.all([searchLeads(supabase, agency.id, search.lastFound?.id ?? null), pipelineCounts(supabase, agency.id)])
    : [[], { new: 0, contacted: 0, meeting: 0, won: 0, wonCents: 0 }];
  const perSearch = agency ? limitsFor(agency).leadsPerSearch : planById("freelancer").limits.leadsPerSearch;
  // Open tasks for today and overdue ones, from deal plans and the Planning page.
  const today = amsterdamDay();
  const due = agency ? (await agencyTasks(supabase, agency.id).catch(() => [])).filter((t) => !t.doneAt && t.dueOn && t.dueOn <= today) : [];
  const todo = { tasks: due.slice(0, 5), more: Math.max(0, due.length - 5), today };
  const region = profile.whole_country ? "heel Nederland" : joinNl(profile.provinces);

  return <TodayView {...{ date, greeting, firstName, justOnboarded, leads, pipeline, region, profile, search, perSearch, todo }} />;
}

function now() {
  const d = new Date();
  const tz = "Europe/Amsterdam";
  const hour = Number(new Intl.DateTimeFormat("nl-NL", { hour: "numeric", hourCycle: "h23", timeZone: tz }).format(d));
  const greeting = hour < 6 ? "Goedenacht" : hour < 12 ? "Goedemorgen" : hour < 18 ? "Goedemiddag" : "Goedenavond";
  const date = new Intl.DateTimeFormat("nl-NL", { weekday: "long", day: "numeric", month: "long", timeZone: tz }).format(d);
  return { greeting, date: date.charAt(0).toUpperCase() + date.slice(1) };
}
