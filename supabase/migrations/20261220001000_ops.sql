-- Running Seinlo safely: what the AI costs (with a monthly limit), errors (with an alert to the owner)
-- and cookieless visitor counts for the website. Only the server (service role) reads or writes these.

create table public.ai_usage (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  model text not null,
  input_tokens integer not null default 0,
  output_tokens integer not null default 0,
  searches integer not null default 0,
  cost_usd numeric(10, 5) not null default 0
);
create index ai_usage_created_idx on public.ai_usage (created_at);

create table public.app_errors (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  message text not null,
  path text,
  digest text,
  alerted boolean not null default false
);
create index app_errors_created_idx on public.app_errors (created_at);

-- One row per page, day and referring site: no IP address, no cookie, nothing that points to a person.
create table public.page_views (
  day date not null,
  path text not null,
  referrer text not null default '',
  views integer not null default 1,
  primary key (day, path, referrer)
);

alter table public.ai_usage enable row level security;
alter table public.app_errors enable row level security;
alter table public.page_views enable row level security;
revoke all on public.ai_usage, public.app_errors, public.page_views from anon, authenticated;
grant all on public.ai_usage, public.app_errors, public.page_views to service_role;

create function public.ai_spend_since(since timestamptz) returns numeric
  language sql stable security definer set search_path = '' as
  $$ select coalesce(sum(cost_usd), 0) from public.ai_usage where created_at >= since $$;
revoke all on function public.ai_spend_since(timestamptz) from public, anon, authenticated;
grant execute on function public.ai_spend_since(timestamptz) to service_role;

create function public.count_page_view(p_day date, p_path text, p_referrer text) returns void
  language sql security definer set search_path = '' as
  $$ insert into public.page_views (day, path, referrer) values (p_day, left(p_path, 200), left(p_referrer, 120))
     on conflict (day, path, referrer) do update set views = public.page_views.views + 1 $$;
revoke all on function public.count_page_view(date, text, text) from public, anon, authenticated;
grant execute on function public.count_page_view(date, text, text) to service_role;
