import type { Animal, Snapshot } from '@/lib/types';
export function canManageAnimal(s: Snapshot, a: Animal) {
  return s.role === 'breeder' && s.organization?.id === a.organization_id;
}
export function canRecordWeight(s: Snapshot, a: Animal) {
  return (
    !a.archived_at &&
    (canManageAnimal(s, a) ||
      s.assignments.some(
        (x) => x.animal_id === a.id && x.exhibitor_id === s.user_id && !x.revoked_at,
      ))
  );
}
