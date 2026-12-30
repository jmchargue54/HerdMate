'use client';
import { useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Pencil,
  Plus,
  Archive,
  RotateCcw,
  MapPin,
  CalendarDays,
  Scale,
  UserRound,
  Heart,
  FileText,
  ImageIcon,
} from 'lucide-react';
import { useWorkspace } from './workspace-provider';
import { Button } from './ui/button';
import { Dialog } from './ui/dialog';
import { AnimalDialog, WeightDialog, RecordDialog, ShowDialog } from './forms';
import { AnimalAvatar, Status, Empty } from './common';
import { Growth } from './growth';
import { PhotoUpload } from './photo-upload';
import { GrowthChart } from './chart';
import { formatDate } from '@/lib/utils';
import { canManageAnimal, canRecordWeight } from '@/lib/permissions';
export function AnimalProfile({ id }: { id: string }) {
  const { data, save } = useWorkspace();
  const [tab, setTab] = useState('Overview'),
    [dialog, setDialog] = useState(''),
    [error, setError] = useState('');
  const animal = data.animals.find((a) => a.id === id);
  if (!animal)
    return (
      <Empty
        title="Animal unavailable"
        description="This animal was not found or is outside your assigned records."
        action={
          <Button asChild>
            <Link href="/herd">Back to animals</Link>
          </Button>
        }
      />
    );
  const manage = canManageAnimal(data, animal),
    record = canRecordWeight(data, animal);
  const weights = data.weights
      .filter((w) => w.animal_id === id)
      .toSorted((a, b) => b.measured_on.localeCompare(a.measured_on)),
    health = data.health.filter((h) => h.animal_id === id),
    photos = data.photos.filter((p) => p.animal_id === id),
    notes = data.journals.filter((n) => n.animal_id === id),
    events = data.events.filter((e) => e.animal_id === id),
    assignments = data.assignments.filter((x) => x.animal_id === id && !x.revoked_at);
  const entries = data.entries.filter((e) => e.animal_id === id),
    shows = entries.map((e) => ({ entry: e, show: data.shows.find((s) => s.id === e.show_id) }));
  return (
    <>
      <Link className="back-link" href="/herd">
        <ArrowLeft size={15} />
        Back to {data.role === 'breeder' ? 'herd' : 'my animals'}
      </Link>
      <div className="profile-header">
        {photos[0]?.url ? (
          <ProfilePhoto url={photos[0].url} name={animal.name} />
        ) : (
          <AnimalAvatar name={animal.name} size="large" />
        )}
        <div className="grow">
          <div className="flex items-center gap-3 flex-wrap">
            <h1>{animal.name}</h1>
            <Status value={animal.archived_at ? 'archived' : animal.status} />
          </div>
          <p>
            {animal.identifier} <span>·</span>{' '}
            {data.breeds.find((b) => b.id === animal.breed_id)?.name || 'Breed unspecified'}{' '}
            <span>·</span> <span className="capitalize">{animal.sex}</span>
          </p>
          <small>
            <MapPin size={13} />
            {animal.location || 'Location not recorded'}
          </small>
        </div>
        <div className="profile-actions">
          {manage && record && (
            <Button variant="outline" onClick={() => setDialog('edit')}>
              <Pencil size={15} />
              Edit animal
            </Button>
          )}
          {record && (
            <Button onClick={() => setDialog('weight')}>
              <Plus size={16} />
              Record weight
            </Button>
          )}
        </div>
      </div>
      {animal.archived_at && (
        <div className="insight-warning mb-5">
          This animal is archived. Its history is preserved. Restore it to add records.
        </div>
      )}
      <div className="profile-summary">
        {[
          {
            icon: Scale,
            label: 'Current weight',
            value: weights[0] ? `${weights[0].weight} lb` : 'Not recorded',
          },
          {
            icon: CalendarDays,
            label: 'Date of birth',
            value: animal.birth_date ? formatDate(animal.birth_date) : 'Not recorded',
          },
          { icon: Heart, label: 'Health records', value: String(health.length) },
          {
            icon: UserRound,
            label: 'Exhibitor assignment',
            value: assignments.length ? 'Assigned' : 'Not assigned',
          },
        ].map((s) => (
          <div key={s.label}>
            <s.icon size={17} />
            <span>
              {s.label}
              <strong>{s.value}</strong>
            </span>
          </div>
        ))}
      </div>
      <div className="tabs profile-tabs" role="tablist" aria-label="Animal profile sections">
        {['Overview', 'Timeline', 'Weights', 'Health', 'Lineage', 'Shows', 'Photos', 'Journal'].map(
          (t) => (
            <button
              key={t}
              role="tab"
              aria-selected={t === tab}
              className={t === tab ? 'selected' : ''}
              onClick={() => setTab(t)}
            >
              {t}
            </button>
          ),
        )}
      </div>
      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
      {tab === 'Overview' && (
        <div className="dashboard-grid">
          <section className="panel">
            <div className="panel-heading">
              <div>
                <h2>The essentials</h2>
                <p>A little context for the whole story.</p>
              </div>
            </div>
            <div className="detail-list">
              {Object.entries({
                Identifier: animal.identifier,
                Species: data.species.find((s) => s.id === animal.species_id)?.name || 'Unknown',
                Acquired: animal.acquisition_date
                  ? formatDate(animal.acquisition_date)
                  : 'Not recorded',
                ...Object.fromEntries(
                  Object.entries(animal.species_attributes).map(([k, v]) => [
                    k.replaceAll('_', ' '),
                    v || 'Not recorded',
                  ]),
                ),
              }).map(([k, v]) => (
                <div key={k}>
                  <span className="capitalize">{k}</span>
                  <strong>{v}</strong>
                </div>
              ))}
            </div>
            <div className="profile-note">
              <h3>Shared notes</h3>
              <p>{animal.notes || 'No shared notes yet.'}</p>
            </div>
          </section>
          <section className="panel">
            <div className="panel-heading">
              <div>
                <h2>Steady progress</h2>
                <p>The latest chapter in {animal.name}’s growth.</p>
              </div>
            </div>
            <GrowthChart weights={weights.slice(0, 30)} />
          </section>
        </div>
      )}
      {tab === 'Weights' && <Growth animalId={id} compact />}
      {tab === 'Timeline' && (
        <section className="panel">
          <div className="panel-heading">
            <h2>Animal timeline</h2>
          </div>
          <div className="timeline">
            {[
              ...events.map((e) => ({ id: e.id, date: e.created_at, description: e.description })),
              ...weights.map((w) => ({
                id: w.id,
                date: w.measured_on,
                description: `Weight recorded: ${w.weight} lb${w.note ? ' · ' + w.note : ''}`,
              })),
              ...health.map((h) => ({
                id: h.id,
                date: h.occurred_on,
                description: `${h.kind}: ${h.product}`,
              })),
            ]
              .toSorted((a, b) => b.date.localeCompare(a.date))
              .slice(0, 50)
              .map((e) => (
                <div key={e.id}>
                  <span className="timeline-dot" />
                  <div>
                    <small>{formatDate(e.date, data.time_zone)}</small>
                    <p>{e.description}</p>
                  </div>
                </div>
              ))}
          </div>
        </section>
      )}
      {tab === 'Health' && (
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>Health & care</h2>
              <p>Official care records, kept together.</p>
            </div>
            {manage && record && (
              <Button onClick={() => setDialog('health')}>
                <Plus size={16} />
                Add record
              </Button>
            )}
          </div>
          {health.length ? (
            <div className="record-list">
              {health.map((h) => (
                <article key={h.id}>
                  <Heart size={19} />
                  <div>
                    <small className="capitalize">
                      {h.kind} · {formatDate(h.occurred_on)} ·{' '}
                      {h.visibility === 'farm' ? 'Farm only' : 'Shared'}
                    </small>
                    <h3>{h.product}</h3>
                    <p>{h.note}</p>
                    {h.next_due_on && (
                      <span className="due-note">Next due {formatDate(h.next_due_on)}</span>
                    )}
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <Empty
              title="A fresh health record"
              description="Vaccinations, treatments, and care notes will appear here."
            />
          )}
        </section>
      )}
      {tab === 'Lineage' && (
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>Breeding & lineage</h2>
              <p>Known parents from this farm and species.</p>
            </div>
          </div>
          <div className="lineage-grid">
            {[
              ['Sire', animal.sire_id],
              ['Dam', animal.dam_id],
            ].map(([label, parentId]) => {
              const parent = data.animals.find((a) => a.id === parentId);
              return (
                <div className="lineage-card" key={label}>
                  <span className="eyebrow">{label}</span>
                  {parent ? (
                    <Link href={`/herd/${parent.id}`}>
                      <AnimalAvatar name={parent.name} />
                      <strong>{parent.name}</strong>
                      <small>{parent.identifier}</small>
                    </Link>
                  ) : (
                    <p>Not recorded</p>
                  )}
                </div>
              );
            })}
          </div>
          <p className="panel-footnote">
            Breeding, pregnancy, and litter workflows are planned for the next milestone.
          </p>
        </section>
      )}
      {tab === 'Shows' && (
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>Shows ahead</h2>
              <p>A plan for the next big day.</p>
            </div>
            {record && (
              <Button onClick={() => setDialog('show')}>
                <Plus size={15} />
                Plan a show
              </Button>
            )}
          </div>
          {shows.length ? (
            <div className="record-list">
              {shows.map(
                ({ entry, show }) =>
                  show && (
                    <article key={entry.id}>
                      <CalendarDays size={22} />
                      <div>
                        <small>
                          {formatDate(show.show_date)} · {show.location}
                        </small>
                        <h3>{show.name}</h3>
                        <p>
                          Weigh-in {formatDate(show.weigh_in_date)} · Target {entry.target_min}–
                          {entry.target_max} lb
                        </p>
                      </div>
                    </article>
                  ),
              )}
            </div>
          ) : (
            <Empty
              title="Your next season starts here"
              description="Plan a show to see a countdown and weight projection."
            />
          )}
        </section>
      )}
      {tab === 'Photos' && (
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>Photo journal</h2>
              <p>See how far they’ve come.</p>
            </div>
            {record && <PhotoUpload animal={animal} />}
          </div>
          {photos.length ? (
            <div className="photo-grid">
              {photos.map((p) => (
                <figure key={p.id}>
                  {/* Private signed URLs and local demo photos. */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.url} alt={p.caption || animal.name} />
                  <figcaption>{p.caption}</figcaption>
                </figure>
              ))}
            </div>
          ) : (
            <Empty
              title="Make a little history"
              description="Add a photo to begin this animal’s visual story."
              action={<ImageIcon className="mx-auto mt-3" />}
            />
          )}
        </section>
      )}
      {tab === 'Journal' && (
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>Notes from the barn</h2>
              <p>Small observations worth remembering.</p>
            </div>
            {record && (
              <Button onClick={() => setDialog('note')}>
                <Plus size={16} />
                Add entry
              </Button>
            )}
          </div>
          {notes.length ? (
            <div className="record-list">
              {notes.map((n) => (
                <article key={n.id}>
                  <FileText size={20} />
                  <div>
                    <small>
                      {formatDate(n.created_at, data.time_zone)} ·{' '}
                      {n.visibility === 'private' ? 'Only me' : 'Shared with animal team'}
                    </small>
                    <p className="whitespace-pre-wrap">{n.body}</p>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <Empty
              title="Room for your observations"
              description="Keep a private note or share an update with the animal’s team."
            />
          )}
        </section>
      )}
      {manage && (
        <div className="profile-bottom-actions">
          <Button variant="outline" onClick={() => setDialog('assign')} disabled={!record}>
            <UserRound size={15} />
            Assign exhibitor
          </Button>
          <Button variant="ghost" onClick={() => setDialog('archive')}>
            {animal.archived_at ? <RotateCcw size={15} /> : <Archive size={15} />}{' '}
            {animal.archived_at ? 'Restore animal' : 'Archive animal'}
          </Button>
        </div>
      )}
      <AnimalDialog
        open={dialog === 'edit'}
        onOpenChange={(v) => setDialog(v ? 'edit' : '')}
        animal={animal}
      />
      <WeightDialog
        open={dialog === 'weight'}
        onOpenChange={(v) => setDialog(v ? 'weight' : '')}
        animalId={id}
      />
      <ShowDialog
        open={dialog === 'show'}
        onOpenChange={(v) => setDialog(v ? 'show' : '')}
        animalId={id}
      />
      {(['health', 'note', 'assign'] as const).map((kind) => (
        <RecordDialog
          key={kind}
          kind={kind}
          open={dialog === kind}
          onOpenChange={(v) => setDialog(v ? kind : '')}
          animalId={id}
        />
      ))}
      <Dialog
        open={dialog === 'archive'}
        onOpenChange={(v) => setDialog(v ? 'archive' : '')}
        title={animal.archived_at ? 'Restore this animal?' : 'Archive this animal?'}
        description="History stays in the record. You can restore archived animals from the herd list."
      >
        <Button
          variant={animal.archived_at ? 'default' : 'destructive'}
          onClick={async () => {
            const r = await save('archive', { id, archived: !animal.archived_at });
            if (!r.ok) setError(r.error);
            setDialog('');
          }}
        >
          {animal.archived_at ? 'Restore animal' : 'Archive animal'}
        </Button>
      </Dialog>
    </>
  );
}

function ProfilePhoto({ url, name }: { url: string; name: string }) {
  // Private signed URLs are renewed on server navigation.
  // eslint-disable-next-line @next/next/no-img-element
  return <img className="profile-primary-photo" src={url} alt={name} />;
}
