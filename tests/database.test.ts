import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import { beforeAll, afterAll, describe, it, expect } from 'vitest';
let db: PGlite;
const breeder = '10000000-0000-4000-8000-000000000001',
  other = '10000000-0000-4000-8000-000000000002',
  exhibitor = '10000000-0000-4000-8000-000000000003',
  outsider = '10000000-0000-4000-8000-000000000004';
const org = '20000000-0000-4000-8000-000000000001',
  org2 = '20000000-0000-4000-8000-000000000002',
  animal = '50000000-0000-4000-8000-000000000001',
  animal2 = '50000000-0000-4000-8000-000000000002',
  species = '30000000-0000-4000-8000-000000000001';
async function as(user: string, sql: string) {
  await db.exec(
    `set role authenticated;select set_config('request.jwt.claim.sub','${user}',false);`,
  );
  try {
    return await db.query(sql);
  } finally {
    await db.exec('reset role');
  }
}
beforeAll(async () => {
  db = new PGlite();
  await db.exec(
    `create role anon nologin;create role authenticated nologin;create schema auth;create schema storage;create table auth.users(id uuid primary key,email text);create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;grant usage on schema auth to anon,authenticated;grant execute on function auth.uid() to anon,authenticated;create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);create table storage.objects(id uuid default gen_random_uuid(),bucket_id text,name text,owner_id text);alter table storage.objects enable row level security;grant usage on schema storage to authenticated;grant select,insert,delete on storage.objects to authenticated;create publication supabase_realtime;`,
  );
  await db.exec(
    readFileSync(
      new URL('../supabase/migrations/202612140001_foundation.sql', import.meta.url),
      'utf8',
    ),
  );
  await db.exec(
    readFileSync(
      new URL('../supabase/migrations/202612140002_storage_realtime.sql', import.meta.url),
      'utf8',
    ),
  );
  for (const [id, email] of [
    [breeder, 'breeder@test.local'],
    [other, 'other@test.local'],
    [exhibitor, 'exhibitor@test.local'],
    [outsider, 'outsider@test.local'],
  ])
    await db.query('insert into auth.users values($1,$2)', [id, email]);
  await db.exec(
    `insert into public.organizations(id,name) values('${org}','Farm A'),('${org2}','Farm B');insert into public.organization_members(organization_id,user_id,role) values('${org}','${breeder}','breeder'),('${org2}','${other}','breeder');insert into public.species(id,name) values('${species}','Swine');insert into public.animals(id,organization_id,species_id,name,identifier,sex) values('${animal}','${org}','${species}','Willow','A-1','female'),('${animal2}','${org2}','${species}','Copper','B-1','male');update public.profiles set role='exhibitor',adult_confirmed=true,onboarded=true where id in ('${exhibitor}','${outsider}');insert into public.animal_assignments(animal_id,exhibitor_id,approved_by) values('${animal}','${exhibitor}','${breeder}');`,
  );
});
afterAll(async () => {
  await db.close();
});
describe('migrations, tenant isolation and record ownership', () => {
  it('applies both real migrations and audits animal creation', async () => {
    const r = await db.query('select * from public.animal_events');
    expect(r.rows).toHaveLength(2);
  });
  it('isolates farms and hides profiles of others', async () => {
    expect((await as(breeder, 'select * from public.animals')).rows).toHaveLength(1);
    expect((await as(other, 'select * from public.animals')).rows).toHaveLength(1);
    expect((await as(exhibitor, 'select * from public.animals')).rows).toHaveLength(1);
    expect((await as(outsider, 'select * from public.animals')).rows).toHaveLength(0);
    expect((await as(exhibitor, 'select * from public.profiles')).rows).toHaveLength(1);
  });
  it('denies cross-farm insert and exhibitor identity edits', async () => {
    await expect(
      as(
        other,
        `insert into public.animals(organization_id,species_id,name,identifier,sex) values('${org}','${species}','Bad','Bad','male')`,
      ),
    ).rejects.toThrow();
    await expect(
      as(exhibitor, `update public.animals set name='Forged' where id='${animal}' returning id`),
    ).resolves.toMatchObject({ rows: [] });
  });
  it('allows assigned exhibitor weights and prevents forged authors or unrelated weights', async () => {
    await as(
      exhibitor,
      `insert into public.weight_records(animal_id,measured_on,weight,created_by) values('${animal}',current_date,200,'${exhibitor}')`,
    );
    await expect(
      as(
        exhibitor,
        `insert into public.weight_records(animal_id,measured_on,weight,created_by) values('${animal}',current_date-1,198,'${breeder}')`,
      ),
    ).rejects.toThrow();
    await expect(
      as(
        outsider,
        `insert into public.weight_records(animal_id,measured_on,weight,created_by) values('${animal}',current_date-1,198,'${outsider}')`,
      ),
    ).rejects.toThrow();
  });
  it('hides farm health and private notes from assigned exhibitors', async () => {
    await as(
      breeder,
      `insert into public.health_records(animal_id,kind,product,occurred_on,visibility,created_by) values('${animal}','note','Farm note',current_date,'farm','${breeder}'),('${animal}','vaccination','Shared record',current_date,'shared','${breeder}')`,
    );
    expect((await as(exhibitor, 'select * from public.health_records')).rows).toHaveLength(1);
    await as(
      exhibitor,
      `insert into public.journal_entries(animal_id,body,visibility,created_by) values('${animal}','Private preparation','private','${exhibitor}')`,
    );
    expect((await as(breeder, 'select * from public.journal_entries')).rows).toHaveLength(0);
  });
  it('creates a show transaction and blocks foreign farm entries', async () => {
    await as(
      exhibitor,
      `select public.create_show_entry('{"animal_id":"${animal}","name":"Fair","show_date":"2027-06-01","weigh_in_date":"2027-05-31","target_min":260,"target_max":290}')`,
    );
    expect((await as(exhibitor, 'select * from public.show_entries')).rows).toHaveLength(1);
    await expect(
      as(
        other,
        `select public.create_show_entry('{"animal_id":"${animal}","name":"Forged","show_date":"2027-06-01","weigh_in_date":"2027-05-31","target_min":260,"target_max":290}')`,
      ),
    ).rejects.toThrow();
  });
  it('enforces private storage folder authorization and safe malformed paths', async () => {
    await as(
      exhibitor,
      `insert into storage.objects(bucket_id,name,owner_id) values('animal-photos','${org}/${animal}/photo.webp','${exhibitor}')`,
    );
    await expect(
      as(
        other,
        `insert into storage.objects(bucket_id,name,owner_id) values('animal-photos','${org}/${animal}/bad.webp','${other}')`,
      ),
    ).rejects.toThrow();
    await expect(
      as(
        exhibitor,
        `insert into storage.objects(bucket_id,name,owner_id) values('animal-photos','bad/no-id/bad.webp','${exhibitor}')`,
      ),
    ).rejects.toThrow();
    expect((await as(other, 'select * from storage.objects')).rows).toHaveLength(0);
  });
  it('does not allow self-promotion or unrestricted messaging', async () => {
    await expect(as(exhibitor, "update public.profiles set role='breeder'")).rejects.toThrow();
    await expect(
      as(
        exhibitor,
        `insert into public.organization_members values('${org}','${exhibitor}','breeder',now())`,
      ),
    ).rejects.toThrow();
    await expect(
      as(
        exhibitor,
        `insert into public.conversations(animal_id,approved_at) values('${animal}',now())`,
      ),
    ).rejects.toThrow();
  });
  it('prevents cross-farm lineage and duplicate identifiers', async () => {
    await expect(
      as(breeder, `update public.animals set sire_id='${animal2}' where id='${animal}'`),
    ).rejects.toThrow();
    await expect(
      as(
        breeder,
        `insert into public.animals(organization_id,species_id,name,identifier,sex) values('${org}','${species}','Duplicate','A-1','female')`,
      ),
    ).rejects.toThrow();
  });
  it('revokes assignment access immediately while preserving breeder history', async () => {
    await as(breeder, `select public.assign_animal('${animal}','outsider@test.local')`);
    expect((await as(exhibitor, 'select * from public.animals')).rows).toHaveLength(0);
    expect((await as(exhibitor, 'select * from public.weight_records')).rows).toHaveLength(0);
    expect((await as(exhibitor, 'select * from storage.objects')).rows).toHaveLength(0);
    expect((await as(outsider, 'select * from public.animals')).rows).toHaveLength(1);
    expect((await as(breeder, 'select * from public.weight_records')).rows).toHaveLength(1);
  });
  it('archives without deleting history and prevents new observations', async () => {
    await as(breeder, `update public.animals set archived_at=now() where id='${animal}'`);
    expect((await as(outsider, 'select * from public.animals')).rows).toHaveLength(0);
    expect((await as(breeder, 'select * from public.weight_records')).rows).toHaveLength(1);
    await expect(
      as(
        breeder,
        `insert into public.weight_records(animal_id,measured_on,weight,created_by) values('${animal}',current_date-2,190,'${breeder}')`,
      ),
    ).rejects.toThrow();
  });
  it('denies unauthenticated farm reads and exhibitor official health writes', async () => {
    await db.exec('set role anon');
    try {
      await expect(db.query('select * from public.animals')).rejects.toThrow();
    } finally {
      await db.exec('reset role');
    }
    await expect(
      as(
        exhibitor,
        `insert into public.health_records(animal_id,kind,product,occurred_on,created_by) values('${animal}','note','Forged health',current_date,'${exhibitor}')`,
      ),
    ).rejects.toThrow();
  });
  it('atomically onboards once and requires adult pilot confirmation', async () => {
    const id = '10000000-0000-4000-8000-000000000005';
    await db.exec(`insert into auth.users values('${id}','new@test.local')`);
    await expect(
      as(
        id,
        `select public.complete_onboarding('{"display_name":"New","role":"breeder","farm_name":"New Farm","time_zone":"UTC","adult":false}')`,
      ),
    ).rejects.toThrow();
    await as(
      id,
      `select public.complete_onboarding('{"display_name":"New","role":"breeder","farm_name":"New Farm","time_zone":"UTC","adult":true}')`,
    );
    expect((await as(id, 'select * from public.organization_members')).rows).toHaveLength(1);
    await expect(
      as(
        id,
        `select public.complete_onboarding('{"display_name":"New","role":"breeder","farm_name":"Again","time_zone":"UTC","adult":true}')`,
      ),
    ).rejects.toThrow();
  });
});
