'use client';
import { useState } from 'react';
import { CalendarDays, Plus, Info, TrendingUp, Scale, Target, ArrowUpRight } from 'lucide-react';
import Link from 'next/link';
import { useWorkspace } from './workspace-provider';
import { PageHeading, Empty, AnimalAvatar } from './common';
import { WeightDialog, ShowDialog } from './forms';
import { Button } from './ui/button';
import { GrowthChart } from './chart';
import { projectGrowth } from '@/lib/calculations/growth';
import { formatDate, today } from '@/lib/utils';
export function Growth({ animalId, compact = false }: { animalId?: string; compact?: boolean }) {
  const { data } = useWorkspace();
  const animals = data.animals.filter(
    (a) =>
      (!a.archived_at || (data.role === 'breeder' && a.id === animalId)) &&
      (data.role === 'breeder' ||
        data.assignments.some(
          (x) => x.animal_id === a.id && x.exhibitor_id === data.user_id && !x.revoked_at,
        )),
  );
  const [selected, setSelected] = useState(
      animalId || animals.find((a) => a.status === 'assigned')?.id || animals[0]?.id || '',
    ),
    [windowDays, setWindow] = useState(30),
    [showId, setShowId] = useState(''),
    [dateOverride, setDate] = useState(''),
    [weightOpen, setWeightOpen] = useState(false),
    [showOpen, setShowOpen] = useState(false);
  const animal = animals.find((a) => a.id === (animalId || selected));
  const readOnly = !!animal?.archived_at;
  const entries = data.entries.filter((e) => e.animal_id === animal?.id);
  const shows = entries
    .map((e) => data.shows.find((s) => s.id === e.show_id))
    .filter((s) => !!s)
    .toSorted((a, b) => a.show_date.localeCompare(b.show_date));
  const show =
    shows.find((s) => s.id === showId) ||
    shows.find((s) => s.show_date >= today(data.time_zone)) ||
    shows[0];
  const entry = entries.find((e) => e.show_id === show?.id);
  const showDate = dateOverride || show?.show_date || today(data.time_zone);
  const weights = data.weights
    .filter((w) => w.animal_id === animal?.id)
    .toSorted((a, b) => b.measured_on.localeCompare(a.measured_on));
  const calc = projectGrowth(weights, showDate, windowDays, today(data.time_zone));
  const number = (n: number | null, dec = 1) => (n === null ? '—' : n.toFixed(dec));
  const targetText =
    (show || dateOverride) && calc.projected !== null && entry
      ? calc.projected < entry.target_min
        ? `${(entry.target_min - calc.projected).toFixed(1)} lb below target`
        : calc.projected > entry.target_max
          ? `${(calc.projected - entry.target_max).toFixed(1)} lb above target`
          : 'Within your target range'
      : 'Set a show target to compare your projection.';
  const [limit, setLimit] = useState(10);
  return (
    <>
      {!compact && (
        <PageHeading
          eyebrow="SMALL STEPS. STEADY GROWTH."
          title="Weight & growth"
          description="See the progress. Understand the pace. Prepare with confidence."
          action={
            animal && (
              <Button disabled={readOnly} onClick={() => setWeightOpen(true)}>
                <Plus size={17} />
                Record weight
              </Button>
            )
          }
        />
      )}{' '}
      {!animals.length ? (
        <Empty
          title="An animal comes first"
          description="Add an animal or ask your breeder to assign one to start tracking growth."
        />
      ) : (
        <>
          <div className="growth-toolbar">
            {!compact && (
              <label className="field">
                <span>Animal</span>
                <select
                  value={selected}
                  onChange={(e) => {
                    setSelected(e.target.value);
                    setShowId('');
                    setDate('');
                  }}
                >
                  {animals.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name} · {a.identifier}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <label className="field">
              <span>Comparison window</span>
              <select value={windowDays} onChange={(e) => setWindow(Number(e.target.value))}>
                {[7, 14, 30].map((n) => (
                  <option key={n} value={n}>
                    Last {n} days
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>Show plan</span>
              <select
                value={show?.id || ''}
                onChange={(e) => {
                  setShowId(e.target.value);
                  setDate('');
                }}
              >
                {!shows.length && <option value="">No show planned</option>}
                {shows.map((s) => (
                  <option value={s.id} key={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>
            <Button variant="outline" disabled={readOnly} onClick={() => setShowOpen(true)}>
              <CalendarDays size={16} />
              Plan a show
            </Button>
          </div>
          <div className="growth-stat-grid">
            {[
              {
                icon: Scale,
                label: 'Current weight',
                value: number(calc.latest?.weight ?? null),
                unit: 'lb',
                note: calc.latest ? formatDate(calc.latest.measured_on) : 'Add your first weight',
              },
              {
                icon: TrendingUp,
                label: 'Average daily gain',
                value: number(calc.daily, 2),
                unit: 'lb / day',
                note: `${number(calc.weekly)} lb per week`,
              },
              {
                icon: Target,
                label: 'Projected show weight',
                value: number(show || dateOverride ? calc.projected : null),
                unit: 'lb',
                note: targetText,
              },
              {
                icon: CalendarDays,
                label: 'Days to show',
                value: show || dateOverride ? String(calc.daysRemaining) : '—',
                unit: 'days',
                note: show || dateOverride ? formatDate(showDate) : 'Plan your next show',
              },
            ].map((s) => (
              <div className="stat-card" key={s.label}>
                <div className="flex justify-between items-center">
                  <span>{s.label}</span>
                  <s.icon size={18} className="muted" />
                </div>
                <strong>
                  {s.value}
                  <em>{s.unit}</em>
                </strong>
                <small>{s.note}</small>
              </div>
            ))}
          </div>
          <div className="panel mb-6">
            <div className="panel-heading">
              <div>
                <h2>{animal?.name}’s growth story</h2>
                <p>Actual measurements and a straight-line projection.</p>
              </div>
              <label className="date-inline">
                Project to
                <input
                  aria-label="Projection date"
                  type="date"
                  value={showDate}
                  onChange={(e) => setDate(e.target.value)}
                />
              </label>
            </div>
            <GrowthChart
              weights={weights.slice(0, 60)}
              showDate={show || dateOverride ? showDate : undefined}
              projection={show || dateOverride ? calc.projected : null}
              min={Number(entry?.target_min) || undefined}
              max={Number(entry?.target_max) || undefined}
            />
            <div className="chart-caption">
              <span className="legend-dot" />
              Recorded <span className="legend-line" />
              Projected{' '}
              {entry && (
                <span className="ml-auto">
                  Target: {entry.target_min}–{entry.target_max} lb
                </span>
              )}
            </div>
          </div>
          <div className="growth-detail-grid">
            <section className="panel">
              <div className="panel-heading">
                <div>
                  <h2>Behind the estimate</h2>
                  <p>Clear inputs. Understandable assumptions.</p>
                </div>
                <Info size={18} className="muted" />
              </div>
              <div className="calculation-body">
                {calc.comparison && calc.latest ? (
                  <>
                    <div className="calc-row">
                      <span>Comparison measurement</span>
                      <strong>
                        {calc.comparison.weight} lb · {formatDate(calc.comparison.measured_on)}
                      </strong>
                    </div>
                    <div className="calc-row">
                      <span>Latest measurement</span>
                      <strong>
                        {calc.latest.weight} lb · {formatDate(calc.latest.measured_on)}
                      </strong>
                    </div>
                    <div className="calc-row">
                      <span>Total change since first record</span>
                      <strong>{number(calc.totalChange)} lb</strong>
                    </div>
                    <div className="formula">
                      Daily gain = (latest − comparison) ÷ days between
                      <br />
                      Show estimate = latest + daily gain × days from latest weight to show
                    </div>
                    <p className="muted text-xs">
                      Uses the earliest measurement within {windowDays} days of the latest weight.
                      Assumes the recent gain rate continues at a constant pace.
                    </p>
                  </>
                ) : (
                  <p className="muted">
                    Record at least two weights on different dates within the selected window.
                  </p>
                )}
                {calc.warning && (
                  <p role="status" className="insight-warning">
                    <Info size={16} />
                    {calc.warning}
                  </p>
                )}
              </div>
            </section>
            <section className="panel">
              <div className="panel-heading">
                <div>
                  <h2>Weight history</h2>
                  <p>{weights.length} measurements, one growing story.</p>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={readOnly}
                  onClick={() => setWeightOpen(true)}
                >
                  <Plus size={15} />
                  Add
                </Button>
              </div>
              <div className="weight-history">
                {weights.length ? (
                  weights.slice(0, limit).map((w) => (
                    <div className="weight-row" key={w.id}>
                      <div>
                        <strong>{formatDate(w.measured_on)}</strong>
                        <small>{w.note || 'Weight recorded'}</small>
                      </div>
                      <strong>
                        {w.weight} <span>lb</span>
                      </strong>
                    </div>
                  ))
                ) : (
                  <div className="empty-state">No weights recorded yet.</div>
                )}
                {weights.length > limit && (
                  <Button variant="ghost" onClick={() => setLimit(limit + 10)}>
                    Show more measurements
                  </Button>
                )}
              </div>
            </section>
          </div>
          {!compact && animal && (
            <Link href={`/herd/${animal.id}`} className="profile-return">
              <AnimalAvatar name={animal.name} />
              <span>Back to {animal.name}’s profile</span>
              <ArrowUpRight size={18} />
            </Link>
          )}
          <WeightDialog
            open={weightOpen}
            onOpenChange={setWeightOpen}
            animalId={animal?.id || ''}
          />
          <ShowDialog open={showOpen} onOpenChange={setShowOpen} animalId={animal?.id || ''} />
        </>
      )}
    </>
  );
}
