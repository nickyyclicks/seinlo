-- Billing with Mollie: subscription state per agency, and payments with invoices.
-- Payments and invoices are written only by the server (secret key); owners can read their own.

alter table public.agencies
  add column paid_until timestamptz,
  add column billing_interval text check (billing_interval in ('month', 'year')),
  add column subscription_status text not null default 'none'
    check (subscription_status in ('none', 'active', 'cancelled', 'past_due')),
  add column mollie_customer_id text,
  add column mollie_subscription_id text,
  -- Billing details for invoices (a company, not a person).
  add column billing_name text,
  add column billing_address text,
  add column billing_postcode text,
  add column billing_city text,
  add column billing_vat text;

create sequence public.invoice_seq;

-- Kept for 7 years (Dutch tax rules), also after an agency deletes its account:
-- agency_id is then cleared, the invoice keeps its own copy of the details.
create table public.payments (
  id uuid primary key default gen_random_uuid(),
  agency_id uuid references public.agencies (id) on delete set null,
  mollie_payment_id text not null unique,
  kind text not null check (kind in ('first', 'recurring')),
  plan public.plan_id not null,
  billing_interval text not null check (billing_interval in ('month', 'year')),
  status text not null default 'open',
  amount_excl_cents integer not null,
  vat_cents integer not null,
  amount_cents integer not null,
  paid_at timestamptz,
  invoice_number text unique,
  invoice_details jsonb,
  created_at timestamptz not null default now()
);
create index payments_agency_idx on public.payments (agency_id, created_at desc);

alter table public.payments enable row level security;
create policy "owners read their payments" on public.payments for select to authenticated
  using (exists (
    select 1 from public.agency_members m
    where m.agency_id = payments.agency_id and m.user_id = (select auth.uid()) and m.role = 'owner'
  ));

-- Gives the next invoice number, e.g. SEI-2026-0001. Only the server may call it.
create or replace function public.next_invoice_number() returns text
language sql security definer set search_path = '' as $$
  select 'SEI-' || to_char(now() at time zone 'Europe/Amsterdam', 'YYYY') || '-' || lpad(nextval('public.invoice_seq')::text, 4, '0');
$$;
revoke all on function public.next_invoice_number() from public, anon, authenticated;

grant select on public.payments to authenticated;
grant all on public.payments to service_role;
grant execute on function public.next_invoice_number() to service_role;
