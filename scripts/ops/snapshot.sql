-- Single transaction snapshot. Only the identity mapping belongs in the archive.
select jsonb_build_object(
  'users', coalesce((select jsonb_agg(jsonb_build_object('id',id,'email',email) order by id) from auth.users),'[]'),
  'books', coalesce((select jsonb_agg(b order by id) from public.books b),'[]'),
  'wishes', coalesce((select jsonb_agg(w order by id) from public.series_wishes w),'[]'),
  'goals', coalesce((select jsonb_agg(g order by user_id,year) from public.reading_goals g),'[]'),
  'objects', coalesce((select jsonb_agg(jsonb_build_object('path',name,'type',metadata->>'mimetype',
   'size',(metadata->>'size')::bigint,'owner',owner_id,'updated',updated_at,'version',version) order by name)
   from storage.objects where bucket_id='book-covers'),'[]'),
  'migrations',(select jsonb_agg(version order by version) from supabase_migrations.schema_migrations),
  'private',(select not public from storage.buckets where id='book-covers')
) as snapshot;
