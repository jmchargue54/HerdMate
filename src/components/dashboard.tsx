'use client';
import { useState } from 'react';
import Link from 'next/link';
import {
  ArrowUpRight,
  CalendarDays,
  Check,
  Clock3,
  PiggyBank,
  Plus,
  Venus,
  Mars,
  Sparkles,
  ArrowRight,
  ClipboardList,
} from 'lucide-react';
import { useWorkspace } from './workspace-provider';
import { AnimalDialog } from './forms';
import { Button } from './ui/button';
import { PageHeading, AnimalAvatar, Status, SectionLink, Empty } from './common';
import { GrowthChart } from './chart';
import { formatDate, today } from '@/lib/utils';
import { daysBetween } from '@/lib/calculations/growth';
export function Dashboard() {
  const { data, save } = useWorkspace();
  const [add, setAdd] = useState(false),
    [error, setError] = useState('');
  const breeder = data.role === 'breeder';
  const animals = data.animals.filter(
    (a) =>
      !a.archived_at &&
      (breeder ||
        data.assignments.some(
          (x) => x.animal_id === a.id && x.exhibitor_id === data.user_id && !x.revoked_at,
        )),
  );
  const featured = animals.find((a) => a.status === 'assigned') || animals[0];
  const upcoming = data.shows
    .filter((s) => s.show_date >= today(data.time_zone))
    .toSorted((a, b) => a.show_date.localeCompare(b.show_date));
  const stats = [
    {
      label: breeder ? 'Active animals' : 'My animals',
      value: animals.length,
      icon: PiggyBank,
      note: 'A little care, every day',
      tone: 'green',
    },
    {
      label: 'Females',
      value: animals.filter((a) => a.sex === 'female').length,
      icon: Venus,
      note: 'Across your active herd',
      tone: 'pink',
    },
    {
      label: 'Males',
      value: animals.filter((a) => a.sex === 'male').length,
      icon: Mars,
      note: 'Across your active herd',
      tone: 'blue',
    },
    {
      label: breeder ? 'Bred & pregnant' : 'Upcoming shows',
      value: breeder
        ? animals.filter((a) => ['bred', 'pregnant'].includes(a.status)).length
        : upcoming.length,
      icon: breeder ? Sparkles : CalendarDays,
      note: breeder ? 'The next generation' : 'Your next moment to shine',
      tone: 'gold',
    },
  ];
  const dates = [
    ...data.tasks
      .filter((t) => !t.completed_at)
      .map((t) => ({ id: t.id, date: t.due_on, title: t.title, type: 'Farm task' })),
    ...data.health
      .filter((h) => h.next_due_on)
      .map((h) => ({ id: h.id, date: h.next_due_on!, title: h.product, type: 'Health reminder' })),
    ...upcoming.map((s) => ({
      id: s.id,
      date: s.weigh_in_date,
      title: s.name,
      type: 'Show weigh-in',
    })),
  ]
    .toSorted((a, b) => a.date.localeCompare(b.date))
    .slice(0, 4);
  return (
    <>
      <PageHeading
        eyebrow="YOUR FARM, AT A GLANCE"
        title={`Welcome back, ${data.display_name || 'there'}.`}
        description={
          breeder
            ? 'A clear view of your herd and what’s coming next.'
            : 'Small steps today. A confident show day ahead.'
        }
        action={
          breeder ? (
            <Button onClick={() => setAdd(true)}>
              <Plus size={17} />
              Add animal
            </Button>
          ) : (
            <Button asChild>
              <Link href="/growth">
                Record a weight <ArrowUpRight size={16} />
              </Link>
            </Button>
          )
        }
      />
      <div className="welcome-banner">
        <div>
          <span className="eyebrow">BUILT AROUND YOUR ANIMALS</span>
          <h2>Good care starts with good records.</h2>
          <p>Your herd, your people, and your next season. All connected.</p>
          <Link href="/herd">
            Meet your herd <ArrowRight size={16} />
          </Link>
        </div>
        <div className="banner-art" aria-hidden="true">
          <div className="art-hill hill-back" />
          <div className="art-hill hill-front" />
          <div className="art-sun" />
          <PiggyBank className="art-pig" size={105} strokeWidth={1} />
          <LeafMark />
        </div>
      </div>
      <div className="stat-grid">
        {stats.map((s) => (
          <div className="stat-card" key={s.label}>
            <div className="flex justify-between items-center">
              <span>{s.label}</span>
              <span className={`stat-icon ${s.tone}`}>
                <s.icon size={18} />
              </span>
            </div>
            <strong>{s.value.toString().padStart(2, '0')}</strong>
            <small>{s.note}</small>
          </div>
        ))}
      </div>
      <div className="dashboard-grid">
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>{breeder ? 'Your herd' : 'My animals'}</h2>
              <p>A few familiar faces from the barn.</p>
            </div>
            <SectionLink href="/herd">View all animals</SectionLink>
          </div>
          {animals.length ? (
            <div className="animal-mini-list">
              {animals.slice(0, 4).map((a) => (
                <Link key={a.id} href={`/herd/${a.id}`} className="animal-mini">
                  <AnimalAvatar name={a.name} />
                  <div className="grow">
                    <strong>{a.name}</strong>
                    <small>
                      {a.identifier} <span>·</span>{' '}
                      {data.breeds.find((b) => b.id === a.breed_id)?.name || 'Breed not recorded'}
                    </small>
                  </div>
                  <Status value={a.status} />
                  <ArrowUpRight size={17} className="text-stone-400" />
                </Link>
              ))}
            </div>
          ) : (
            <Empty
              title="Welcome to your herd"
              description="Add your first animal to start keeping records."
            />
          )}
        </section>
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>Coming up</h2>
              <p>A little planning goes a long way.</p>
            </div>
            <CalendarDays size={19} className="muted" />
          </div>
          <div className="upcoming-list">
            {dates.length ? (
              dates.map((d) => (
                <div className="upcoming-item" key={d.id}>
                  <div className="date-tile">
                    <span>
                      {new Date(d.date + 'T12:00Z').toLocaleDateString('en-US', {
                        month: 'short',
                        timeZone: 'UTC',
                      })}
                    </span>
                    <strong>{d.date.slice(8)}</strong>
                  </div>
                  <div>
                    <small>{d.type}</small>
                    <strong>{d.title}</strong>
                    <span>
                      {daysBetween(today(data.time_zone), d.date) < 0
                        ? 'Overdue'
                        : daysBetween(today(data.time_zone), d.date) === 0
                          ? 'Today'
                          : `In ${daysBetween(today(data.time_zone), d.date)} days`}
                    </span>
                  </div>
                </div>
              ))
            ) : (
              <div className="empty-state">You’re all caught up.</div>
            )}
          </div>
        </section>
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>Growing toward show day</h2>
              <p>
                {featured
                  ? `${featured.name} · Recent weight history`
                  : 'Your first measurement starts the story.'}
              </p>
            </div>
            <SectionLink href="/growth">Open growth tracker</SectionLink>
          </div>
          <GrowthChart
            weights={data.weights.filter((w) => w.animal_id === featured?.id).slice(0, 30)}
          />
          <div className="chart-caption">
            <span className="legend-dot" />
            Recorded weight <span className="ml-auto">Measured in pounds</span>
          </div>
        </section>
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>{breeder ? 'Today’s to-dos' : 'Show checklist'}</h2>
              <p>Make room for what matters.</p>
            </div>
            <ClipboardList size={19} className="muted" />
          </div>
          {error && (
            <p role="alert" className="form-error">
              {error}
            </p>
          )}
          <div className="task-list">
            {breeder && data.tasks.length ? (
              data.tasks.map((t) => (
                <label className={`task-row ${t.completed_at ? 'task-done' : ''}`} key={t.id}>
                  <input
                    type="checkbox"
                    checked={!!t.completed_at}
                    onChange={async (e) => {
                      const r = await save('task', { id: t.id, completed: e.target.checked });
                      if (!r.ok) setError(r.error);
                    }}
                  />
                  <span>
                    <strong>{t.title}</strong>
                    <small>
                      <Clock3 size={12} />
                      {formatDate(t.due_on)}
                    </small>
                  </span>
                  {t.completed_at && <Check size={16} />}
                </label>
              ))
            ) : (
              <div className="care-tip">
                <Sparkles size={25} />
                <h3>Consistency adds up.</h3>
                <p>
                  Weigh on the same scale, at a similar time of day. A regular routine makes your
                  growth trend easier to understand.
                </p>
                <Link className="text-link" href="/growth">
                  Check your progress <ArrowUpRight size={14} />
                </Link>
              </div>
            )}
          </div>
        </section>
      </div>
      <section className="panel mt-6">
        <div className="panel-heading">
          <div>
            <h2>Recent activity</h2>
            <p>The latest updates around the barn.</p>
          </div>
        </div>
        <div className="recent-activity">
          {data.events
            .filter((e) => animals.some((a) => a.id === e.animal_id))
            .slice(0, 4)
            .map((e) => (
              <Link key={e.id} href={`/herd/${e.animal_id}`}>
                <span className="timeline-dot" />
                <div>
                  <p>{e.description}</p>
                  <small>{formatDate(e.created_at, data.time_zone)}</small>
                </div>
                <ArrowUpRight size={14} />
              </Link>
            ))}
          {!data.events.length && <p className="muted text-xs">Animal updates will appear here.</p>}
        </div>
      </section>
      <AnimalDialog open={add} onOpenChange={setAdd} />
    </>
  );
}
function LeafMark() {
  return <span className="art-label">Room to grow.</span>;
}
