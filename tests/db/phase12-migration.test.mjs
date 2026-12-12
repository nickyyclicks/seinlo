// Phase 12 migration test: the Start plan, search focus, company briefs, deal plans and tasks.
// Builds the whole database from the migrations, then checks the plan limits, sign-up with Start,
// and who may read and change briefs, deal plans and tasks.
import { PGlite } from "@electric-sql/pglite";
import fs from "fs"; import path from "path";
const dir = process.argv[2];
const db = new PGlite();
await db.exec(`create role authenticated; create role anon; create role service_role bypassrls; create schema auth;
create table auth.users (id uuid primary key default gen_random_uuid(), email text, raw_user_meta_data jsonb);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.sub', true), '')::uuid $$;
grant usage on schema public, auth to authenticated, anon, service_role; grant execute on function auth.uid() to authenticated, anon;`);
for (const f of fs.readdirSync(dir).sort()) await db.exec(fs.readFileSync(path.join(dir, f), "utf8"));
let fails = 0; const ok = m => console.log("PASS", m), bad = m => { fails++; console.log("FAIL", m); };
const q1 = async (sql, p) => (await db.query(sql, p)).rows;
const as = async (role, uid, sql, p) => { await db.exec(`set role ${role}; select set_config('request.jwt.sub','${uid ?? ""}',false);`); try { return (await db.query(sql, p)).rows; } finally { await db.exec("reset role;"); } };
const tryAs = async (...a) => { try { return { rows: await as(...a) }; } catch (e) { return { error: e.message }; } };

// ---- Plans ----
const signup = async (email, plan) => {
  const u = (await q1(`insert into auth.users (email, raw_user_meta_data) values ($1, $2) returning id`, [email, JSON.stringify({ agency_name: "B " + email, plan })]))[0].id;
  return { user: u, agency: (await q1(`select agency_id from agency_members where user_id=$1`, [u]))[0].agency_id };
};
const s = await signup("s@x.nl", "start"), f = await signup("f@x.nl", "freelancer"), b = await signup("b@x.nl", "agency");
const chosen = async (a) => (await q1(`select chosen_plan::text p from agencies where id=$1`, [a]))[0].p;
(await chosen(s.agency)) === "start" && (await chosen(f.agency)) === "freelancer" && (await chosen(b.agency)) === "agency"
  ? ok("sign-up stores Start, Freelancer or Bureau as the chosen plan") : bad("chosen plans");
const lim = async (a) => (await q1(`select public.seat_limit($1) s, public.tracking_limit($1) t`, [a]))[0];
const ls = await lim(s.agency), lf = await lim(f.agency), lb = await lim(b.agency);
ls.s === 1 && ls.t === 10 && lf.s === 1 && lf.t === 50 && lb.s === 5 && lb.t === 500 ? ok("seats and followed companies per plan (trial uses the chosen plan)") : bad(JSON.stringify({ ls, lf, lb }));
await q1(`update agencies set plan='start' where id=$1`, [f.agency]);
(await lim(f.agency)).t === 10 ? ok("a paid Start plan follows 10 companies") : bad("paid start");

// ---- Search focus ----
try { await q1(`insert into discovery_runs (agency_id, focus) values ($1, $2)`, [s.agency, "x".repeat(201)]); bad("long focus accepted"); }
catch { ok("a search focus is at most 200 characters"); }

// ---- Company, leads ----
const company = (await q1(`select public.record_company_facts('website', null, 'website', 'https://zaak.nl/', $1, '{}', false) r`,
  [JSON.stringify({ name: "Zaak", name_normalized: "zaak", website_domain: "zaak.nl" })]))[0].r.company_id;
const lead = (await q1(`insert into leads (agency_id, company_id, score, reason) values ($1, $2, 70, 'x') returning id`, [s.agency, company]))[0].id;
const otherLead = (await q1(`insert into leads (agency_id, company_id, score, reason) values ($1, $2, 60, 'x') returning id`, [b.agency, company]))[0].id;

