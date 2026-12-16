import Link from 'next/link';
import { getPlaceConnections } from '@/lib/archive/connections';
import { formatCoordinates } from '@/lib/archive/format';
import { requireGraph } from '@/lib/archive/graph';
import { PhotoImage } from '@/components/PhotoImage';
import { StatusTag } from '@/components/StatusTag';

export default async function PlacesPage() {
  const { graph } = await requireGraph();

  return (
    <>
      <header className="page-head">
        <p className="annotation">Gazetteer / Places</p>
        <h1>Places</h1>
        <p className="lead secondary">
          Homes, coastal cottages, parishes, and familiar walks in {graph.archive.owner_name}&apos;s life.
        </p>
      </header>

      <hr className="rule" />

      {graph.places.length === 0 ? (
        <p className="secondary">No places are recorded in this archive yet.</p>
      ) : (
        <ul className="places-editorial-list">
          {graph.places.map((place, index) => {
            const conn = getPlaceConnections(graph, place.id);
            const leadPhoto = conn?.photos[0] ?? null;
            const coords = formatCoordinates(place.lat, place.lng);
            return (
              <li key={place.id} className="place-editorial-row">
                <Link href={`/places/${place.id}`} className="place-editorial-media">
                  {leadPhoto ? (
                    <PhotoImage
                      photoId={leadPhoto.id}
                      alt={leadPhoto.title ?? place.name}
                      width={leadPhoto.width}
                      height={leadPhoto.height}
                      variant="thumb"
                      className="place-editorial-img"
                    />
                  ) : (
                    <div className="place-editorial-placeholder">
                      <span className="annotation">LOC {String(index + 1).padStart(2, '0')}</span>
                      <span>No photograph linked yet</span>
                    </div>
                  )}
                </Link>

                <div className="place-editorial-body">
                  <div className="place-row-head">
                    <span className="annotation">LOC {String(index + 1).padStart(2, '0')}</span>
                    <StatusTag status={place.status} />
                  </div>

                  <h2>
                    <Link href={`/places/${place.id}`}>{place.name}</Link>
                  </h2>

                  {place.description && <p>{place.description}</p>}

                  {conn && conn.people.length > 0 && (
                    <p className="secondary">
                      Connected people:{' '}
                      {conn.people.map((person, pIdx) => (
                        <span key={person.id}>
                          {pIdx > 0 ? ', ' : ''}
                          <Link href={`/people/${person.id}`}>{person.display_name}</Link>
                        </span>
                      ))}
                    </p>
                  )}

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
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
