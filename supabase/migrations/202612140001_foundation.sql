-- HerdMate: core records. All application writes use the caller JWT.
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

create table public.profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 display_name text not null default '', role text check(role in ('breeder','exhibitor')),
 time_zone text not null default 'America/Los_Angeles', adult_confirmed boolean not null default false,
 onboarded boolean not null default false, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.organizations(id uuid primary key default gen_random_uuid(),name text not null check(length(name) between 1 and 100),time_zone text not null default 'America/Los_Angeles',created_at timestamptz not null default now(),updated_at timestamptz not null default now());
create table public.organization_members(organization_id uuid references public.organizations(id),user_id uuid references public.profiles(id),role text not null check(role in ('breeder')),created_at timestamptz not null default now(),primary key(organization_id,user_id));
create table public.species(id uuid primary key default gen_random_uuid(),name text not null unique,attributes jsonb not null default '[]',gestation_days integer);
create table public.breeds(id uuid primary key default gen_random_uuid(),species_id uuid not null references public.species(id),name text not null,unique(species_id,name),unique(id,species_id));
create table public.animals(
 id uuid primary key default gen_random_uuid(),organization_id uuid not null references public.organizations(id),species_id uuid not null references public.species(id),breed_id uuid,
 name text not null check(length(name) between 1 and 100),identifier text not null check(length(identifier) between 1 and 50),
 sex text not null check(sex in ('female','male','unknown')),status text not null default 'active' check(status in ('active','open','bred','pregnant','farrowed','available','assigned','retired')),
 birth_date date check(birth_date<=current_date),acquisition_date date check(acquisition_date<=current_date),sire_id uuid,dam_id uuid,
 location text not null default '',species_attributes jsonb not null default '{}',notes text not null default '',archived_at timestamptz,
 created_at timestamptz not null default now(),updated_at timestamptz not null default now(),
 unique(organization_id,identifier),unique(id,organization_id),unique(id,organization_id,species_id),
 foreign key(breed_id,species_id) references public.breeds(id,species_id),
 foreign key(sire_id,organization_id,species_id) references public.animals(id,organization_id,species_id),
 foreign key(dam_id,organization_id,species_id) references public.animals(id,organization_id,species_id),
 check(id is distinct from sire_id and id is distinct from dam_id),check(sire_id is null or sire_id is distinct from dam_id),check(jsonb_typeof(species_attributes)='object')
);
create table public.animal_assignments(id uuid primary key default gen_random_uuid(),animal_id uuid not null references public.animals(id),exhibitor_id uuid not null references public.profiles(id),approved_by uuid not null references public.profiles(id),revoked_at timestamptz,created_at timestamptz not null default now(),updated_at timestamptz not null default now());
create unique index one_active_assignment on public.animal_assignments(animal_id) where revoked_at is null;
create table public.weight_records(id uuid primary key default gen_random_uuid(),animal_id uuid not null references public.animals(id),measured_on date not null check(measured_on<=current_date),weight numeric(8,2) not null check(weight>0 and weight<=5000),note text not null default '',created_by uuid not null references public.profiles(id),created_at timestamptz not null default now(),updated_at timestamptz not null default now(),unique(animal_id,measured_on));
create table public.health_records(id uuid primary key default gen_random_uuid(),animal_id uuid not null references public.animals(id),kind text not null check(kind in ('vaccination','medication','treatment','vet visit','note')),product text not null,occurred_on date not null check(occurred_on<=current_date),next_due_on date,note text not null default '',visibility text not null default 'shared' check(visibility in ('shared','farm')),created_by uuid not null references public.profiles(id),created_at timestamptz not null default now(),updated_at timestamptz not null default now());
create table public.animal_events(id uuid primary key default gen_random_uuid(),animal_id uuid not null references public.animals(id),kind text not null,description text not null,actor_id uuid references public.profiles(id),created_at timestamptz not null default now());
create table public.photos(id uuid primary key default gen_random_uuid(),animal_id uuid not null references public.animals(id),storage_path text not null unique,caption text not null default '',created_by uuid not null references public.profiles(id),created_at timestamptz not null default now(),updated_at timestamptz not null default now());
create table public.journal_entries(id uuid primary key default gen_random_uuid(),animal_id uuid not null references public.animals(id),body text not null check(length(body) between 1 and 3000),visibility text not null check(visibility in ('private','shared')),created_by uuid not null references public.profiles(id),created_at timestamptz not null default now(),updated_at timestamptz not null default now());
create table public.shows(id uuid primary key default gen_random_uuid(),organization_id uuid not null references public.organizations(id),name text not null,location text not null default '',show_date date not null,weigh_in_date date not null,created_by uuid not null references public.profiles(id),created_at timestamptz not null default now(),updated_at timestamptz not null default now(),check(weigh_in_date<=show_date));
create table public.show_entries(id uuid primary key default gen_random_uuid(),show_id uuid not null references public.shows(id),animal_id uuid not null references public.animals(id),target_min numeric(8,2) not null check(target_min>0),target_max numeric(8,2) not null check(target_max>=target_min and target_max<=5000),created_by uuid not null references public.profiles(id),created_at timestamptz not null default now(),updated_at timestamptz not null default now(),unique(show_id,animal_id));
create table public.tasks(id uuid primary key default gen_random_uuid(),organization_id uuid not null references public.organizations(id),animal_id uuid,title text not null,due_on date not null,completed_at timestamptz,created_at timestamptz not null default now(),updated_at timestamptz not null default now(),foreign key(animal_id,organization_id) references public.animals(id,organization_id));
create table public.notifications(id uuid primary key default gen_random_uuid(),user_id uuid not null references public.profiles(id),title text not null,read_at timestamptz,created_at timestamptz not null default now());
-- Messaging deliberately has no client insert policies until guardian/moderation rules are approved.
create table public.conversations(id uuid primary key default gen_random_uuid(),animal_id uuid not null references public.animals(id),approved_at timestamptz,created_at timestamptz not null default now());
create table public.conversation_members(conversation_id uuid references public.conversations(id),user_id uuid references public.profiles(id),primary key(conversation_id,user_id));
create table public.messages(id uuid primary key default gen_random_uuid(),conversation_id uuid not null references public.conversations(id),sender_id uuid not null references public.profiles(id),body text not null check(length(body) between 1 and 4000),created_at timestamptz not null default now());

