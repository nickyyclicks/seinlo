-- Two signals seen on a company's own homepage, so leads can follow what an agency does (not only
-- websites and SEO): no video ("Geen video") and few or no links to social media ("Social media").
alter type public.signal_type add value if not exists 'video';
alter type public.signal_type add value if not exists 'social';
