'use client';
import { useState } from 'react';
import Link from 'next/link';
import {
  Search,
  Plus,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  SlidersHorizontal,
  Archive,
  RotateCcw,
} from 'lucide-react';
import { useWorkspace } from './workspace-provider';
import { AnimalDialog } from './forms';
import { Button } from './ui/button';
import { PageHeading, AnimalAvatar, Status, Empty } from './common';
import { formatDate } from '@/lib/utils';
export function Herd() {
  const { data, save } = useWorkspace();
  const [add, setAdd] = useState(false),
    [search, setSearch] = useState(''),
    [tab, setTab] = useState('all'),
    [breed, setBreed] = useState('all'),
    [sort, setSort] = useState('name'),
    [page, setPage] = useState(1),
    [error, setError] = useState('');
  const breeder = data.role === 'breeder';
  const available = data.animals.filter(
    (a) =>
      breeder ||
      data.assignments.some(
        (x) => x.animal_id === a.id && x.exhibitor_id === data.user_id && !x.revoked_at,
      ),
  );
  const filtered = available
    .filter((a) => {
      const b = data.breeds.find((b) => b.id === a.breed_id)?.name || '';
      return (
        (tab === 'archived' ? !!a.archived_at : !a.archived_at) &&
        (tab === 'female' || tab === 'male'
          ? a.sex === tab
          : tab === 'all' || tab === 'archived'
            ? true
            : a.status === tab) &&
        (breed === 'all' || a.breed_id === breed) &&
        [a.name, a.identifier, b, ...Object.values(a.species_attributes)]
          .join(' ')
          .toLowerCase()
          .includes(search.toLowerCase())
      );
    })
    .toSorted((a, b) =>
      sort === 'name'
        ? a.name.localeCompare(b.name)
        : sort === 'birth'
          ? (b.birth_date || '').localeCompare(a.birth_date || '')
          : sort === 'weight'
            ? latest(b.id) - latest(a.id)
            : a.identifier.localeCompare(b.identifier),
    );
  function latest(id: string) {
    return (
      data.weights
        .filter((w) => w.animal_id === id)
        .toSorted((a, b) => b.measured_on.localeCompare(a.measured_on))[0]?.weight || 0
    );
  }
  const pages = Math.max(1, Math.ceil(filtered.length / 6));
  const current = Math.min(page, pages),
    rows = filtered.slice((current - 1) * 6, current * 6);
  return (
    <>
      <PageHeading
        eyebrow="A PLACE FOR EVERY ANIMAL"
        title={breeder ? 'Herd management' : 'My animals'}
        description={
          breeder
            ? 'Know your herd. Keep the details together.'
            : 'Your animals, their stories, and everything ahead.'
        }
        action={
          breeder && (
            <Button onClick={() => setAdd(true)}>
              <Plus size={17} />
              Add animal
            </Button>
          )
        }
      />
      <div className="herd-summary">
        <span>
          <strong>{available.filter((a) => !a.archived_at).length}</strong> active animals
        </span>
        <span>
          <strong>{available.filter((a) => a.sex === 'female' && !a.archived_at).length}</strong>{' '}
          females
        </span>
        <span>
          <strong>{available.filter((a) => a.sex === 'male' && !a.archived_at).length}</strong>{' '}
          males
        </span>
        <span className="ml-auto text-xs muted">Every animal has a story. Keep yours here.</span>
      </div>
      <section className="panel herd-panel">
        <div className="tabs" role="tablist" aria-label="Animal status">
          {[
            'all',
            'female',
            'male',
            'open',
            'bred',
            'pregnant',
            'available',
            'assigned',
            'archived',
          ].map((t) => (
            <button
              role="tab"
              aria-selected={tab === t}
              onClick={() => {
                setTab(t);
                setPage(1);
              }}
              className={tab === t ? 'selected' : ''}
              key={t}
            >
              {t === 'all'
                ? 'All animals'
                : t === 'female'
                  ? 'Females'
                  : t === 'male'
                    ? 'Males'
                    : t}
            </button>
          ))}
        </div>
        <div className="filter-bar">
          <label className="search-input">
            <Search size={17} />
            <input
              aria-label="Search animals"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search name, tag, ear notch, or breed…"
            />
          </label>
          <label className="filter-select">
            <SlidersHorizontal size={15} />
            <select
              aria-label="Filter breed"
              value={breed}
              onChange={(e) => {
                setBreed(e.target.value);
                setPage(1);
              }}
            >
              <option value="all">All breeds</option>
              {data.breeds.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </label>
          <select
            aria-label="Sort animals"
            className="sort-select"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
          >
            <option value="name">Name: A–Z</option>
            <option value="identifier">Identifier</option>
            <option value="birth">Youngest first</option>
            <option value="weight">Heaviest first</option>
          </select>
        </div>
        {error && (
          <p role="alert" className="form-error">
            {error}
          </p>
        )}
        {rows.length ? (
          <>
            <div className="table-wrap">
              <table className="herd-table">
                <thead>
                  <tr>
                    <th>Animal</th>
                    <th>Breed / Sex</th>
                    <th>Status</th>
                    <th>Latest weight</th>
                    <th>Location</th>
                    <th>
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((a) => (
                    <tr key={a.id}>
                      <td>
                        <Link className="animal-cell" href={`/herd/${a.id}`}>
                          <AnimalAvatar name={a.name} />
                          <span>
                            <strong>{a.name}</strong>
                            <small>{a.identifier}</small>
                          </span>
                        </Link>
                      </td>
                      <td>
                        <strong className="table-normal">
                          {data.breeds.find((b) => b.id === a.breed_id)?.name || 'Unspecified'}
                        </strong>
                        <small className="capitalize">
                          {a.sex}
                          {a.birth_date ? ` · ${formatDate(a.birth_date)}` : ''}
                        </small>
                      </td>
                      <td>
                        <Status value={a.archived_at ? 'archived' : a.status} />
                      </td>
                      <td>
                        {latest(a.id) ? (
                          <>
                            <strong className="table-normal">
                              {latest(a.id)} <span className="muted text-xs">lb</span>
                            </strong>
                            <small>Last recorded</small>
                          </>
                        ) : (
                          <span className="muted">No weight yet</span>
                        )}
                      </td>
                      <td className="muted text-xs">{a.location || '—'}</td>
                      <td>
                        <div className="flex gap-2 justify-end">
                          {breeder && (
                            <Button
                              size="icon"
                              variant="ghost"
                              aria-label={`${a.archived_at ? 'Restore' : 'Archive'} ${a.name}`}
                              onClick={async () => {
                                const r = await save('archive', {
                                  id: a.id,
                                  archived: !a.archived_at,
                                });
                                if (!r.ok) setError(r.error);
                              }}
                            >
                              {a.archived_at ? <RotateCcw size={16} /> : <Archive size={16} />}
                            </Button>
                          )}
                          <Link
                            href={`/herd/${a.id}`}
                            className="btn btn-icon btn-ghost"
                            aria-label={`View ${a.name}`}
                          >
                            <ArrowUpRight size={18} />
                          </Link>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="mobile-animal-cards">
              {rows.map((a) => (
                <article key={a.id}>
                  <Link
                    className="mobile-animal-heading"
                    href={`/herd/${a.id}`}
                    aria-label={`${a.name} ${a.identifier}`}
                  >
                    <AnimalAvatar name={a.name} />
                    <span className="grow">
                      <strong>{a.name}</strong>
                      <small>{a.identifier}</small>
                    </span>
                    <Status value={a.archived_at ? 'archived' : a.status} />
                    <ArrowUpRight size={16} />
                  </Link>
                  <div className="mobile-animal-details">
                    <span>
                      {data.breeds.find((b) => b.id === a.breed_id)?.name || 'Breed unspecified'} ·{' '}
                      {a.sex}
                    </span>
                    <strong>{latest(a.id) ? `${latest(a.id)} lb` : 'No weight yet'}</strong>
                    <small>{a.location || 'Location not recorded'}</small>
                    {breeder && (
                      <button
                        aria-label={`${a.archived_at ? 'Restore' : 'Archive'} ${a.name}`}
                        onClick={async () => {
                          const r = await save('archive', { id: a.id, archived: !a.archived_at });
                          if (!r.ok) setError(r.error);
                        }}
                      >
                        {a.archived_at ? <RotateCcw size={13} /> : <Archive size={13} />}
                      </button>
                    )}
                  </div>
                </article>
              ))}
            </div>
          </>
        ) : (
          <Empty
            title={search ? 'No matching animals' : 'No animals here yet'}
            description={
              search
                ? 'Try another search or adjust your filters.'
                : breeder
                  ? 'Add an animal to begin its record.'
                  : 'Your breeder can assign an animal using your account email.'
            }
          />
        )}
        <div className="pagination">
          <span>
            Showing {filtered.length ? (current - 1) * 6 + 1 : 0}–
            {Math.min(current * 6, filtered.length)} of {filtered.length} animals
          </span>
          <div>
            <Button
              variant="outline"
              size="icon"
              aria-label="Previous page"
              disabled={current === 1}
              onClick={() => setPage(current - 1)}
            >
              <ChevronLeft size={16} />
            </Button>
            <span>
              {current} / {pages}
            </span>
            <Button
              variant="outline"
              size="icon"
              aria-label="Next page"
              disabled={current === pages}
              onClick={() => setPage(current + 1)}
            >
              <ChevronRight size={16} />
            </Button>
          </div>
        </div>
      </section>
      <AnimalDialog open={add} onOpenChange={setAdd} />
    </>
  );
}
