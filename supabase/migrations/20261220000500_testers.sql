-- Test accounts (the owner's own agencies). Only they see the button that frees the weekly search
-- again, so the owner can test a new search right away. Users cannot change this column: they may only
-- update the agency name. Set by hand in the database.
alter table public.agencies add column is_tester boolean not null default false;
