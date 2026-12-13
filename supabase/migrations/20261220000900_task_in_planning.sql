-- Steps of a new stappenplan wait on the lead page until people put them in their Planning
-- ("Zet in je planning"). Tasks people add themselves are in the Planning straight away.
alter table public.tasks add column in_planning boolean not null default true;
grant update (in_planning) on public.tasks to authenticated;
