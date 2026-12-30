'use server';
import { z } from 'zod';
import { unstable_rethrow } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { getContext } from '@/lib/data';
import {
  animalSchema,
  weightSchema,
  showSchema,
  healthSchema,
  noteSchema,
} from '@/lib/validations';
import type { Mutation, Result } from '@/lib/types';
import { isConfigured } from '@/lib/supabase/config';
function fail(error: { message: string; code?: string }) {
  if (error.code === 'P0001' && error.message === 'No eligible adult exhibitor account found')
    throw new Error(
      'No onboarded adult exhibitor account matches that email. Ask the exhibitor to complete registration first.',
    );
  if (error.code === '23505') throw new Error('This identifier or weight date already exists.');
  if (error.code === '42501') throw new Error('You do not have permission to make this change.');
  throw new Error('The record could not be saved. Check the values and your access.');
}
export async function mutate(kind: Mutation, input: unknown): Promise<Result> {
  try {
    if (!isConfigured())
      return { ok: false, error: 'Demo changes are saved in this browser only.' };
    const { db, user, organization, role } = await getContext();
    const breeder = () => {
      if (role !== 'breeder' || !organization) throw new Error('Breeder access is required.');
    };
    async function access(id: string, manage = false) {
      const { data, error } = await db
        .from('animals')
        .select('id,organization_id,archived_at')
        .eq('id', id)
        .single();
      if (error || !data) throw new Error('Animal not found or access denied.');
      if (data.archived_at) throw new Error('Restore this animal before adding records.');
      if (manage) {
        breeder();
        if (data.organization_id !== organization!.id) throw new Error('Farm access denied.');
      }
      return data;
    }
    if (kind === 'animal') {
      breeder();
      const a = animalSchema.parse(input);
      if (a.id) await access(a.id, true);
      const { id, ...values } = a;
      const q = id
        ? db.from('animals').update(values).eq('id', id)
        : db.from('animals').insert({ ...values, organization_id: organization!.id });
      const { error } = await q;
      if (error) fail(error);
    } else if (kind === 'archive') {
      breeder();
      const v = z.object({ id: z.uuid(), archived: z.boolean() }).parse(input);
      const { error } = await db
        .from('animals')
        .update({ archived_at: v.archived ? new Date().toISOString() : null })
        .eq('id', v.id)
        .eq('organization_id', organization!.id);
      if (error) fail(error);
    } else if (kind === 'weight') {
      const v = weightSchema.parse(input);
      await access(v.animal_id);
      const { error } = await db.from('weight_records').insert({ ...v, created_by: user.id });
      if (error) fail(error);
    } else if (kind === 'show') {
      const v = showSchema.parse(input);
      await access(v.animal_id);
      const { error } = await db.rpc('create_show_entry', { payload: v });
      if (error) fail(error);
    } else if (kind === 'task') {
      breeder();
      const v = z.object({ id: z.uuid(), completed: z.boolean() }).parse(input);
      const { error } = await db
        .from('tasks')
        .update({ completed_at: v.completed ? new Date().toISOString() : null })
        .eq('id', v.id)
        .eq('organization_id', organization!.id);
      if (error) fail(error);
    } else if (kind === 'health') {
      breeder();
      const v = healthSchema.parse(input);
      await access(v.animal_id, true);
      const { error } = await db.from('health_records').insert({ ...v, created_by: user.id });
      if (error) fail(error);
    } else if (kind === 'note') {
      const v = noteSchema.parse(input);
      await access(v.animal_id);
      const { error } = await db.from('journal_entries').insert({ ...v, created_by: user.id });
      if (error) fail(error);
    } else if (kind === 'assign') {
      breeder();
      const v = z.object({ animal_id: z.uuid(), email: z.email() }).parse(input);
      await access(v.animal_id, true);
      const { error } = await db.rpc('assign_animal', {
        animal: v.animal_id,
        exhibitor_email: v.email,
      });
      if (error) fail(error);
    } else if (kind === 'photo') {
      const v = z
        .object({
          animal_id: z.uuid(),
          storage_path: z.string().min(1).max(300),
          caption: z.string().max(200),
        })
        .parse(input);
      const animal = await access(v.animal_id);
      if (!v.storage_path.startsWith(`${animal.organization_id}/${animal.id}/`))
        throw new Error('Invalid photo path.');
      const { error } = await db.from('photos').insert({ ...v, created_by: user.id });
      if (error) fail(error);
    } else throw new Error('Unsupported action.');
    revalidatePath('/', 'layout');
    return { ok: true };
  } catch (e) {
    unstable_rethrow(e);
    if (e instanceof z.ZodError)
      return {
        ok: false,
        error: e.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; '),
      };
    return { ok: false, error: e instanceof Error ? e.message : 'Unable to save the record.' };
  }
}
