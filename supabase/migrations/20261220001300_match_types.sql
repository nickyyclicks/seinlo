-- Wider lead discovery (13 December 2026): the search may suggest kinds of clients the agency did not
-- list, as long as it explains why. Each lead keeps how it matches and on what it is based.
--   fit_type: direct (a kind of client the agency listed), related (not listed, clearly suited to its
--   services) or exploratory (less obvious, worth testing).
--   match_reason: why this company fits the agency. match_evidence and match_evidence_url: what that is
--   based on, on the company's own website. Written by Seinlo's search only; users cannot change them.
alter table public.leads
  add column if not exists fit_type text check (fit_type in ('direct', 'related', 'exploratory')),
  add column if not exists match_reason text check (char_length(match_reason) <= 400),
  add column if not exists match_evidence text check (char_length(match_evidence) <= 400),
  add column if not exists match_evidence_url text check (char_length(match_evidence_url) <= 500);

grant select (fit_type, match_reason, match_evidence, match_evidence_url) on public.leads to authenticated;

-- "Welke problemen los je voor klanten op?": the search looks for companies with those problems,
-- not only for the sectors the agency serves.
alter table public.agency_profiles
  add column if not exists problems_solved text check (char_length(problems_solved) <= 2000);

-- Members may write the new profile field (the profile has column-level update rights).
grant update (problems_solved) on public.agency_profiles to authenticated;
