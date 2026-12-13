-- "Bewaard": an agency saves a lead to come back to; the step after Nieuw.
alter type public.lead_status add value if not exists 'saved' after 'new';
