-- Leads by who buys the agency's services. The agency lists the kinds of businesses that buy its work
-- ("soorten klanten", e.g. trouwlocaties for a photographer) and can make its sectors a strict filter.
-- Each lead keeps the kind of client it is, why it may need the agency, and suggested pain points.
alter table public.agency_profiles
  add column buyer_types text[] not null default '{}' check (cardinality(buyer_types) <= 15),
  add column sectors_only boolean not null default false;
grant update (buyer_types, sectors_only) on public.agency_profiles to authenticated;

alter table public.leads
  add column buyer_type text check (char_length(buyer_type) <= 80),
  add column need text check (char_length(need) <= 300),
  add column pain_points jsonb not null default '[]' check (jsonb_typeof(pain_points) = 'array' and jsonb_array_length(pain_points) <= 5);
