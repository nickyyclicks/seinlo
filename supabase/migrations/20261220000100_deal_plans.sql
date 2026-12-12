-- Phase 12: three plans, a focus for the weekly search, a company brief from the website,
-- a step-by-step deal plan per lead and the tasks behind the Planning page.

-- ---------- Plans: Start (1 seat, 10 followed), Freelancer (1, 50), Bureau (5, 500) ----------
create or replace function public.seat_limit(p_agency uuid)
returns int language sql stable security definer set search_path = public as $$
  select case public.effective_plan(p_agency)::text when 'agency' then 5 else 1 end;
$$;

create or replace function public.tracking_limit(p_agency uuid)
returns int language sql stable security definer set search_path = public as $$
  select case public.effective_plan(p_agency)::text when 'agency' then 500 when 'start' then 10 else 50 end;
$$;

-- Sign-up: as before, but the plan picked on the site can now also be Start.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_agency uuid;
  v_plan public.plan_id;
  v_invite public.agency_invites;
begin
  insert into public.profiles (id, full_name)
  values (new.id, nullif(left(coalesce(new.raw_user_meta_data ->> 'full_name', ''), 120), ''));

  if new.raw_user_meta_data ? 'invite_token' then
    select * into v_invite from public.agency_invites
    where token = new.raw_user_meta_data ->> 'invite_token' and accepted_at is null and expires_at > now()
    for update;
    -- The open invite itself holds a seat, so joining never exceeds the limit.
    if found then
      insert into public.agency_members (agency_id, user_id, role) values (v_invite.agency_id, new.id, 'member');
      update public.agency_invites set accepted_by = new.id, accepted_at = now() where id = v_invite.id;
      return new;
    end if;
  end if;

  v_plan := case new.raw_user_meta_data ->> 'plan'
    when 'start' then 'start'::public.plan_id
    when 'freelancer' then 'freelancer'::public.plan_id
    else 'agency'::public.plan_id end;
  insert into public.agencies (name, chosen_plan)
  values (coalesce(nullif(left(trim(new.raw_user_meta_data ->> 'agency_name'), 120), ''), 'Mijn bureau'), v_plan)
  returning id into v_agency;
  insert into public.agency_members (agency_id, user_id, role) values (v_agency, new.id, 'owner');
  return new;
end;
$$;

-- ---------- The weekly search can have a focus in the user's own words ----------
alter table public.discovery_runs add column focus text check (char_length(focus) <= 200);

