'use client';
import { createContext, useContext, useMemo, useSyncExternalStore, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { mutate } from '@/app/actions';
import { demoSnapshot } from '@/lib/demo';
import type {
  Snapshot,
  Mutation,
  Result,
  Animal,
  Weight,
  Show,
  Task,
  Health,
  Journal,
  Photo,
} from '@/lib/types';
import {
  animalSchema,
  weightSchema,
  showSchema,
  healthSchema,
  noteSchema,
} from '@/lib/validations';
import { z } from 'zod';
type Context = {
  data: Snapshot;
  demo: boolean;
  pending: boolean;
  save: (kind: Mutation, input: unknown) => Promise<Result>;
  switchRole: () => void;
  reset: () => void;
};
const WorkspaceContext = createContext<Context | null>(null);
const KEY = 'breed-show-pro-demo-v1';
function subscribe(listener: () => void) {
  window.addEventListener('storage', listener);
  window.addEventListener('demo-updated', listener);
  return () => {
    window.removeEventListener('storage', listener);
    window.removeEventListener('demo-updated', listener);
  };
}
function readDemo() {
  try {
    return window.localStorage.getItem(KEY);
  } catch {
    return null;
  }
}
const serverDemo = () => null;
export function WorkspaceProvider({
  initial,
  demo,
  children,
}: {
  initial: Snapshot;
  demo: boolean;
  children: React.ReactNode;
}) {
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  const stored = useSyncExternalStore(subscribe, readDemo, serverDemo);
  const data = useMemo(() => {
    if (demo && stored) {
      try {
        const next = JSON.parse(stored);
        if (
          Array.isArray(next.animals) &&
          Array.isArray(next.weights) &&
          ['breeder', 'exhibitor'].includes(next.role)
        )
          return next as Snapshot;
      } catch {
        /* A corrupt demo snapshot falls back to the sample farm. */
      }
    }
    return initial;
  }, [stored, demo, initial]);
  const current = useMemo((): Snapshot => {
    if (!demo || data.role !== 'exhibitor') return demo ? data : initial;
    const assignments = data.assignments.filter(
      (a) => a.exhibitor_id === data.user_id && !a.revoked_at,
    );
    const animals = data.animals.filter(
      (a) => !a.archived_at && assignments.some((x) => x.animal_id === a.id),
    );
    const ids = new Set(animals.map((a) => a.id));
    const entries = data.entries.filter((e) => ids.has(e.animal_id));
    const shows = new Set(entries.map((e) => e.show_id));
    return {
      ...data,
      animals,
      assignments,
      entries,
      shows: data.shows.filter((s) => shows.has(s.id) || s.created_by === data.user_id),
      weights: data.weights.filter((w) => ids.has(w.animal_id)),
      health: data.health.filter((h) => ids.has(h.animal_id) && h.visibility === 'shared'),
      journals: data.journals.filter(
        (n) => ids.has(n.animal_id) && (n.created_by === data.user_id || n.visibility === 'shared'),
      ),
      photos: data.photos.filter((p) => ids.has(p.animal_id)),
      events: data.events.filter((e) => ids.has(e.animal_id)),
      tasks: [],
    };
  }, [data, demo, initial]);
  function commit(next: Snapshot) {
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
      window.dispatchEvent(new Event('demo-updated'));
    } catch {
      throw new Error(
        'Browser demo storage is full or unavailable. Export your records and reset the demo, or use a connected Supabase farm.',
      );
    }
  }
  async function save(kind: Mutation, input: unknown): Promise<Result> {
    if (!demo) {
      const result = await mutate(kind, input);
      if (result.ok) startTransition(() => router.refresh());
      return result;
    }
    try {
      const next = structuredClone(data);
      const id = crypto.randomUUID(),
        now = new Date().toISOString();
      if (kind === 'animal') {
        const a = animalSchema.parse(input);
        if (
          next.animals.some(
            (x) => x.id !== a.id && x.identifier.toLowerCase() === a.identifier.toLowerCase(),
          )
        )
          throw new Error('This animal identifier already exists.');
        const record = {
          ...a,
          id: a.id || id,
          organization_id: next.organization!.id,
          created_at: now,
          updated_at: now,
          archived_at: null,
        } as Animal;
        const index = next.animals.findIndex((x) => x.id === a.id);
        if (index >= 0) next.animals[index] = { ...next.animals[index], ...record };
        else next.animals.push(record);
        next.events.unshift({
          id: crypto.randomUUID(),
          animal_id: record.id,
          kind: index >= 0 ? 'updated' : 'created',
          description: `${record.name}’s record was ${index >= 0 ? 'updated' : 'created'}`,
          created_at: now,
        });
      } else if (kind === 'archive') {
        const v = z.object({ id: z.uuid(), archived: z.boolean() }).parse(input);
        next.animals = next.animals.map((a) =>
          a.id === v.id ? { ...a, archived_at: v.archived ? now : null } : a,
        );
      } else if (kind === 'weight') {
        const v = weightSchema.parse(input);
        if (
          next.weights.some((w) => w.animal_id === v.animal_id && w.measured_on === v.measured_on)
        )
          throw new Error('A weight already exists for this date.');
        next.weights.push({ ...v, id, created_by: next.user_id } as Weight);
      } else if (kind === 'show') {
        const v = showSchema.parse(input);
        next.shows.push({
          id,
          name: v.name,
          organization_id: next.animals.find((a) => a.id === v.animal_id)!.organization_id,
          location: v.location,
          show_date: v.show_date,
          weigh_in_date: v.weigh_in_date,
          created_by: next.user_id,
        } as Show);
        next.entries.push({
          id: crypto.randomUUID(),
          show_id: id,
          animal_id: v.animal_id,
          target_min: v.target_min,
          target_max: v.target_max,
          created_by: next.user_id,
        });
      } else if (kind === 'task') {
        const v = input as { id: string; completed: boolean };
        next.tasks = next.tasks.map((t) =>
          t.id === v.id ? { ...t, completed_at: v.completed ? now : null } : t,
        ) as Task[];
      } else if (kind === 'health')
        next.health.unshift({
          ...healthSchema.parse(input),
          id,
          created_by: next.user_id,
        } as Health);
      else if (kind === 'note')
        next.journals.unshift({
          ...noteSchema.parse(input),
          id,
          created_by: next.user_id,
          created_at: now,
        } as Journal);
      else if (kind === 'photo')
        next.photos.unshift({ ...(input as Photo), id, created_by: next.user_id });
      else if (kind === 'assign') {
        const v = z.object({ animal_id: z.uuid(), email: z.email() }).parse(input);
        next.assignments = next.assignments.filter((x) => x.animal_id !== v.animal_id);
        next.assignments.push({
          id,
          animal_id: v.animal_id,
          exhibitor_id: next.user_id,
          revoked_at: null,
        });
        next.animals = next.animals.map((a) =>
          a.id === v.animal_id ? { ...a, status: 'assigned' } : a,
        );
      }
      commit(next);
      return { ok: true };
    } catch (e) {
      return {
        ok: false,
        error:
          e instanceof z.ZodError
            ? e.issues[0].message
            : e instanceof Error
              ? e.message
              : 'Could not save the record.',
      };
    }
  }
  return (
    <WorkspaceContext.Provider
      value={{
        data: current,
        demo,
        pending,
        save,
        switchRole: () =>
          commit({ ...data, role: data.role === 'breeder' ? 'exhibitor' : 'breeder' }),
        reset: () => commit(demoSnapshot()),
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
}
export function useWorkspace() {
  const context = useContext(WorkspaceContext);
  if (!context) throw new Error('Workspace is missing');
  return context;
}