create function private.is_breeder(org uuid) returns boolean language sql stable security definer set search_path='' as $$select exists(select 1 from public.organization_members where organization_id=org and user_id=auth.uid() and role='breeder')$$;
create function private.manages(animal uuid) returns boolean language sql stable security definer set search_path='' as $$select exists(select 1 from public.animals a where a.id=animal and private.is_breeder(a.organization_id))$$;
create function private.can_read(animal uuid) returns boolean language sql stable security definer set search_path='' as $$select private.manages(animal) or exists(select 1 from public.animal_assignments aa join public.animals a on a.id=aa.animal_id where aa.animal_id=animal and aa.exhibitor_id=auth.uid() and aa.revoked_at is null and a.archived_at is null)$$;
create function private.can_record(animal uuid) returns boolean language sql stable security definer set search_path='' as $$select private.can_read(animal) and exists(select 1 from public.animals where id=animal and archived_at is null)$$;
create function private.read_show(show uuid) returns boolean language sql stable security definer set search_path='' as $$select exists(select 1 from public.shows where id=show and (private.is_breeder(organization_id) or created_by=auth.uid())) or exists(select 1 from public.show_entries where show_id=show and private.can_read(animal_id))$$;
create function private.read_conversation(conversation uuid) returns boolean language sql stable security definer set search_path='' as $$select exists(select 1 from public.conversation_members cm join public.conversations c on c.id=cm.conversation_id where c.id=conversation and c.approved_at is not null and cm.user_id=auth.uid() and private.can_read(c.animal_id))$$;
revoke all on all functions in schema private from public;
grant execute on all functions in schema private to authenticated;

create function public.handle_new_user() returns trigger language plpgsql security definer set search_path='' as $$begin insert into public.profiles(id) values(new.id);return new;end$$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();
create function public.touch_updated_at() returns trigger language plpgsql set search_path='' as $$begin new.updated_at=now();return new;end$$;
do $$declare t text;begin foreach t in array array['profiles','organizations','animals','animal_assignments','weight_records','health_records','photos','journal_entries','shows','show_entries','tasks'] loop execute format('create trigger touch before update on public.%I for each row execute function public.touch_updated_at()',t);end loop;end$$;
create function private.audit_animal() returns trigger language plpgsql security definer set search_path='' as $$begin
 insert into public.animal_events(animal_id,kind,description,actor_id) values(new.id,case when TG_OP='INSERT' then 'created' when old.archived_at is distinct from new.archived_at then 'archive' else 'updated' end,case when TG_OP='INSERT' then new.name||' was added to the herd' when new.archived_at is not null then new.name||' was archived' else new.name||'’s official record was updated' end,auth.uid());return new;end$$;
