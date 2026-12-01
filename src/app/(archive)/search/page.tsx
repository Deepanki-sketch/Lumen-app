import Link from 'next/link';
import { formatTimestamp } from '@/lib/archive/format';
import { requireGraph } from '@/lib/archive/graph';
import { searchArchive } from '@/lib/archive/search';
import { EventList } from '@/components/EventList';
import { PeopleList } from '@/components/PeopleList';
import { PhotoSheet } from '@/components/PhotoSheet';
import { StatusTag } from '@/components/StatusTag';
import { TrailMark } from '@/components/TrailProvider';

type SearchParams = Promise<{ q?: string }>;

export default async function SearchPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const { q = '' } = await searchParams;
  const { graph } = await requireGraph();
  const results = searchArchive(graph, q);
  const placesById = new Map(graph.places.map((p) => [p.id, p]));

  const sampleSuggestions = [
    graph.people[1]?.display_name.split(' ')[0] ?? 'Tom',
    graph.places[1]?.aliases[0] ?? graph.places[0]?.name ?? 'cottage',
    '1974',
    'rain',
  ];

  return (
    <>
      <TrailMark label={results.query ? `Search: ${results.query}` : 'Search'} />

      <header className="page-head">
        <p className="annotation">Archive search</p>
        <h1>Find in your archive</h1>
        <p className="lead secondary">
          Search across people, photographs, places, events, and saved personal notes in {graph.archive.owner_name}&apos;s archive.
        </p>
      </header>

      <form method="get" action="/search" className="search-form" role="search" aria-label="Search archive">
        <label htmlFor="archive-search-input">Person, place, year, or word</label>
        <div className="search-row">
          <input
            id="archive-search-input"
            name="q"
            type="search"
            defaultValue={results.query}
            placeholder="For example: Tom, cottage, 1974, rain..."
          />
          <button type="submit" className="btn btn-primary">
            Search archive
          </button>
          {results.query && (
            <Link href="/search" className="btn">
              Clear
            </Link>
          )}
        </div>
      </form>

      <div className="suggestion-strip">
        <span className="secondary">Try searching:</span>
        {sampleSuggestions.map((term) => (
          <Link key={term} href={`/search?q=${encodeURIComponent(term)}`} className="inline-action">
            {term}
          </Link>
        ))}
      </div>

      <hr className="rule" />

      {!results.query ? (
        <p className="secondary">
          Enter any name, place, year, or memory word above to see matching records.
        </p>
      ) : results.total === 0 ? (
        <div className="empty-box">
          <p>
            Nothing matched <strong>{results.query}</strong> across people, places, events, photographs, or reflections.
          </p>
          <p className="secondary">
            Try a shorter word, a first name, or a place name, or return to Home.
          </p>
        </div>
      ) : (
        <div className="search-results">
          <p className="annotation">
            {results.total} {results.total === 1 ? 'matching record' : 'matching records'} for &ldquo;{results.query}&rdquo;
          </p>

          {results.people.length > 0 && (
            <section aria-labelledby="res-people" className="archive-section">
              <h2 id="res-people">People ({results.people.length})</h2>
              <PeopleList people={results.people} />
            </section>
          )}

          {results.photographs.length > 0 && (
            <section aria-labelledby="res-photos" className="archive-section">
              <hr className="rule" />
              <h2 id="res-photos">Photographs ({results.photographs.length})</h2>
              <PhotoSheet photos={results.photographs} placesById={placesById} variant="compact" />
            </section>
          )}

          {results.places.length > 0 && (
            <section aria-labelledby="res-places" className="archive-section">
              <hr className="rule" />
              <h2 id="res-places">Places ({results.places.length})</h2>
              <ul className="link-ledger">
                {results.places.map((pl) => (
                  <li key={pl.id}>
                    <div className="detail-title-bar">
                      <Link href={`/places/${pl.id}`} className="inline-action">
                        {pl.name}
                      </Link>
                      <StatusTag status={pl.status} />
                    </div>
                    {pl.description && <p className="secondary">{pl.description}</p>}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {results.events.length > 0 && (
            <section aria-labelledby="res-events" className="archive-section">
              <hr className="rule" />
              <h2 id="res-events">Events ({results.events.length})</h2>
              <EventList events={results.events} placesById={placesById} />
            </section>
          )}

          {results.reflections.length > 0 && (
            <section aria-labelledby="res-notes" className="archive-section">
              <hr className="rule" />
              <h2 id="res-notes">Personal notes &amp; reflections ({results.reflections.length})</h2>
              <ul className="reflection-list">
                {results.reflections.map(({ reflection, targetLabel, targetHref }) => (
                  <li key={reflection.id} className="reflection-item">
                    <div className="reflection-meta">
                      <StatusTag status={reflection.status} />
                      <span className="annotation">{formatTimestamp(reflection.created_at)}</span>
                    </div>
                    <p className="reflection-body">{reflection.body}</p>
                    <Link href={targetHref} className="inline-action">
                      Open {targetLabel}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}
    </>
  );
}
