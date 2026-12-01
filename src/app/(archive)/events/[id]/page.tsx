import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getEventConnections } from '@/lib/archive/connections';
import { formatArchiveDate } from '@/lib/archive/format';
import { requireGraph } from '@/lib/archive/graph';
import { NotesSection } from '@/components/NotesSection';
import { PhotoSheet } from '@/components/PhotoSheet';
import { StatusTag } from '@/components/StatusTag';
import { TrailMark } from '@/components/TrailProvider';

export default async function EventDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { ctx, graph } = await requireGraph();
  const data = getEventConnections(graph, id);
  if (!data) notFound();

  const { event, place, people, photos, reflections } = data;
  const placesById = new Map(graph.places.map((p) => [p.id, p]));

  return (
    <>
      <TrailMark label={event.title} />

      <header className="page-head">
        <p className="annotation">
          Event / {formatArchiveDate(event.starts_on, event.starts_precision)}
        </p>
        <div className="detail-title-bar">
          <h1>{event.title}</h1>
          <StatusTag status={event.status} />
        </div>
        {event.description && <p className="lead">{event.description}</p>}
        {place && (
          <p className="secondary">
            Place: <Link href={`/places/${place.id}`}>{place.name}</Link>
          </p>
        )}
      </header>

      <section aria-labelledby="event-people-heading" className="archive-section">
        <hr className="rule" />
        <p className="annotation">Participants</p>
        <h2 id="event-people-heading">People who were there</h2>
        {people.length === 0 ? (
          <p className="secondary">No people are linked to this event yet.</p>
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

      <section aria-labelledby="event-photos-heading" className="archive-section">
        <hr className="rule" />
        <p className="annotation">Contact sheet</p>
        <h2 id="event-photos-heading">Photographs from this occasion</h2>
        <PhotoSheet photos={photos} placesById={placesById} variant="compact" />
      </section>

      <NotesSection
        target={{ kind: 'event', id: event.id }}
        reflections={reflections}
        promptLabel={`Add a memory about ${event.title}`}
        canManage={ctx.role === 'caregiver'}
      />
    </>
  );
}
