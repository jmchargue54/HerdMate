insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('animal-photos','animal-photos',false,2097152,array['image/jpeg','image/png','image/webp']) on conflict(id) do nothing;
-- UUID parsing is guarded: malformed object paths never raise cast errors.
create function private.path_animal(path text) returns uuid language plpgsql immutable set search_path='' as $$begin return split_part(path,'/',2)::uuid;exception when invalid_text_representation then return null;end$$;
create function private.valid_photo_path(path text) returns boolean language sql stable security definer set search_path='' as $$select exists(select 1 from public.animals a where a.id=private.path_animal(path) and split_part(path,'/',1)=a.organization_id::text and array_length(string_to_array(path,'/'),1)=3 and split_part(path,'/',3)<>'')$$;
revoke all on function private.path_animal(text),private.valid_photo_path(text) from public;
grant execute on function private.path_animal(text),private.valid_photo_path(text) to authenticated;
create policy photo_objects_read on storage.objects for select to authenticated using(bucket_id='animal-photos' and private.valid_photo_path(name) and private.can_read(private.path_animal(name)));
create policy photo_objects_insert on storage.objects for insert to authenticated with check(bucket_id='animal-photos' and private.valid_photo_path(name) and private.can_record(private.path_animal(name)) and owner_id=auth.uid()::text);
-- Users can clean up their own unreferenced failed uploads; referenced history is immutable.
create policy photo_objects_cleanup on storage.objects for delete to authenticated using(bucket_id='animal-photos' and owner_id=auth.uid()::text and private.can_record(private.path_animal(name)) and not exists(select 1 from public.photos p where p.storage_path=name));
-- Only messages/notifications are published; record tracking stays request based.
alter publication supabase_realtime add table public.messages,public.notifications;
