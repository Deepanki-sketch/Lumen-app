import Link from 'next/link';
import { getPlaceConnections } from '@/lib/archive/connections';
import { formatCoordinates } from '@/lib/archive/format';
import { requireGraph } from '@/lib/archive/graph';
import { StatusTag } from '@/components/StatusTag';

export default async function PlacesPage() {
  const { graph } = await requireGraph();

  return (
    <>
      <header className="page-head">
        <p className="annotation">Gazetteer / Places</p>
        <h1>Places</h1>
        <p className="lead secondary">
          Homes, landmarks, and familiar landscapes in {graph.archive.owner_name}&apos;s life.
        </p>
      </header>

      <hr className="rule" />

      {graph.places.length === 0 ? (
        <p className="secondary">No places are recorded in this archive yet.</p>
      ) : (
        <ul className="places-ledger">
          {graph.places.map((place, index) => {
            const conn = getPlaceConnections(graph, place.id);
            const coords = formatCoordinates(place.lat, place.lng);
            return (
              <li key={place.id} className="place-row">
                <div className="place-row-head">
                  <span className="annotation">LOC {String(index + 1).padStart(2, '0')}</span>
                  <StatusTag status={place.status} />
                </div>
                <h2>
                  <Link href={`/places/${place.id}`}>{place.name}</Link>
                </h2>
                {place.description && <p>{place.description}</p>}
                <div className="place-row-foot secondary">
                  {coords && <span>Coordinates: {coords}</span>}
                  {conn && (
                    <span>
                      {conn.events.length} {conn.events.length === 1 ? 'event' : 'events'},{' '}
                      {conn.photos.length} {conn.photos.length === 1 ? 'photograph' : 'photographs'}
                    </span>
                  )}
                  <Link href={`/places/${place.id}`} className="inline-action">
                    Open place
                  </Link>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
