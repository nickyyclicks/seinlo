-- Phase 12: a third, cheaper plan (Start, € 7). In its own file because Postgres only lets a new
-- enum value be used once the statement that added it has been committed.
alter type public.plan_id add value if not exists 'start' before 'freelancer';