// ---- Company briefs: shared, written only by the server ----
await as("service_role", null, `insert into company_briefs (company_id, data, model) values ($1, '{"profiel":{"text":"Bakkerij","url":"https://zaak.nl/"}}', 'm')`, [company]);
(await as("authenticated", s.user, `select data from company_briefs where company_id=$1`, [company])).length === 1 ? ok("logged-in users read company briefs") : bad("brief not readable");
(await tryAs("authenticated", s.user, `insert into company_briefs (company_id, data) values ($1, '{}') on conflict do nothing`, [company])).error ? ok("users cannot write briefs") : bad("user wrote a brief");
(await tryAs("anon", null, `select * from company_briefs`)).error ? ok("visitors who are not logged in cannot read briefs") : bad("anon read briefs");

// ---- Deal plans ----
const plan = (await as("authenticated", s.user, `insert into deal_plans (agency_id, lead_id, summary) values ($1, $2, 'Aanpak') returning id`, [s.agency, lead]))[0]?.id;
plan ? ok("a member makes a deal plan for the agency's own lead") : bad("no plan");
(await tryAs("authenticated", s.user, `insert into deal_plans (agency_id, lead_id) values ($1, $2)`, [s.agency, otherLead])).error ? ok("no deal plan for another agency's lead") : bad("plan for other lead");
(await tryAs("authenticated", s.user, `insert into deal_plans (agency_id, lead_id) values ($1, $2)`, [b.agency, otherLead])).error ? ok("no deal plan in another agency") : bad("plan in other agency");
(await as("authenticated", b.user, `select * from deal_plans`)).length === 0 ? ok("other agencies do not see the plan") : bad("plan visible to others");
await q1(`update companies set do_not_contact=true where id=$1`, [company]);
(await tryAs("authenticated", s.user, `insert into deal_plans (agency_id, lead_id) values ($1, $2)`, [s.agency, lead])).error ? ok("no deal plan for a company that does not want contact") : bad("plan for do-not-contact");
await q1(`update companies set do_not_contact=false where id=$1`, [company]);

// ---- Tasks ----
const t = (await as("authenticated", s.user, `insert into tasks (agency_id, lead_id, plan_id, title, kind, due_on, draft_subject, draft_body) values ($1, $2, $3, 'Mail', 'email', '2026-12-14', 'Onderwerp', 'Hoi') returning id, created_by`, [s.agency, lead, plan]))[0];
t && t.created_by === s.user ? ok("a member adds a plan step as a task") : bad("task insert");
(await as("authenticated", s.user, `insert into tasks (agency_id, title) values ($1, 'Losse taak') returning id`, [s.agency])).length === 1 ? ok("a task without a lead (Planning page)") : bad("free task");
(await as("authenticated", s.user, `update tasks set title='Mail 2', due_on='2026-12-15', done_at=now(), position=3 where id=$1 returning id`, [t.id])).length === 1 ? ok("members edit, plan and tick off tasks") : bad("update");
(await tryAs("authenticated", s.user, `update tasks set created_by=$2 where id=$1`, [t.id, b.user])).error ? ok("who made a task cannot be changed") : bad("created_by changed");
(await tryAs("authenticated", s.user, `update tasks set lead_id=$2 where id=$1`, [t.id, otherLead])).error ? ok("a task cannot be moved to another agency's lead") : bad("lead moved");
(await tryAs("authenticated", s.user, `insert into tasks (agency_id, lead_id, title) values ($1, $2, 'x')`, [s.agency, otherLead])).error ? ok("no task on another agency's lead") : bad("task on other lead");
(await tryAs("authenticated", s.user, `insert into tasks (agency_id, title, kind) values ($1, 'x', 'spam')`, [s.agency])).error ? ok("only known kinds of tasks") : bad("unknown kind");
(await as("authenticated", b.user, `select * from tasks`)).length === 0 ? ok("other agencies do not see the tasks") : bad("tasks visible");
(await as("authenticated", b.user, `update tasks set title='hack' returning id`)).length === 0 && (await as("authenticated", b.user, `delete from tasks returning id`)).length === 0
  ? ok("other agencies cannot change or delete the tasks") : bad("other agency changed tasks");
(await as("authenticated", s.user, `delete from tasks where id=$1 returning id`, [t.id])).length === 1 ? ok("members delete tasks") : bad("delete");
await q1(`delete from leads where id=$1`, [lead]);
(await q1(`select count(*)::int n from deal_plans where lead_id=$1`, [lead]))[0].n === 0 ? ok("plans and steps go when the lead is removed") : bad("plan left");

process.exit(fails ? 1 : 0);
