// Billing migration test: payments are readable only by the agency owner, written only by the server,
// users cannot give themselves a plan or a paid period, and invoices survive a deleted agency.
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

const signup = async (email) => {
  const u = (await q1(`insert into auth.users (email, raw_user_meta_data) values ($1, $2) returning id`, [email, JSON.stringify({ agency_name: "B " + email, plan: "freelancer" })]))[0].id;
  return { user: u, agency: (await q1(`select agency_id from agency_members where user_id=$1`, [u]))[0].agency_id };
};
const a = await signup("a@x.nl"), b = await signup("b@x.nl");
const member = (await q1(`insert into auth.users (email) values ('m@x.nl') returning id`))[0].id;
await q1(`delete from agency_members where user_id=$1`, [member]);
await q1(`insert into agency_members (agency_id, user_id, role) values ($1, $2, 'member')`, [a.agency, member]);

const number = (await as("service_role", null, `select public.next_invoice_number() n`))[0].n;
/^SEI-\d{4}-0001$/.test(number) ? ok("the server gets invoice numbers like SEI-2026-0001") : bad("invoice number " + number);
(await tryAs("authenticated", a.user, `select public.next_invoice_number()`)).error ? ok("users cannot take invoice numbers") : bad("user took a number");

await as("service_role", null, `insert into payments (agency_id, mollie_payment_id, kind, plan, billing_interval, status, amount_excl_cents, vat_cents, amount_cents, invoice_number)
  values ($1, 'tr_1', 'first', 'freelancer', 'month', 'paid', 2400, 504, 2904, $2)`, [a.agency, number]);
(await as("authenticated", a.user, `select * from payments`)).length === 1 ? ok("the owner reads the agency's payments") : bad("owner cannot read");
(await as("authenticated", member, `select * from payments`)).length === 0 ? ok("team members do not see payments") : bad("member sees payments");
(await as("authenticated", b.user, `select * from payments`)).length === 0 ? ok("other agencies do not see payments") : bad("other agency sees payments");
(await tryAs("authenticated", a.user, `insert into payments (agency_id, mollie_payment_id, kind, plan, billing_interval, amount_excl_cents, vat_cents, amount_cents) values ($1, 'tr_2', 'first', 'agency', 'month', 0, 0, 0)`, [a.agency])).error
  ? ok("users cannot add payments") : bad("user added payment");
(await tryAs("authenticated", a.user, `update agencies set paid_until = now() + interval '10 years' where id=$1`, [a.agency])).error
  ? ok("users cannot extend their own paid period") : bad("user extended paid_until");
(await tryAs("authenticated", a.user, `update agencies set plan = 'agency' where id=$1`, [a.agency])).error
  ? ok("users cannot give themselves a plan") : bad("user changed plan");

await q1(`delete from agencies where id=$1`, [a.agency]);
const kept = await q1(`select agency_id, invoice_number from payments where mollie_payment_id='tr_1'`);
kept.length === 1 && kept[0].agency_id === null ? ok("invoices stay after an agency is deleted, without the link") : bad("invoice lost");
process.exit(fails ? 1 : 0);