create trigger audit_animal after insert or update on public.animals for each row execute function private.audit_animal();

-- Onboarding and assignment are atomic, tightly scoped security-definer entry points.
create function public.complete_onboarding(payload jsonb) returns void language plpgsql security definer set search_path='' as $$declare org uuid;begin
 if auth.uid() is null then raise exception 'Authentication required';end if;
 perform 1 from public.profiles where id=auth.uid() and onboarded=false for update;if not found then raise exception 'Onboarding is already complete';end if;
 if coalesce(payload->>'role','') not in ('breeder','exhibitor') or coalesce((payload->>'adult')::boolean,false)=false then raise exception 'This pilot is limited to adults';end if;
 if length(trim(coalesce(payload->>'display_name',''))) not between 1 and 100 then raise exception 'Name is required';end if;
 if not exists(select 1 from pg_timezone_names where name=payload->>'time_zone') then raise exception 'Invalid time zone';end if;
 if payload->>'role'='breeder' then
 insert into public.organizations(name,time_zone) values(trim(payload->>'farm_name'),payload->>'time_zone') returning id into org;
 insert into public.organization_members(organization_id,user_id,role) values(org,auth.uid(),'breeder');end if;
 update public.profiles set display_name=trim(payload->>'display_name'),role=payload->>'role',adult_confirmed=true,time_zone=payload->>'time_zone',onboarded=true where id=auth.uid();
 end$$;
create function public.assign_animal(animal uuid,exhibitor_email text) returns void language plpgsql security definer set search_path='' as $$declare exhibitor uuid;begin
 if not private.manages(animal) or not private.can_record(animal) then raise exception 'Breeder access required' using errcode='42501';end if;
 select p.id into exhibitor from public.profiles p join auth.users u on u.id=p.id where lower(u.email)=lower(trim(exhibitor_email)) and p.role='exhibitor' and p.onboarded and p.adult_confirmed;
 if exhibitor is null then raise exception 'No eligible adult exhibitor account found';end if;
 perform 1 from public.animals where id=animal for update;
 update public.animal_assignments set revoked_at=now() where animal_id=animal and revoked_at is null;
 insert into public.animal_assignments(animal_id,exhibitor_id,approved_by) values(animal,exhibitor,auth.uid());
 update public.animals set status='assigned' where id=animal;
 end$$;
create function public.create_show_entry(payload jsonb) returns uuid language plpgsql security invoker set search_path='' as $$declare show_id uuid;org uuid;begin
 if not private.can_record((payload->>'animal_id')::uuid) then raise exception 'Animal access required' using errcode='42501';end if;
 select organization_id into org from public.animals where id=(payload->>'animal_id')::uuid;
 insert into public.shows(organization_id,name,location,show_date,weigh_in_date,created_by) values(org,payload->>'name',coalesce(payload->>'location',''),(payload->>'show_date')::date,(payload->>'weigh_in_date')::date,auth.uid()) returning id into show_id;
 insert into public.show_entries(show_id,animal_id,target_min,target_max,created_by) values(show_id,(payload->>'animal_id')::uuid,(payload->>'target_min')::numeric,(payload->>'target_max')::numeric,auth.uid());return show_id;
 end$$;
revoke all on function public.complete_onboarding(jsonb),public.assign_animal(uuid,text),public.create_show_entry(jsonb),public.handle_new_user(),public.touch_updated_at() from public;
grant execute on function public.complete_onboarding(jsonb),public.assign_animal(uuid,text),public.create_show_entry(jsonb) to authenticated;

