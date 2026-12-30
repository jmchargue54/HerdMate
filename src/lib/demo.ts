import type { Snapshot, Animal } from './types';
import { today } from './utils';
export const DEMO_USER = '10000000-0000-4000-8000-000000000001';
export const DEMO_ORG = '20000000-0000-4000-8000-000000000001';
export const SWINE = '30000000-0000-4000-8000-000000000001';
export function demoSnapshot(): Snapshot {
  const now = new Date().toISOString(),
    base = today('America/Los_Angeles');
  const offset = (n: number) =>
    new Date(Date.parse(base + 'T12:00:00Z') + n * 86400000).toISOString().slice(0, 10);
  const breeds = ['Yorkshire', 'Duroc', 'Hampshire', 'Crossbred', 'Berkshire'].map((name, i) => ({
    id: `40000000-0000-4000-8000-00000000000${i + 1}`,
    species_id: SWINE,
    name,
  }));
  const names = ['Willow', 'Copper', 'Juniper', 'Scout', 'Daisy', 'Oakley', 'Clover', 'Atlas'];
  const animals: Animal[] = names.map((name, i) => ({
    id: `50000000-0000-4000-8000-00000000000${i + 1}`,
    organization_id: DEMO_ORG,
    species_id: SWINE,
    breed_id: breeds[i % 5].id,
    name,
    identifier: `BS-${String(101 + i)}`,
    sex: [1, 3, 7].includes(i) ? 'male' : 'female',
    status: (
      ['pregnant', 'active', 'open', 'assigned', 'pregnant', 'available', 'open', 'bred'] as const
    )[i],
    birth_date: offset(-150 - i * 25),
    acquisition_date: offset(-100),
    sire_id: null,
    dam_id: null,
    location: `Barn ${i < 4 ? 'A' : 'B'} · Pen ${(i % 4) + 1}`,
    species_attributes: { ear_notch: `${12 + i}-${3 + i}`, litter_number: `26-${10 + i}` },
    notes: i === 3 ? 'A steady grower getting ready for the county fair.' : '',
    archived_at: null,
    created_at: now,
    updated_at: now,
  }));
  const weights = animals.flatMap((a, i) =>
    [-28, -21, -14, -7, 0].map((d, j) => ({
      id: `60000000-0000-4000-800${i}-00000000000${j + 1}`,
      animal_id: a.id,
      measured_on: offset(d),
      weight: 128 + i * 7 + j * 14,
      note: j === 4 ? 'Weekly barn weigh-in' : '',
      created_by: DEMO_USER,
    })),
  );
  const shows = [
    {
      id: '70000000-0000-4000-8000-000000000001',
      organization_id: DEMO_ORG,
      name: 'County Fair',
      location: 'County Fairgrounds',
      show_date: offset(35),
      weigh_in_date: offset(34),
      created_by: DEMO_USER,
    },
  ];
  return {
    role: 'breeder',
    user_id: DEMO_USER,
    display_name: 'Alex',
    time_zone: 'America/Los_Angeles',
    organization: { id: DEMO_ORG, name: 'Cedar Creek Farm', time_zone: 'America/Los_Angeles' },
    animals,
    weights,
    shows,
    entries: [
      {
        id: crypto.randomUUID(),
        show_id: shows[0].id,
        animal_id: animals[3].id,
        target_min: 260,
        target_max: 290,
        created_by: DEMO_USER,
      },
    ],
    tasks: [
      {
        id: crypto.randomUUID(),
        organization_id: DEMO_ORG,
        animal_id: animals[0].id,
        title: 'Prepare Willow’s farrowing pen',
        due_on: offset(3),
        completed_at: null,
      },
      {
        id: crypto.randomUUID(),
        organization_id: DEMO_ORG,
        animal_id: animals[3].id,
        title: 'Weekly weigh-in for Scout',
        due_on: base,
        completed_at: null,
      },
      {
        id: crypto.randomUUID(),
        organization_id: DEMO_ORG,
        animal_id: animals[4].id,
        title: 'Confirm Daisy’s pregnancy',
        due_on: offset(5),
        completed_at: null,
      },
    ],
    health: [
      {
        id: crypto.randomUUID(),
        animal_id: animals[3].id,
        kind: 'vaccination',
        product: 'Vaccination record review',
        occurred_on: offset(-14),
        next_due_on: offset(7),
        note: 'Confirm requirements with the show veterinarian.',
        visibility: 'shared',
        created_by: DEMO_USER,
      },
    ],
    events: animals.map((a) => ({
      id: crypto.randomUUID(),
      animal_id: a.id,
      kind: 'created',
      description: `${a.name} was added to the herd`,
      created_at: now,
    })),
    photos: [],
    journals: [],
    assignments: [
      {
        id: crypto.randomUUID(),
        animal_id: animals[3].id,
        exhibitor_id: DEMO_USER,
        revoked_at: null,
      },
    ],
    species: [
      {
        id: SWINE,
        name: 'Swine',
        attributes: ['ear_notch', 'litter_number', 'reproductive_status'],
      },
    ],
    breeds,
  };
}
