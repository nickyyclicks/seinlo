-- Security check (Supabase advisors, 2026-12-13): trigger functions cannot be called from the API,
-- and every function uses a fixed search_path.
revoke all on function public.audits_check_insert() from public, anon, authenticated;
revoke all on function public.check_tracking_limit() from public, anon, authenticated;
revoke all on function public.create_agency_profile() from public, anon, authenticated;
revoke all on function public.handle_new_user() from public, anon, authenticated;
revoke all on function public.messages_check_insert() from public, anon, authenticated;
do $$
declare f record;
begin
  for f in select p.oid::regprocedure as sig from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname in ('touch_updated_at', 'leads_before_update', 'leads_clear_reasons', 'sbi_section', 'lead_feedback_copy_reason', 'size_band_range')
  loop
    execute format('alter function %s set search_path = public', f.sig);
  end loop;
end $$;
