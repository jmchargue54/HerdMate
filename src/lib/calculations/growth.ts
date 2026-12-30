import type { Weight } from '@/lib/types';
const day = 86_400_000;
export function daysBetween(a: string, b: string) {
  return Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / day);
}
export function projectGrowth(
  records: Pick<Weight, 'measured_on' | 'weight'>[],
  showDate: string,
  windowDays = 30,
  asOf = new Date().toISOString().slice(0, 10),
) {
  const sorted = records
    .filter((r) => r.measured_on <= asOf)
    .toSorted((a, b) => a.measured_on.localeCompare(b.measured_on));
  const latest = sorted.at(-1);
  if (!latest)
    return {
      latest: null,
      comparison: null,
      daily: null,
      weekly: null,
      projected: null,
      totalChange: null,
      daysRemaining: daysBetween(asOf, showDate),
      warning: 'Add at least two weights on different dates to calculate a projection.',
    };
  const candidates = sorted.filter(
    (r) =>
      daysBetween(r.measured_on, latest.measured_on) > 0 &&
      daysBetween(r.measured_on, latest.measured_on) <= windowDays,
  );
  const comparison = candidates[0] ?? null;
  const daily = comparison
    ? (latest.weight - comparison.weight) / daysBetween(comparison.measured_on, latest.measured_on)
    : null;
  const remaining = daysBetween(latest.measured_on, showDate);
  const warning =
    showDate < asOf
      ? 'This show date has passed. Choose a future date.'
      : daily === null
        ? 'Add another weight within this comparison window on a different date.'
        : daysBetween(latest.measured_on, asOf) > 14
          ? 'The latest weight is over 14 days old. Record a new weight for a more useful estimate.'
          : daily < 0 || daily > 4
            ? 'This gain rate is unusual for swine. Check the measurements and talk with your breeder.'
            : candidates.length < 2
              ? 'Estimate uses only two measurements. More records improve confidence.'
              : null;
  return {
    latest,
    comparison,
    daily,
    weekly: daily === null ? null : daily * 7,
    projected:
      daily === null || showDate < asOf || remaining < 0 ? null : latest.weight + daily * remaining,
    totalChange: latest.weight - sorted[0].weight,
    daysRemaining: daysBetween(asOf, showDate),
    warning,
  };
}
