import Link from 'next/link';
import {
  getTimelineEntries,
  listAvailableDecades,
  type TimelineEntry,
} from '@/lib/archive/connections';
import { formatArchiveDate } from '@/lib/archive/format';
import { requireGraph } from '@/lib/archive/graph';
import { PhotoImage } from '@/components/PhotoImage';
import { StatusTag } from '@/components/StatusTag';

type SearchParams = Promise<{
  person?: string;
  place?: string;
  kind?: string;
  decade?: string;
}>;

type EraBand = 'dawn' | 'day' | 'dusk' | 'night';

function eraBandFor(groupKey: string): { band: EraBand; subtitle: string } {
  if (groupKey === 'unknown') {
    return { band: 'night', subtitle: 'Dates still to be confirmed' };
  }
  const yearNum = Number.parseInt(groupKey, 10);
  if (Number.isNaN(yearNum)) {
    return { band: 'day', subtitle: 'Chronological group' };
  }
  if (yearNum < 1970) {
    return { band: 'dawn', subtitle: 'Morning years & early life' };
  }
  if (yearNum < 2000) {
    return { band: 'day', subtitle: 'Middle decades' };
  }
  if (yearNum < 2020) {
    return { band: 'dusk', subtitle: 'Recent decades' };
  }
  return { band: 'night', subtitle: 'Evening & latest chapters' };
}

function groupEntriesByPeriod(entries: TimelineEntry[]): Array<{ key: string; items: TimelineEntry[] }> {
  const groups = new Map<string, TimelineEntry[]>();
  for (const entry of entries) {
    const key = entry.decade ?? 'unknown';
    groups.set(key, [...(groups.get(key) ?? []), entry]);
  }
  return [...groups.entries()].map(([key, items]) => ({ key, items }));
}

export default async function TimelinePage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const params = await searchParams;
  const { graph } = await requireGraph();

  const kind =
    params.kind === 'event' || params.kind === 'photo' ? params.kind : 'all';
  const personId = params.person || '';
  const placeId = params.place || '';
  const decade = params.decade || 'all';

  const entries = getTimelineEntries(graph, {
    kind,
    personId: personId || undefined,
    placeId: placeId || undefined,
    decade,
  });
  const decades = listAvailableDecades(graph);
  const hasFilters = Boolean(personId || placeId || kind !== 'all' || decade !== 'all');
  const grouped = groupEntriesByPeriod(entries);
  const photosById = new Map(graph.photos.map((ph) => [ph.id, ph]));

  return (
    <>
      <header className="page-head">
        <p className="annotation">Chronology / Timeline</p>
        <h1>Life timeline</h1>
        <p className="lead secondary">
          Moments and photographs arranged across time, shifting subtly from early morning years to evening chapters. Approximate dates sit at the start of their month, year, or decade.
        </p>
      </header>

      <form method="get" action="/timeline" className="filter-bar" aria-label="Filter timeline">
        <div className="filter-field">
          <label htmlFor="filter-person">Person</label>
          <select id="filter-person" name="person" defaultValue={personId}>
            <option value="">All people</option>
            {graph.people.map((p) => (
              <option key={p.id} value={p.id}>
                {p.display_name}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-field">
          <label htmlFor="filter-place">Place</label>
          <select id="filter-place" name="place" defaultValue={placeId}>
            <option value="">All places</option>
            {graph.places.map((pl) => (
              <option key={pl.id} value={pl.id}>
                {pl.name}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-field">
          <label htmlFor="filter-kind">Type</label>
          <select id="filter-kind" name="kind" defaultValue={kind}>
            <option value="all">Events and photographs</option>
            <option value="event">Events only</option>
            <option value="photo">Photographs only</option>
          </select>
        </div>

        <div className="filter-field">
          <label htmlFor="filter-decade">Period</label>
          <select id="filter-decade" name="decade" defaultValue={decade}>
            <option value="all">All periods</option>
            {decades.map((d) => (
              <option key={d} value={d}>
                {d === 'unknown' ? 'Date unknown' : d}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-actions">
          <button type="submit" className="btn btn-primary">
            Apply filters
          </button>
          {hasFilters && (
            <Link href="/timeline" className="btn">
              Show all
            </Link>
          )}
        </div>
      </form>

      <hr className="rule" />

      {grouped.length === 0 ? (
        <div className="empty-box">
          <p>No timeline entries match those filters.</p>
          <Link href="/timeline" className="btn">
            Clear filters
          </Link>
        </div>
      ) : (
        <div className="timeline-eras">
          {grouped.map((group) => {
            const { band, subtitle } = eraBandFor(group.key);
            const headingLabel = group.key === 'unknown' ? 'Date unknown' : group.key;

            return (
              <section
                key={group.key}
                className={`timeline-era-band era-${band}`}
                aria-labelledby={`era-${group.key}`}
              >
                <header className="era-band-head">
                  <div>
                    <p className="era-subtitle">{subtitle}</p>
                    <h2 id={`era-${group.key}`}>{headingLabel}</h2>
                  </div>
                  <span className="era-count">
                    {group.items.length} {group.items.length === 1 ? 'entry' : 'entries'}
                  </span>
                </header>

                <ol className="ledger-list">
                  {group.items.map((entry) => {
                    const href =
                      entry.kind === 'event'
                        ? `/events/${entry.id}`
                        : `/photographs/${entry.id}`;
                    const photo =
                      entry.kind === 'photo' ? photosById.get(entry.id) ?? null : null;

                    return (
                      <li key={`${entry.kind}-${entry.id}`} className="ledger-row timeline-item-row">
                        <div className="ledger-date">
                          <span className="era-item-date">
                            {formatArchiveDate(entry.date, entry.precision)}
                          </span>
                          <span className="ledger-kind">
                            {entry.kind === 'event' ? 'Event' : 'Photograph'}
                          </span>
                        </div>

                        <div className="ledger-body">
                          <div className="timeline-item-content">
                            {photo && (
                              <Link href={href} className="timeline-thumb-link">
                                <PhotoImage
                                  photoId={photo.id}
                                  alt={entry.title}
                                  width={photo.width}
                                  height={photo.height}
                                  variant="thumb"
                                  className="timeline-thumb-img"
                                />
                              </Link>
                            )}

                            <div>
                              <div className="ledger-title-row">
                                <h3>
                                  <Link href={href}>{entry.title}</Link>
                                </h3>
                                <StatusTag status={entry.status} />
                              </div>

                              {entry.summary && <p>{entry.summary}</p>}

                              <div className="ledger-links">
                                {entry.placeId && entry.placeName && (
                                  <span>
                                    Place:{' '}
                                    <Link href={`/places/${entry.placeId}`}>
                                      {entry.placeName}
                                    </Link>
                                  </span>
                                )}
                                {entry.people.length > 0 && (
                                  <span>
                                    People:{' '}
                                    {entry.people.map((person, idx) => (
                                      <span key={person.id}>
                                        {idx > 0 ? ', ' : ''}
                                        <Link href={`/people/${person.id}`}>
                                          {person.display_name}
                                        </Link>
                                      </span>
                                    ))}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ol>
              </section>
            );
          })}
        </div>
      )}
    </>
  );
}
