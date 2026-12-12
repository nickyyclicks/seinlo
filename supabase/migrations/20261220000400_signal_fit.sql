-- Which signals fit an agency's own services, judged by AI from the services it lists (so niche
-- agencies work too, not only the words Seinlo's dictionary knows). Stored per agency with the list of
-- services it was judged for; when the services change it is judged again.
alter table public.agency_profiles add column signal_fit jsonb;

-- Pain points made before they were tied to the agency's services are removed; new ones are made per
-- lead, each linked to one of the agency's services.
update public.leads set pain_points = '[]'::jsonb where pain_points <> '[]'::jsonb;
