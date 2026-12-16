import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getPersonConnections } from '@/lib/archive/connections';
import { formatArchiveDate } from '@/lib/archive/format';
import { requireGraph } from '@/lib/archive/graph';
import { isPromptDismissed } from '@/lib/archive/prompts';
import { EventList } from '@/components/EventList';
import { GentlePrompt } from '@/components/GentlePrompt';
import { Monogram } from '@/components/Monogram';
import { NotesSection } from '@/components/NotesSection';
import { PhotoImage } from '@/components/PhotoImage';
import { PhotoSheet } from '@/components/PhotoSheet';
import { StatusTag } from '@/components/StatusTag';
import { TrailMark } from '@/components/TrailProvider';

export default async function PersonDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { ctx, graph } = await requireGraph();
  const data = getPersonConnections(graph, id);
  if (!data) notFound();

  const { person, relations, photos, events, places, reflections } = data;
  const placesById = new Map(graph.places.map((p) => [p.id, p]));
  const leadPhoto = photos[0] ?? null;
  const promptKey = `person:${person.id}`;
  const showGentlePrompt =
    reflections.length === 0 && !(await isPromptDismissed(ctx, promptKey));

  return (
    <>
      <TrailMark label={person.display_name} />

      <header className="detail-head detail-person-spread">
        <div>
          <div className="detail-identity">
            <Monogram name={person.display_name} large />
            <div>
              <p className="annotation">
                Person record
                {person.relationship_label ? ` / ${person.relationship_label}` : ''}
              </p>
              <h1>{person.display_name}</h1>
              <div className="detail-meta-row">
                <StatusTag status={person.status} />
                <span className="secondary">
                  Born: {formatArchiveDate(person.birth_date, person.birth_precision)}
                </span>
                {person.aliases.length > 0 && (
                  <span className="secondary">
                    Also known as: {person.aliases.join(', ')}
                  </span>
                )}
              </div>
            </div>
          </div>

          {person.notes && <p className="lead">{person.notes}</p>}
        </div>

        {leadPhoto && (
          <figure className="detail-person-plate">
            <Link href={`/photographs/${leadPhoto.id}`} className="plate-link">
              <PhotoImage
                photoId={leadPhoto.id}
                alt={leadPhoto.title ?? person.display_name}
                width={leadPhoto.width}
                height={leadPhoto.height}
                variant="thumb"
                className="plate-img"
              />
            </Link>
            <figcaption className="annotation" style={{ marginTop: '.45rem' }}>
              Connected plate: {leadPhoto.title ?? 'Photograph'}
            </figcaption>
          </figure>
        )}
      </header>

      {relations.length > 0 && (
        <section aria-labelledby="relations-heading" className="archive-section">
          <hr className="rule" />
          <p className="annotation">Connections</p>
          <h2 id="relations-heading">How people are connected</h2>
          <ul className="relation-list">
            {relations.map((rel) => (
              <li key={rel.id} className="relation-row">
                <Link href={`/people/${rel.person.id}`}>{rel.person.display_name}</Link>
                <span className="secondary">{rel.label}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="places-heading" className="archive-section">
        <hr className="rule" />
        <p className="annotation">Shared places</p>
        <h2 id="places-heading">Places connected with {person.display_name}</h2>
        {places.length === 0 ? (
          <p className="secondary">No places are connected yet.</p>
        ) : (
          <ul className="link-ledger">
            {places.map((place) => (
              <li key={place.id}>
                <Link href={`/places/${place.id}`}>{place.name}</Link>
                {place.description && <p className="secondary">{place.description}</p>}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="events-heading" className="archive-section">
        <hr className="rule" />
        <p className="annotation">Milestones</p>
        <h2 id="events-heading">Events together</h2>
        <EventList events={events} placesById={placesById} />
      </section>

      <section aria-labelledby="photos-heading" className="archive-section">
        <hr className="rule" />
        <p className="annotation">Contact sheet</p>
        <h2 id="photos-heading">Photographs with {person.display_name}</h2>
        <PhotoSheet photos={photos} placesById={placesById} variant="compact" />
      </section>

      {showGentlePrompt && (
        <GentlePrompt
          promptKey={promptKey}
          message={`Would you like to add a personal note about ${person.display_name}, or leave this page as it is for now?`}
        />
      )}

      <NotesSection
        target={{ kind: 'person', id: person.id }}
        reflections={reflections}
        promptLabel={`Add a note about ${person.display_name}`}
        canManage={ctx.role === 'caregiver'}
      />
    </>
  );
}
