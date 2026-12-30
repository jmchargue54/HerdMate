import { z } from 'zod';
import { statuses } from '@/lib/types';
const date = z.iso.date();
const pastDate = date.refine(
  (v) => v <= new Date().toISOString().slice(0, 10),
  'Date cannot be in the future',
);
const optionalId = z.union([z.uuid(), z.literal('')]).transform((v) => v || null);
export const animalSchema = z
  .object({
    id: z.uuid().optional(),
    name: z.string().trim().min(1).max(100),
    identifier: z.string().trim().min(1).max(50),
    species_id: z.uuid(),
    breed_id: optionalId,
    sex: z.enum(['female', 'male', 'unknown']),
    status: z.enum(statuses),
    birth_date: z.union([pastDate, z.literal('')]).transform((v) => v || null),
    acquisition_date: z.union([pastDate, z.literal('')]).transform((v) => v || null),
    sire_id: optionalId,
    dam_id: optionalId,
    location: z.string().trim().max(100),
    notes: z.string().trim().max(3000),
    species_attributes: z.record(z.string().max(50), z.string().max(100)),
  })
  .refine((v) => !v.id || (v.sire_id !== v.id && v.dam_id !== v.id), {
    message: 'An animal cannot be its own parent',
    path: ['sire_id'],
  })
  .refine((v) => !v.sire_id || v.sire_id !== v.dam_id, {
    message: 'Sire and dam must be different animals',
    path: ['dam_id'],
  });
export const weightSchema = z.object({
  animal_id: z.uuid(),
  measured_on: pastDate,
  weight: z.coerce.number().positive().max(5000),
  note: z.string().trim().max(1000),
});
export const showSchema = z
  .object({
    animal_id: z.uuid(),
    name: z.string().trim().min(1).max(120),
    location: z.string().trim().max(150),
    show_date: date,
    weigh_in_date: date,
    target_min: z.coerce.number().positive().max(5000),
    target_max: z.coerce.number().positive().max(5000),
  })
  .refine((v) => v.target_max >= v.target_min, {
    message: 'Maximum target must be at least the minimum',
    path: ['target_max'],
  })
  .refine((v) => v.weigh_in_date <= v.show_date, {
    message: 'Weigh-in must be on or before the show',
    path: ['weigh_in_date'],
  });
export const healthSchema = z.object({
  animal_id: z.uuid(),
  kind: z.enum(['vaccination', 'medication', 'treatment', 'vet visit', 'note']),
  product: z.string().trim().min(1).max(150),
  occurred_on: pastDate,
  next_due_on: z.union([date, z.literal('')]).transform((v) => v || null),
  note: z.string().trim().max(2000),
  visibility: z.enum(['shared', 'farm']),
});
export const noteSchema = z.object({
  animal_id: z.uuid(),
  body: z.string().trim().min(1).max(3000),
  visibility: z.enum(['private', 'shared']),
});
export const onboardingSchema = z
  .object({
    display_name: z.string().trim().min(1).max(100),
    role: z.enum(['breeder', 'exhibitor']),
    farm_name: z.string().trim().max(100),
    time_zone: z.string().refine((v) => {
      try {
        Intl.DateTimeFormat('en', { timeZone: v });
        return true;
      } catch {
        return false;
      }
    }, 'Invalid time zone'),
    adult: z.literal(true),
  })
  .refine((v) => v.role !== 'breeder' || v.farm_name.length > 0, {
    message: 'Farm name is required',
    path: ['farm_name'],
  });
export const authSchema = z.object({ email: z.email(), password: z.string().min(12).max(128) });
