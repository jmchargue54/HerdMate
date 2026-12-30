export type Role = 'breeder' | 'exhibitor';
export const statuses = [
  'active',
  'open',
  'bred',
  'pregnant',
  'farrowed',
  'available',
  'assigned',
  'retired',
] as const;
export type AnimalStatus = (typeof statuses)[number];
export interface Animal {
  id: string;
  organization_id: string;
  species_id: string;
  breed_id: string | null;
  name: string;
  identifier: string;
  sex: 'female' | 'male' | 'unknown';
  status: AnimalStatus;
  birth_date: string | null;
  acquisition_date: string | null;
  sire_id: string | null;
  dam_id: string | null;
  location: string;
  species_attributes: Record<string, string>;
  notes: string;
  archived_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface Weight {
  id: string;
  animal_id: string;
  measured_on: string;
  weight: number;
  note: string;
  created_by: string;
}
export interface Show {
  id: string;
  organization_id: string;
  name: string;
  location: string;
  show_date: string;
  weigh_in_date: string;
  created_by: string;
}
export interface ShowEntry {
  id: string;
  show_id: string;
  animal_id: string;
  target_min: number;
  target_max: number;
  created_by: string;
}
export interface Task {
  id: string;
  organization_id: string;
  animal_id: string | null;
  title: string;
  due_on: string;
  completed_at: string | null;
}
export interface Health {
  id: string;
  animal_id: string;
  kind: string;
  product: string;
  occurred_on: string;
  next_due_on: string | null;
  note: string;
  visibility: 'shared' | 'farm';
  created_by: string;
}
export interface Event {
  id: string;
  animal_id: string;
  kind: string;
  description: string;
  created_at: string;
}
export interface Photo {
  id: string;
  animal_id: string;
  storage_path: string;
  caption: string;
  url?: string;
  created_by: string;
}
export interface Journal {
  id: string;
  animal_id: string;
  body: string;
  visibility: 'private' | 'shared';
  created_by: string;
  created_at: string;
}
export interface Assignment {
  id: string;
  animal_id: string;
  exhibitor_id: string;
  revoked_at: string | null;
}
export interface Snapshot {
  role: Role;
  user_id: string;
  display_name: string;
  time_zone: string;
  organization: { id: string; name: string; time_zone: string } | null;
  animals: Animal[];
  weights: Weight[];
  shows: Show[];
  entries: ShowEntry[];
  tasks: Task[];
  health: Health[];
  events: Event[];
  photos: Photo[];
  journals: Journal[];
  assignments: Assignment[];
  species: { id: string; name: string; attributes: string[] }[];
  breeds: { id: string; species_id: string; name: string }[];
}
export type Mutation =
  'animal' | 'archive' | 'weight' | 'show' | 'task' | 'health' | 'note' | 'assign' | 'photo';
export type Result = { ok: true; data?: unknown } | { ok: false; error: string };
