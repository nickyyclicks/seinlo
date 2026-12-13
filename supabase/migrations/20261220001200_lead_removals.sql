-- Members can delete leads they no longer want (for example old leads from an earlier profile).
-- Seinlo remembers the company per agency, so the weekly search does not bring it back.
create table public.lead_removals (
  agency_id uuid not null references public.agencies(id) on delete cascade,
  company_id uuid not null references public.companies(id) on delete cascade,
  removed_at timestamptz not null default now(),
  primary key (agency_id, company_id)
);
alter table public.lead_removals enable row level security;
create policy "members read lead removals" on public.lead_removals for select to authenticated using (public.is_agency_member(agency_id));
create policy "members add lead removals" on public.lead_removals for insert to authenticated with check (public.is_agency_member(agency_id));
grant select, insert on public.lead_removals to authenticated;

create policy "members delete leads" on public.leads for delete to authenticated using (public.is_agency_member(agency_id));
grant delete on public.leads to authenticated;
