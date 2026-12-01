import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getPlaceConnections } from '@/lib/archive/connections';
import { formatCoordinates } from '@/lib/archive/format';
import { requireGraph } from '@/lib/archive/graph';
import { EventList } from '@/components/EventList';
import { NotesSection } from '@/components/NotesSection';
import { PhotoSheet } from '@/components/PhotoSheet';
import { StatusTag } from '@/components/StatusTag';
import { TrailMark } from '@/components/TrailProvider';

export default async function PlaceDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { ctx, graph } = await requireGraph();
  const data = getPlaceConnections(graph, id);
  if (!data) notFound();

  const { place, events, photos, people, reflections } = data;
  const placesById = new Map(graph.places.map((p) => [p.id, p]));
  const coords = formatCoordinates(place.lat, place.lng);

  return (
    <>
      <TrailMark label={place.name} />

      <header className="page-head">
        <p className="annotation">Place record</p>
        <div className="detail-title-bar">
          <h1>{place.name}</h1>
          <StatusTag status={place.status} />
        </div>
        {place.description && <p className="lead">{place.description}</p>}
        <div className="detail-meta-row secondary">
          {coords && <span>Coordinates: {coords}</span>}
          {place.aliases.length > 0 && <span>Also called: {place.aliases.join(', ')}</span>}
        </div>
      </header>

      <section aria-labelledby="place-people-heading" className="archive-section">
        <hr className="rule" />
        <p className="annotation">Companions</p>
        <h2 id="place-people-heading">People connected with {place.name}</h2>
        {people.length === 0 ? (
          <p className="secondary">No people are connected with this place yet.</p>
        ) : (
          <ul className="chip-links">
            {people.map((person) => (
              <li key={person.id}>
                <Link href={`/people/${person.id}`} className="btn">
                  {person.display_name}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="place-events-heading" className="archive-section">
        <hr className="rule" />
        <p className="annotation">Occasions</p>
        <h2 id="place-events-heading">Events at {place.name}</h2>
        <EventList events={events} placesById={placesById} />
      </section>

      <section aria-labelledby="place-photos-heading" className="archive-section">
        <hr className="rule" />
        <p className="annotation">Contact sheet</p>
        <h2 id="place-photos-heading">Photographs taken here</h2>
        <PhotoSheet photos={photos} placesById={placesById} variant="compact" />
      </section>

      <NotesSection
        target={{ kind: 'place', id: place.id }}
        reflections={reflections}
        promptLabel={`Add a note about ${place.name}`}
        canManage={ctx.role === 'caregiver'}
      />
    </>
  );
}
