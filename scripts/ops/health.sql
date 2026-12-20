select
 (select not public from storage.buckets where id='book-covers') as private,
 (select count(*) from pg_class where relnamespace='public'::regnamespace and relrowsecurity
  and relname in ('books','reading_goals','series_wishes','metadata_provider_requests','metadata_provider_state','metadata_lookup_limits')) as protected_tables,
 (select count(*) from public.books b where b.cover->>'source'='Upload' and not exists (
   select 1 from storage.objects o where o.bucket_id='book-covers' and o.name=b.cover->>'path' and o.owner_id=b.user_id::text)) as missing,
 (select count(*) from storage.objects o where o.bucket_id='book-covers' and o.created_at<now()-interval '24 hours'
  and not exists (select 1 from public.books b where b.cover->>'path'=o.name)) as orphans;