-- Explicit grants plus RLS: no ordinary hard deletes.
-- Supabase projects may have broad default privileges; reset them explicitly.
revoke all on all tables in schema public from anon,authenticated;
grant select on all tables in schema public to authenticated;
grant select on public.species,public.breeds to anon;
grant insert,update on public.animals,public.tasks to authenticated;
grant insert on public.weight_records,public.health_records,public.journal_entries,public.photos,public.shows,public.show_entries to authenticated;
grant update(display_name,time_zone) on public.profiles to authenticated;
grant update(read_at) on public.notifications to authenticated;
do $$declare t text;begin for t in select tablename from pg_tables where schemaname='public' loop execute format('alter table public.%I enable row level security',t);end loop;end$$;
create policy own_profile on public.profiles for select to authenticated using(id=auth.uid());
create policy edit_profile on public.profiles for update to authenticated using(id=auth.uid()) with check(id=auth.uid());
create policy farm_read on public.organizations for select to authenticated using(private.is_breeder(id));
create policy members_read on public.organization_members for select to authenticated using(user_id=auth.uid() or private.is_breeder(organization_id));
create policy species_read on public.species for select to anon,authenticated using(true);
create policy breeds_read on public.breeds for select to anon,authenticated using(true);
create policy animal_read on public.animals for select to authenticated using(private.can_read(id));
create policy animal_insert on public.animals for insert to authenticated with check(private.is_breeder(organization_id));
create policy animal_update on public.animals for update to authenticated using(private.is_breeder(organization_id)) with check(private.is_breeder(organization_id));
create policy assignment_read on public.animal_assignments for select to authenticated using(private.manages(animal_id) or (exhibitor_id=auth.uid() and revoked_at is null));
create policy weights_read on public.weight_records for select to authenticated using(private.can_read(animal_id));
create policy weights_insert on public.weight_records for insert to authenticated with check(private.can_record(animal_id) and created_by=auth.uid());
create policy health_read on public.health_records for select to authenticated using(private.manages(animal_id) or (visibility='shared' and private.can_read(animal_id)));
create policy health_insert on public.health_records for insert to authenticated with check(private.manages(animal_id) and private.can_record(animal_id) and created_by=auth.uid());
create policy events_read on public.animal_events for select to authenticated using(private.can_read(animal_id));
create policy notes_read on public.journal_entries for select to authenticated using(private.can_read(animal_id) and (created_by=auth.uid() or visibility='shared'));
create policy notes_insert on public.journal_entries for insert to authenticated with check(private.can_record(animal_id) and created_by=auth.uid());
create policy photos_read on public.photos for select to authenticated using(private.can_read(animal_id));
create policy photos_insert on public.photos for insert to authenticated with check(private.can_record(animal_id) and created_by=auth.uid() and exists(select 1 from public.animals a where a.id=animal_id and storage_path like a.organization_id::text||'/'||a.id::text||'/%'));
create policy shows_read on public.shows for select to authenticated using(created_by=auth.uid() or private.is_breeder(organization_id) or private.read_show(id));
create policy shows_insert on public.shows for insert to authenticated with check(created_by=auth.uid() and (private.is_breeder(organization_id) or exists(select 1 from public.animal_assignments aa join public.animals a on a.id=aa.animal_id where a.organization_id=shows.organization_id and aa.exhibitor_id=auth.uid() and aa.revoked_at is null and a.archived_at is null)));
create policy entries_read on public.show_entries for select to authenticated using(private.can_read(animal_id));
create policy entries_insert on public.show_entries for insert to authenticated with check(private.can_record(animal_id) and created_by=auth.uid() and exists(select 1 from public.shows s join public.animals a on a.organization_id=s.organization_id where s.id=show_id and a.id=animal_id and (s.created_by=auth.uid() or private.is_breeder(s.organization_id))));
create policy tasks_read on public.tasks for select to authenticated using(private.is_breeder(organization_id));
create policy tasks_insert on public.tasks for insert to authenticated with check(private.is_breeder(organization_id));
create policy tasks_update on public.tasks for update to authenticated using(private.is_breeder(organization_id)) with check(private.is_breeder(organization_id));
create policy notification_read on public.notifications for select to authenticated using(user_id=auth.uid());
create policy notification_update on public.notifications for update to authenticated using(user_id=auth.uid()) with check(user_id=auth.uid());
create policy conversation_read on public.conversations for select to authenticated using(private.read_conversation(id));
create policy conversation_member_read on public.conversation_members for select to authenticated using(private.read_conversation(conversation_id));
create policy message_read on public.messages for select to authenticated using(private.read_conversation(conversation_id));

create index animals_status on public.animals(organization_id,status,archived_at);
create index animals_species on public.animals(species_id,breed_id);
create index assignments_exhibitor on public.animal_assignments(exhibitor_id,revoked_at);
create index weights_date on public.weight_records(animal_id,measured_on desc);
create index health_due on public.health_records(animal_id,next_due_on);
create index events_date on public.animal_events(animal_id,created_at desc);
create index tasks_due on public.tasks(organization_id,due_on);
create index shows_date on public.shows(organization_id,show_date);
create index entries_animal on public.show_entries(animal_id);
create index photos_animal on public.photos(animal_id);
create index notes_animal on public.journal_entries(animal_id,created_at desc);
create index messages_conversation on public.messages(conversation_id,created_at);
create index members_user on public.organization_members(user_id);
create index notifications_user on public.notifications(user_id,created_at);