-- ---------- Company brief: what a company's own website says about it, summarised by AI ----------
-- Shared market data like companies: one brief per company, read by logged-in users, written only by
-- the server. Every part names the page it comes from; parts that are not clear on the website are left out.
create table public.company_briefs (
  company_id uuid primary key references public.companies (id) on delete cascade,
  data jsonb not null default '{}',
  model text check (char_length(model) <= 60),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger company_briefs_touch before update on public.company_briefs
  for each row execute function public.touch_updated_at();
alter table public.company_briefs enable row level security;
create policy "logged-in read briefs" on public.company_briefs for select to authenticated
  using (exists (select 1 from public.companies c where c.id = company_id and not c.is_test));
grant select on public.company_briefs to authenticated;
grant all on public.company_briefs to service_role;

-- ---------- Deal plans: suggested steps from first contact to a signed deal, per lead ----------
-- Each generated plan is one row (also used to count the plan's monthly allowance). The steps
-- themselves are tasks, so people can edit, move, add and tick them off.
create table public.deal_plans (
  id uuid primary key default gen_random_uuid(),
  agency_id uuid not null references public.agencies (id) on delete cascade,
  lead_id uuid not null references public.leads (id) on delete cascade,
  summary text check (char_length(summary) <= 2000),
  warnings jsonb not null default '[]',
  model text check (char_length(model) <= 60),
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);
create index deal_plans_lead_idx on public.deal_plans (lead_id, created_at desc);
create index deal_plans_agency_idx on public.deal_plans (agency_id, created_at desc);

-- A plan is only made for a lead of the same agency, never for a company that does not want contact.
create or replace function public.deal_plans_check_insert() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_agency uuid;
  v_blocked boolean;
begin
  select l.agency_id, c.do_not_contact into v_agency, v_blocked
  from public.leads l join public.companies c on c.id = l.company_id where l.id = new.lead_id;
  if v_agency is null or v_agency <> new.agency_id then raise exception 'Deze lead hoort niet bij dit bureau.'; end if;
  if v_blocked then raise exception 'Dit bedrijf wil niet benaderd worden.'; end if;
  return new;
end $$;
revoke all on function public.deal_plans_check_insert() from public, anon, authenticated;
create trigger deal_plans_check_insert before insert on public.deal_plans
  for each row execute function public.deal_plans_check_insert();

alter table public.deal_plans enable row level security;
create policy "members read deal plans" on public.deal_plans for select to authenticated
  using (public.is_agency_member(agency_id));
create policy "members add deal plans" on public.deal_plans for insert to authenticated
  with check (public.is_agency_member(agency_id) and created_by = auth.uid());
grant select, insert on public.deal_plans to authenticated;
grant all on public.deal_plans to service_role;

-- ---------- Tasks: the steps of a deal plan and anything people add themselves ----------
create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  agency_id uuid not null references public.agencies (id) on delete cascade,
  lead_id uuid references public.leads (id) on delete cascade,
  plan_id uuid references public.deal_plans (id) on delete set null,
  position integer not null default 0,
  title text not null check (char_length(title) between 1 and 200),
  kind text not null default 'other' check (kind in ('email', 'call', 'linkedin', 'meeting', 'proposal', 'visit', 'other')),
  due_on date,
  done_at timestamptz,
  note text check (char_length(note) <= 2000),
  draft_subject text check (char_length(draft_subject) <= 200),
  draft_body text check (char_length(draft_body) <= 4000),
  assigned_to uuid references auth.users (id) on delete set null,
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index tasks_agency_due_idx on public.tasks (agency_id, due_on);
create index tasks_lead_idx on public.tasks (lead_id, position);
create trigger tasks_touch before update on public.tasks
  for each row execute function public.touch_updated_at();

-- A task's lead, plan and person must belong to the same agency.
create or replace function public.tasks_check() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.lead_id is not null and not exists (select 1 from public.leads where id = new.lead_id and agency_id = new.agency_id) then
    raise exception 'Deze lead hoort niet bij dit bureau.';
  end if;
  if new.plan_id is not null and not exists (select 1 from public.deal_plans where id = new.plan_id and agency_id = new.agency_id) then
    raise exception 'Dit stappenplan hoort niet bij dit bureau.';
  end if;
  if new.assigned_to is not null and not exists (select 1 from public.agency_members where agency_id = new.agency_id and user_id = new.assigned_to) then
    raise exception 'Je kunt een taak alleen aan iemand van je eigen bureau geven.';
  end if;
  if tg_op = 'UPDATE' and new.agency_id <> old.agency_id then
    raise exception 'Een taak kan niet naar een ander bureau.';
  end if;
  return new;
end $$;
revoke all on function public.tasks_check() from public, anon, authenticated;
create trigger tasks_check before insert or update on public.tasks
  for each row execute function public.tasks_check();

alter table public.tasks enable row level security;
create policy "members read tasks" on public.tasks for select to authenticated using (public.is_agency_member(agency_id));
create policy "members add tasks" on public.tasks for insert to authenticated with check (public.is_agency_member(agency_id));
create policy "members edit tasks" on public.tasks for update to authenticated
  using (public.is_agency_member(agency_id)) with check (public.is_agency_member(agency_id));
create policy "members delete tasks" on public.tasks for delete to authenticated using (public.is_agency_member(agency_id));
grant select, insert, delete on public.tasks to authenticated;
grant update (position, title, kind, due_on, done_at, note, draft_subject, draft_body, assigned_to) on public.tasks to authenticated;
grant all on public.tasks to service_role;
