-- Optional operator inspection after applying all migrations to a development instance.
-- These SELECTs should show RLS enabled for every application table and a private bucket.
select tablename,rowsecurity from pg_tables where schemaname='public' order by tablename;
select schemaname,tablename,policyname,roles,cmd from pg_policies where schemaname in ('public','storage') order by tablename,policyname;
select id,public,file_size_limit,allowed_mime_types from storage.buckets where id='animal-photos';
select schemaname,tablename from pg_publication_tables where pubname='supabase_realtime' and schemaname='public';
-- Expected: messages and notifications are published; ordinary record tables are not.
-- Never run a broad service-role SELECT as a substitute for the authenticated RLS tests.
