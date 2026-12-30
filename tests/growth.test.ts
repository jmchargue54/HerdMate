import { describe, it, expect, vi } from 'vitest';
import { daysBetween, projectGrowth } from '@/lib/calculations/growth';
import { weightSchema, animalSchema, showSchema, onboardingSchema } from '@/lib/validations';
import { canManageAnimal, canRecordWeight } from '@/lib/permissions';
import { demoSnapshot } from '@/lib/demo';
import { today, formatDate } from '@/lib/utils';
const weights = [
  { measured_on: '2026-11-01', weight: 100 },
  { measured_on: '2026-11-15', weight: 128 },
  { measured_on: '2026-11-22', weight: 149 },
  { measured_on: '2026-11-29', weight: 163 },
];
describe('transparent growth projections', () => {
  it('uses first and last within the selected window', () => {
    const p = projectGrowth(weights, '2026-12-20', 30, '2026-11-29');
    expect(p.comparison?.measured_on).toBe('2026-11-01');
    expect(p.daily).toBe(2.25);
    expect(p.weekly).toBe(15.75);
    expect(p.projected).toBe(210.25);
    expect(p.totalChange).toBe(63);
  });
  it('anchors window to latest weight and respects 7/14-day windows', () => {
    expect(projectGrowth(weights, '2026-12-20', 7, '2026-11-29').daily).toBe(2);
    expect(projectGrowth(weights, '2026-12-20', 14, '2026-11-29').daily).toBe(2.5);
  });
  it('counts from measurement date when latest measurement is older than today', () => {
    const p = projectGrowth(weights, '2026-12-20', 7, '2026-12-02');
    expect(p.projected).toBe(205);
    expect(p.daysRemaining).toBe(18);
  });
  it('handles empty, single, and duplicate-day observations without NaN', () => {
    for (const records of [[], [weights[0]], [weights[0], weights[0]]]) {
      const p = projectGrowth(records, '2026-12-20', 30, '2026-11-29');
      expect(p.projected).toBeNull();
      expect(p.daily).toBeNull();
    }
  });
  it('does not borrow records from outside a narrow window', () => {
    expect(projectGrowth([weights[0], weights[1]], '2026-12-20', 7, '2026-11-15').daily).toBeNull();
  });
  it('does not project to a past show, and excludes future observations', () => {
    expect(projectGrowth(weights, '2026-11-28', 30, '2026-11-29').projected).toBeNull();
    expect(projectGrowth(weights, '2026-12-20', 30, '2026-11-22').latest?.weight).toBe(149);
  });
  it('flags unusual or stale rates', () => {
    expect(
      projectGrowth([{ ...weights[0], weight: 200 }, weights[1]], '2026-12-20', 30, '2026-11-15')
        .warning,
    ).toMatch(/unusual/);
    expect(projectGrowth(weights, '2026-12-20', 30, '2026-12-15').warning).toMatch(/14 days old/);
  });
  it('handles leap dates and DST by using UTC calendar days', () => {
    expect(daysBetween('2024-02-28', '2024-03-01')).toBe(2);
    expect(daysBetween('2026-03-07', '2026-03-09')).toBe(2);
  });
});
describe('input validation and domain permissions', () => {
  it('rejects impossible, future, negative and excessive weight records', () => {
    for (const [date, weight] of [
      ['2026-02-30', 100],
      ['2099-01-01', 100],
      ['2026-01-01', -1],
      ['2026-01-01', 5001],
    ])
      expect(
        weightSchema.safeParse({
          animal_id: '50000000-0000-4000-8000-000000000001',
          measured_on: date,
          weight,
          note: '',
        }).success,
      ).toBe(false);
  });
  it('rejects a self parent', () => {
    const a = demoSnapshot().animals[0];
    expect(
      animalSchema.safeParse({ ...a, sire_id: a.id, dam_id: '', breed_id: a.breed_id || '' })
        .success,
    ).toBe(false);
  });
  it('rejects reversed target range and weigh-in after show', () => {
    const a = {
      animal_id: '50000000-0000-4000-8000-000000000001',
      name: 'Fair',
      location: 'Here',
      show_date: '2027-01-01',
      weigh_in_date: '2027-01-02',
      target_min: 300,
      target_max: 280,
    };
    expect(showSchema.safeParse(a).success).toBe(false);
  });
  it('requires an adult pilot confirmation', () => {
    expect(
      onboardingSchema.safeParse({
        display_name: 'A',
        farm_name: 'Farm',
        time_zone: 'America/Los_Angeles',
        role: 'breeder',
        adult: false,
      }).success,
    ).toBe(false);
  });
  it('limits exhibitor edits to assigned, active animals', () => {
    const s = demoSnapshot();
    expect(canManageAnimal(s, s.animals[0])).toBe(true);
    s.role = 'exhibitor';
    expect(canManageAnimal(s, s.animals[3])).toBe(false);
    expect(canRecordWeight(s, s.animals[3])).toBe(true);
    expect(canRecordWeight(s, s.animals[0])).toBe(false);
    s.animals[3].archived_at = new Date().toISOString();
    expect(canRecordWeight(s, s.animals[3])).toBe(false);
  });
});

describe('calendar dates and farm time zones', () => {
  it('displays instants in the farm zone and preserves date-only values', () => {
    expect(formatDate('2026-12-15T01:00:00Z', 'America/Los_Angeles')).toBe('Dec 14, 2026');
    expect(formatDate('2026-12-15', 'America/Los_Angeles')).toBe('Dec 15, 2026');
  });
  it('uses the farm calendar for today', () => {
    vi.useFakeTimers();
    try {
      vi.setSystemTime(new Date('2026-12-15T01:00:00Z'));
      expect(today('America/Los_Angeles')).toBe('2026-12-14');
      expect(today('UTC')).toBe('2026-12-15');
    } finally {
      vi.useRealTimers();
    }
  });
});
