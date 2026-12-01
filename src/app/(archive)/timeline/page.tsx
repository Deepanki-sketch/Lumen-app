import Link from 'next/link';
import {
  getTimelineEntries,
  listAvailableDecades,
} from '@/lib/archive/connections';
import { formatArchiveDate } from '@/lib/archive/format';
import { requireGraph } from '@/lib/archive/graph';
import { StatusTag } from '@/components/StatusTag';

type SearchParams = Promise<{
  person?: string;
  place?: string;
  kind?: string;
  decade?: string;
}>;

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

  return (
    <>
      <header className="page-head">
        <p className="annotation">Chronology / Timeline</p>
        <h1>Life timeline</h1>
        <p className="lead secondary">
          Events and dated photographs arranged in order. Approximate dates appear at the start of their month, year, or decade.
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

      {entries.length === 0 ? (
        <div className="empty-box">
          <p>No timeline entries match those filters.</p>
          <Link href="/timeline" className="btn">
            Clear filters
          </Link>
        </div>
      ) : (
        <ol className="ledger-list">
          {entries.map((entry) => {
            const href =
              entry.kind === 'event'
                ? `/events/${entry.id}`
                : `/photographs/${entry.id}`;

            return (
              <li key={`${entry.kind}-${entry.id}`} className="ledger-row">
                <div className="ledger-date">
                  <span className="annotation">
                    {formatArchiveDate(entry.date, entry.precision)}
                  </span>
                  <span className="secondary ledger-kind">
                    {entry.kind === 'event' ? 'Event' : 'Photograph'}
                  </span>
                </div>

                <div className="ledger-body">
                  <div className="ledger-title-row">
                    <h2>
                      <Link href={href}>{entry.title}</Link>
                    </h2>
                    <StatusTag status={entry.status} />
                  </div>
                  {entry.summary && <p>{entry.summary}</p>}
                  <div className="ledger-links secondary">
                    {entry.placeId && entry.placeName && (
                      <span>
                        Place: <Link href={`/places/${entry.placeId}`}>{entry.placeName}</Link>
                      </span>
                    )}
                    {entry.people.length > 0 && (
                      <span>
                        People:{' '}
                        {entry.people.map((person, idx) => (
                          <span key={person.id}>
                            {idx > 0 ? ', ' : ''}
                            <Link href={`/people/${person.id}`}>{person.display_name}</Link>
                          </span>
                        ))}
                      </span>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </>
  );
}
