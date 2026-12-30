'use client';
import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useWorkspace } from './workspace-provider';
import { Button } from './ui/button';
import { Dialog } from './ui/dialog';
import { animalSchema, weightSchema, showSchema } from '@/lib/validations';
import { today } from '@/lib/utils';
import { statuses, type Animal, type Mutation } from '@/lib/types';
export function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
      {error && <small className="field-error">{error}</small>}
    </label>
  );
}
function FormError({ message }: { message: string }) {
  return message ? (
    <p role="alert" className="form-error">
      {message}
    </p>
  ) : null;
}
export function AnimalDialog({
  open,
  onOpenChange,
  animal,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  animal?: Animal;
}) {
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={animal ? 'Edit animal' : 'Add an animal'}
      description="Start with the essentials. Every record grows from here."
    >
      <AnimalForm animal={animal} onDone={() => onOpenChange(false)} />
    </Dialog>
  );
}
function AnimalForm({ animal, onDone }: { animal?: Animal; onDone: () => void }) {
  const { data, save } = useWorkspace();
  const [error, setError] = useState('');
  const {
    register,
    control,
    setValue,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<z.input<typeof animalSchema>, unknown, z.output<typeof animalSchema>>({
    resolver: zodResolver(animalSchema),
    defaultValues: {
      id: animal?.id,
      name: animal?.name || '',
      identifier: animal?.identifier || '',
      species_id: animal?.species_id || data.species[0]?.id,
      breed_id: animal?.breed_id || '',
      sex: animal?.sex || 'female',
      status: animal?.status || 'active',
      birth_date: animal?.birth_date || '',
      acquisition_date: animal?.acquisition_date || '',
      sire_id: animal?.sire_id || '',
      dam_id: animal?.dam_id || '',
      location: animal?.location || '',
      notes: animal?.notes || '',
      species_attributes: animal?.species_attributes || {},
    },
  });
  const species = useWatch({ control, name: 'species_id' });
  return (
    <form
      onSubmit={handleSubmit(async (values) => {
        const result = await save('animal', {
          ...values,
          breed_id: values.breed_id || '',
          sire_id: values.sire_id || '',
          dam_id: values.dam_id || '',
          birth_date: values.birth_date || '',
          acquisition_date: values.acquisition_date || '',
        });
        if (result.ok) onDone();
        else setError(result.error);
      })}
      className="form-stack"
    >
      <div className="form-grid">
        <Field label="Animal name *" error={errors.name?.message}>
          <input {...register('name')} placeholder="e.g. Willow" />
        </Field>
        <Field label="Unique identifier *" error={errors.identifier?.message}>
          <input {...register('identifier')} placeholder="e.g. BS-109" />
        </Field>
        <Field label="Species *">
          <select
            {...register('species_id')}
            onChange={(e) => {
              register('species_id').onChange(e);
              setValue('breed_id', '');
              setValue('sire_id', '');
              setValue('dam_id', '');
              setValue('species_attributes', {});
            }}
          >
            {data.species.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Breed" error={errors.breed_id?.message}>
          <select {...register('breed_id')}>
            <option value="">Not recorded</option>
            {data.breeds
              .filter((b) => b.species_id === species)
              .map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
          </select>
        </Field>
        <Field label="Sex">
          <select {...register('sex')}>
            <option value="female">Female</option>
            <option value="male">Male</option>
            <option value="unknown">Unknown</option>
          </select>
        </Field>
        <Field label="Status">
          <select {...register('status')}>
            {statuses.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Date of birth" error={errors.birth_date?.message}>
          <input type="date" max={today(data.time_zone)} {...register('birth_date')} />
        </Field>
        <Field label="Acquisition date" error={errors.acquisition_date?.message}>
          <input type="date" max={today(data.time_zone)} {...register('acquisition_date')} />
        </Field>
        <Field label="Sire" error={errors.sire_id?.message}>
          <select {...register('sire_id')}>
            <option value="">Unknown</option>
            {data.animals
              .filter(
                (a) =>
                  a.sex === 'male' &&
                  a.id !== animal?.id &&
                  a.species_id === species &&
                  !a.archived_at,
              )
              .map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name} · {a.identifier}
                </option>
              ))}
          </select>
        </Field>
        <Field label="Dam" error={errors.dam_id?.message}>
          <select {...register('dam_id')}>
            <option value="">Unknown</option>
            {data.animals
              .filter(
                (a) =>
                  a.sex === 'female' &&
                  a.id !== animal?.id &&
                  a.species_id === species &&
                  !a.archived_at,
              )
              .map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name} · {a.identifier}
                </option>
              ))}
          </select>
        </Field>
        {data.species
          .find((s) => s.id === species)
          ?.attributes.map((attr) => (
            <Field key={attr} label={attr.replaceAll('_', ' ')}>
              <input {...register(`species_attributes.${attr}`)} />
            </Field>
          ))}
      </div>
      <Field label="Barn or location">
        <input {...register('location')} placeholder="Barn A · Pen 1" />
      </Field>
      <Field label="Shared animal notes">
        <textarea {...register('notes')} rows={3} placeholder="Visible to the assigned exhibitor" />
      </Field>
      <FormError message={error} />
      <Button disabled={isSubmitting} type="submit">
        {isSubmitting ? 'Saving…' : animal ? 'Save changes' : 'Add animal'}
      </Button>
    </form>
  );
}
export function WeightDialog({
  open,
  onOpenChange,
  animalId,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  animalId: string;
}) {
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="Record a weight"
      description="One measurement closer to a clearer picture."
    >
      <WeightForm animalId={animalId} done={() => onOpenChange(false)} />
    </Dialog>
  );
}
function WeightForm({ animalId, done }: { animalId: string; done: () => void }) {
  const { data, save } = useWorkspace();
  const [error, setError] = useState('');
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<z.input<typeof weightSchema>, unknown, z.output<typeof weightSchema>>({
    resolver: zodResolver(weightSchema),
    defaultValues: { animal_id: animalId, measured_on: today(data.time_zone), note: '' },
  });
  return (
    <form
      className="form-stack"
      onSubmit={handleSubmit(async (v) => {
        const r = await save('weight', v);
        if (r.ok) done();
        else setError(r.error);
      })}
    >
      <input type="hidden" {...register('animal_id')} />
      <Field label="Weight (lb) *" error={errors.weight?.message}>
        <input
          type="number"
          step="0.01"
          min="0.01"
          max="5000"

          placeholder="e.g. 214"
          {...register('weight')}
        />
      </Field>
      <Field label="Measurement date *" error={errors.measured_on?.message}>
        <input type="date" max={today(data.time_zone)} {...register('measured_on')} />
      </Field>
      <Field label="Measurement notes">
        <textarea
          rows={3}
          {...register('note')}
          placeholder="Scale, time of day, or anything worth noting"
        />
      </Field>
      <FormError message={error} />
      <Button type="submit" disabled={isSubmitting}>
        {isSubmitting ? 'Saving…' : 'Save weight'}
      </Button>
    </form>
  );
}
export function ShowDialog({
  open,
  onOpenChange,
  animalId,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  animalId: string;
}) {
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="Plan a show"
      description="Set the date and target range for this animal."
    >
      <ShowForm animalId={animalId} done={() => onOpenChange(false)} />
    </Dialog>
  );
}
function ShowForm({ animalId, done }: { animalId: string; done: () => void }) {
  const { data, save } = useWorkspace();
  const [error, setError] = useState('');
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<z.input<typeof showSchema>, unknown, z.output<typeof showSchema>>({
    resolver: zodResolver(showSchema),
    defaultValues: {
      animal_id: animalId,
      name: '',
      location: '',
      show_date: today(data.time_zone),
      weigh_in_date: today(data.time_zone),
      target_min: 260,
      target_max: 290,
    },
  });
  return (
    <form
      className="form-stack"
      onSubmit={handleSubmit(async (v) => {
        const r = await save('show', v);
        if (r.ok) done();
        else setError(r.error);
      })}
    >
      <input type="hidden" {...register('animal_id')} />
      <Field label="Show name *" error={errors.name?.message}>
        <input {...register('name')} />
      </Field>
      <Field label="Location">
        <input {...register('location')} />
      </Field>
      <div className="form-grid">
        <Field label="Show date *" error={errors.show_date?.message}>
          <input type="date" {...register('show_date')} />
        </Field>
        <Field label="Weigh-in date *" error={errors.weigh_in_date?.message}>
          <input type="date" {...register('weigh_in_date')} />
        </Field>
        <Field label="Minimum target (lb)" error={errors.target_min?.message}>
          <input type="number" {...register('target_min')} />
        </Field>
        <Field label="Maximum target (lb)" error={errors.target_max?.message}>
          <input type="number" {...register('target_max')} />
        </Field>
      </div>
      <FormError message={error} />
      <Button type="submit" disabled={isSubmitting}>
        {isSubmitting ? 'Saving…' : 'Save show plan'}
      </Button>
    </form>
  );
}
export function RecordDialog({
  open,
  onOpenChange,
  animalId,
  kind,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  animalId: string;
  kind: 'health' | 'note' | 'assign';
}) {
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={
        kind === 'health'
          ? 'Add a health record'
          : kind === 'assign'
            ? 'Assign an exhibitor'
            : 'Add a journal entry'
      }
      description={
        kind === 'assign'
          ? 'Enter the email of an onboarded adult exhibitor account. Reassignment revokes the previous account’s access.'
          : undefined
      }
    >
      <QuickForm animalId={animalId} kind={kind} done={() => onOpenChange(false)} />
    </Dialog>
  );
}
function QuickForm({
  animalId,
  kind,
  done,
}: {
  animalId: string;
  kind: Mutation;
  done: () => void;
}) {
  const { data, save } = useWorkspace();
  const [error, setError] = useState('');
  const {
    register,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<Record<string, string>>({
    defaultValues: {
      animal_id: animalId,
      occurred_on: today(data.time_zone),
      next_due_on: '',
      visibility: kind === 'health' ? 'shared' : 'private',
      kind: 'vaccination',
      note: '',
    },
  });
  return (
    <form
      className="form-stack"
      onSubmit={handleSubmit(async (v) => {
        const r = await save(kind, v);
        if (r.ok) done();
        else setError(r.error);
      })}
    >
      <input type="hidden" {...register('animal_id')} />
      {kind === 'assign' ? (
        <Field label="Exhibitor email *">
          <input type="email" required {...register('email')} />
        </Field>
      ) : kind === 'note' ? (
        <>
          <Field label="Journal entry *">
            <textarea rows={5} required maxLength={3000} {...register('body')} />
          </Field>
          <Field label="Visibility">
            <select {...register('visibility')}>
              <option value="private">Only me</option>
              <option value="shared">Breeder and assigned exhibitor</option>
            </select>
          </Field>
        </>
      ) : (
        <>
          <div className="form-grid">
            <Field label="Record type">
              <select {...register('kind')}>
                {['vaccination', 'medication', 'treatment', 'vet visit', 'note'].map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            </Field>
            <Field label="Date *">
              <input
                type="date"
                required
                max={today(data.time_zone)}
                {...register('occurred_on')}
              />
            </Field>
          </div>
          <Field label="Product or treatment *">
            <input required {...register('product')} />
          </Field>
          <Field label="Next due date">
            <input type="date" {...register('next_due_on')} />
          </Field>
          <Field label="Notes">
            <textarea rows={3} {...register('note')} />
          </Field>
          <Field label="Visibility">
            <select {...register('visibility')}>
              <option value="shared">Breeder and assigned exhibitor</option>
              <option value="farm">Farm only</option>
            </select>
          </Field>
        </>
      )}
      <FormError message={error} />
      <Button type="submit" disabled={isSubmitting}>
        {isSubmitting ? 'Saving…' : 'Save record'}
      </Button>
    </form>
  );
}
