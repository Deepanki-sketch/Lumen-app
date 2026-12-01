import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getPhotoConnections } from '@/lib/archive/connections';
import {
  formatArchiveDate,
  formatCameraSummary,
  formatCoordinates,
  formatTimestamp,
} from '@/lib/archive/format';
import { requireGraph } from '@/lib/archive/graph';
import { isPromptDismissed } from '@/lib/archive/prompts';
import { GentlePrompt } from '@/components/GentlePrompt';
import { NotesSection } from '@/components/NotesSection';
import { PhotoImage } from '@/components/PhotoImage';
import { PhotoSheet } from '@/components/PhotoSheet';
import { StatusTag } from '@/components/StatusTag';
import { TrailMark } from '@/components/TrailProvider';

export default async function PhotographDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { ctx, graph } = await requireGraph();
  const data = getPhotoConnections(graph, id);
  if (!data) notFound();

  const { photo, metadata, event, place, taggedPeople, siblingPhotos, reflections } = data;
  const placesById = new Map(graph.places.map((p) => [p.id, p]));
  const title = photo.title ?? 'Photograph';
  const camera = formatCameraSummary(metadata);
  const coords = formatCoordinates(metadata?.gps_lat, metadata?.gps_lng);
  const promptKey = `photo:${photo.id}`;
  const showGentlePrompt =
    reflections.length === 0 && !(await isPromptDismissed(ctx, promptKey));

  return (
    <>
      <TrailMark label={title} />

      <header className="page-head">
        <p className="annotation">Photograph plate</p>
        <div className="detail-title-bar">
          <h1>{title}</h1>
          <StatusTag status={photo.status} />
        </div>
        {photo.caption && <p className="lead">{photo.caption}</p>}
      </header>

      <div className="photo-feature-grid">
        <div className="photo-stage">
          <PhotoImage
            photoId={photo.id}
            alt={title}
            width={photo.width}
            height={photo.height}
            variant="full"
            className="photo-stage-img"
          />
        </div>

        <aside className="photo-dossier" aria-label="Photograph details">
          <h2>Context &amp; details</h2>
          <dl className="meta-list">
            <div>
              <dt>Date taken</dt>
              <dd>
                {formatArchiveDate(photo.taken_on, photo.taken_precision)}
                <span className="secondary"> ({photo.taken_basis})</span>
              </dd>
            </div>

            <div>
              <dt>Where it was taken</dt>
              <dd>
                {place ? (
                  <Link href={`/places/${place.id}`}>{place.name}</Link>
                ) : (
                  <span className="secondary">Place not yet recorded</span>
                )}
              </dd>
            </div>

            <div>
              <dt>Occasion or event</dt>
              <dd>
                {event ? (
                  <Link href={`/events/${event.id}`}>{event.title}</Link>
                ) : (
                  <span className="secondary">Not linked to an event</span>
                )}
              </dd>
            </div>

            <div>
              <dt>People shown</dt>
              <dd>
                {taggedPeople.length === 0 ? (
                  <span className="secondary">No one tagged yet</span>
                ) : (
                  <ul className="inline-links">
                    {taggedPeople.map(({ person, linkStatus }) => (
                      <li key={person.id}>
                        <Link href={`/people/${person.id}`}>{person.display_name}</Link>
                        {linkStatus !== 'verified' && (
                          <>
                            {' '}
                            <StatusTag status={linkStatus} />
                          </>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </dd>
            </div>
          </dl>

          <hr className="rule" />

          <p className="annotation">Recorded photograph metadata</p>
          <dl className="meta-list">
            <div>
              <dt>Camera capture time</dt>
              <dd>
                {metadata?.capture_at
                  ? `${formatTimestamp(metadata.capture_at)} (${metadata.capture_source})`
                  : 'Not recorded'}
              </dd>
            </div>
            <div>
              <dt>Added to archive</dt>
              <dd>{formatTimestamp(metadata?.uploaded_at ?? photo.created_at)}</dd>
            </div>
            <div>
              <dt>File modified date</dt>
              <dd>{formatTimestamp(metadata?.file_modified_at)}</dd>
            </div>
            {camera && (
              <div>
                <dt>Camera &amp; lens</dt>
                <dd>{camera}</dd>
              </div>
            )}
            {coords && (
              <div>
                <dt>Recorded coordinates</dt>
                <dd>{coords}</dd>
              </div>
            )}
          </dl>
        </aside>
      </div>

      {siblingPhotos.length > 0 && event && (
        <section aria-labelledby="more-event-photos" className="archive-section">
          <hr className="rule" />
          <p className="annotation">From the same occasion</p>
          <h2 id="more-event-photos">More photographs from {event.title}</h2>
          <PhotoSheet photos={siblingPhotos} placesById={placesById} variant="compact" />
        </section>
      )}

      {showGentlePrompt && (
        <GentlePrompt
          promptKey={promptKey}
          message="Would you like to save a story with this photograph, or leave it as it is for now?"
        />
      )}

      <NotesSection
        target={{ kind: 'photo', id: photo.id }}
        reflections={reflections}
        promptLabel="Add a story or note about this photograph"
        canManage={ctx.role === 'caregiver'}
      />
    </>
  );
}
