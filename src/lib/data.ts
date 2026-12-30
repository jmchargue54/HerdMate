import 'server-only';
import { redirect } from 'next/navigation';
import { serverClient } from './supabase/server';
import { isConfigured } from './supabase/config';
import { demoSnapshot } from './demo';
import type { Snapshot } from './types';
export async function getContext() {
  const db = await serverClient();
  const {
    data: { user },
    error,
  } = await db.auth.getUser();
  if (error || !user) redirect('/sign-in');
  const { data: profile, error: profileError } = await db
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single();
  if (profileError) throw new Error('Unable to load profile. Apply the database migrations first.');
  if (!profile.onboarded) redirect('/onboarding');
  const { data: members, error: memberError } = await db
    .from('organization_members')
    .select('organization_id,role,organizations(*)')
    .eq('user_id', user.id)
    .order('created_at')
    .limit(1);
  if (memberError) throw new Error('Unable to load farm membership.');
  const member = members?.[0];
  return {
    db,
    user,
    profile,
    organization: member?.organizations as unknown as Snapshot['organization'],
    role: member?.role === 'breeder' ? ('breeder' as const) : ('exhibitor' as const),
  };
}
export async function loadSnapshot(): Promise<Snapshot> {
  if (!isConfigured()) return demoSnapshot();
  const { db, user, profile, organization, role } = await getContext();
  // RLS restricts every result. Farm breeders use their first farm; exhibitors see active assignments.
  let animalQuery = db.from('animals').select('*').order('name').limit(1000);
  if (role === 'breeder' && organization)
    animalQuery = animalQuery.eq('organization_id', organization.id);
  const animals = await animalQuery;
  if (animals.error) throw new Error('Unable to load animals.');
  const ids = animals.data.map((a) => a.id);
  const query = (table: string, order?: string) => {
    if (!ids.length) return Promise.resolve({ data: [], error: null });
    let q = db.from(table).select('*').in('animal_id', ids);
    if (order) q = q.order(order, { ascending: false });
    return q.limit(1000);
  };
  const results = await Promise.all([
    query('weight_records', 'measured_on'),
    db.from('shows').select('*').order('show_date').limit(200),
    query('show_entries'),
    role === 'breeder'
      ? db
          .from('tasks')
          .select('*')
          .eq('organization_id', organization!.id)
          .order('due_on')
          .limit(200)
      : Promise.resolve({ data: [], error: null }),
    query('health_records', 'occurred_on'),
    query('animal_events', 'created_at'),
    query('photos', 'created_at'),
    query('journal_entries', 'created_at'),
    query('animal_assignments'),
    db.from('species').select('*'),
    db.from('breeds').select('*'),
  ]);
  if (results.some((r) => r.error))
    throw new Error('Unable to load farm records. Check database setup and access policies.');
  const [
    weights,
    shows,
    entries,
    tasks,
    health,
    events,
    photos,
    journals,
    assignments,
    species,
    breeds,
  ] = results.map((r) => r.data ?? []);
  const signedPhotos = await Promise.all(
    photos.map(async (p) => {
      const { data } = await db.storage.from('animal-photos').createSignedUrl(p.storage_path, 3600);
      return { ...p, url: data?.signedUrl };
    }),
  );
  return {
    role,
    user_id: user.id,
    display_name: profile.display_name,
    time_zone: organization?.time_zone || profile.time_zone,
    organization,
    animals: animals.data,
    weights,
    shows,
    entries,
    tasks,
    health,
    events,
    photos: signedPhotos,
    journals,
    assignments,
    species,
    breeds,
  } as Snapshot;
}
