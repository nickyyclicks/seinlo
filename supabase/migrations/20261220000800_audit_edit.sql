-- Agencies may edit their own audits and proposals: only the texts and pictures (results, quick_wins).
create policy "members edit audits" on public.audits for update to authenticated
  using (public.is_agency_member(agency_id)) with check (public.is_agency_member(agency_id));
grant update (results, quick_wins) on public.audits to authenticated;
