import Link from 'next/link';
import { getPhotoConnections, getTimelineEntries } from '@/lib/archive/connections';
import { formatArchiveDate } from '@/lib/archive/format';
import { requireGraph } from '@/lib/archive/graph';
import { isPromptDismissed } from '@/lib/archive/prompts';
import { GentlePrompt } from '@/components/GentlePrompt';
import { HomeIntro, ReplayIntroButton, type IntroSpotlight } from '@/components/HomeIntro';
import { Monogram } from '@/components/Monogram';
import { PhotoImage } from '@/components/PhotoImage';
import { PhotoSheet } from '@/components/PhotoSheet';
import { StatusTag } from '@/components/StatusTag';

export default async function HomePage() {
  const { ctx, graph } = await requireGraph();
  const placesById = new Map(graph.places.map((p) => [p.id, p]));

  const ownerName = graph.archive.owner_name;
  const firstName = ownerName.trim().split(/\s+/)[0] || ownerName;

  const leadPhoto =
    graph.photos.find((ph) => {
      if (ph.status !== 'verified') return false;
      const conn = getPhotoConnections(graph, ph.id);
      return Boolean(conn && conn.taggedPeople.length > 0 && conn.reflections.length > 0);
    }) ??
    graph.photos[0] ??
    null;

  const leadConn = leadPhoto ? getPhotoConnections(graph, leadPhoto.id) : null;
  const leadReflection =
    leadConn?.reflections.find((r) => r.status === 'verified') ??
    leadConn?.reflections[0] ??
    null;

  const leadPerson =
    leadConn?.taggedPeople.find((tp) => tp.person.display_name !== ownerName)?.person ??
    leadConn?.taggedPeople[0]?.person ??
    null;

  const introSpotlight: IntroSpotlight = leadPhoto
    ? {
        photoId: leadPhoto.id,
        photoTitle: leadPhoto.title ?? 'Photograph',
        photoWidth: leadPhoto.width,
        photoHeight: leadPhoto.height,
        personName: leadPerson?.display_name ?? null,
        personRelationship: leadPerson?.relationship_label ?? null,
        placeName: leadConn?.place?.name ?? null,
        dateText: formatArchiveDate(leadPhoto.taken_on, leadPhoto.taken_precision),
        story: leadReflection?.body ?? leadPhoto.caption ?? null,
      }
    : null;

  // Curate a small, calm selection instead of overwhelming Home with every record.
  const excerptPhotos = graph.photos.filter((p) => p.id !== leadPhoto?.id).slice(0, 3);
  const featuredPeople = graph.people
    .filter((p) => p.display_name !== ownerName)
    .slice(0, 4);

  const previewPhotoByPerson = new Map<string, { photoId: string; title: string; width: number | null; height: number | null }>();
  for (const pp of graph.photoPeople) {
    if (previewPhotoByPerson.has(pp.person_id)) continue;
    const ph = graph.photos.find((item) => item.id === pp.photo_id);
    if (ph) {
      previewPhotoByPerson.set(pp.person_id, {
        photoId: ph.id,
        title: ph.title ?? 'Photograph',
        width: ph.width,
        height: ph.height,
      });
    }
  }

  const timelineExcerpt = getTimelineEntries(graph, { kind: 'event' }).slice(0, 3);
  const pendingReflections = graph.reflections.filter((r) => r.status === 'pending').length;
  const homePromptDismissed = await isPromptDismissed(ctx, 'home:remember_today');

  return (
    <>
      <HomeIntro ownerName={ownerName} spotlight={introSpotlight} />

      <section className="editorial-hero" aria-labelledby="home-heading">
        <div className="editorial-hero-copy">
          <p className="annotation">Study table / {ownerName}</p>
          <h1 id="home-heading">Welcome, {firstName}.</h1>
          <p className="lead">
            Take your time here. Familiar faces, meaningful places, photographs, and personal stories belong together across one quiet archive.
          </p>

          <div className="form-actions">
            <Link href="/speak" className="btn btn-primary">
              Speak or write a memory
            </Link>
            <Link href="/today" className="btn">
              Remember today
            </Link>
            <Link href="/stories" className="btn">
              Open stories album
            </Link>
            <ReplayIntroButton />
          </div>

          {pendingReflections > 0 && (
            <p className="pending-pill-note">
              <StatusTag status="pending" />{' '}
              <span>
                {pendingReflections}{' '}
                {pendingReflections === 1 ? 'personal note is' : 'personal notes are'} waiting for your caregiver to review.
              </span>
              {ctx.role === 'caregiver' && (
                <>
                  {' '}
                  <Link href="/care/review" className="inline-action">
                    Review queue
                  </Link>
                </>
              )}
            </p>
          )}
        </div>

        {leadPhoto && leadConn && (
          <article className="hero-plate-card" aria-labelledby="spotlight-heading">
            <Link href={`/photographs/${leadPhoto.id}`} className="plate-link">
              <PhotoImage
                photoId={leadPhoto.id}
                alt={leadPhoto.title ?? 'Featured photograph'}
                width={leadPhoto.width}
                height={leadPhoto.height}
                variant="full"
                className="hero-plate-img"
              />
            </Link>
            <div className="hero-plate-caption">
              <div className="plate-head">
                <span className="annotation">Featured photograph</span>
                <StatusTag status={leadPhoto.status} />
              </div>
              <h2 id="spotlight-heading">
                <Link href={`/photographs/${leadPhoto.id}`}>
                  {leadPhoto.title ?? 'Featured photograph'}
                </Link>
              </h2>
              <p className="secondary">
                {formatArchiveDate(leadPhoto.taken_on, leadPhoto.taken_precision)}
                {leadConn.place ? ` / ${leadConn.place.name}` : ''}
              </p>
              {leadReflection && (
                <blockquote className="editorial-pullquote">
                  <p>{leadReflection.body}</p>
                </blockquote>
              )}
              <div className="hero-plate-links">
                {leadConn.taggedPeople.map(({ person }) => (
                  <Link key={person.id} href={`/people/${person.id}`} className="inline-action">
                    {person.display_name}
                  </Link>
                ))}
                {leadConn.place && (
                  <Link href={`/places/${leadConn.place.id}`} className="inline-action">
                    Visit {leadConn.place.name}
                  </Link>
                )}
              </div>
            </div>
          </article>
        )}
      </section>

      {!homePromptDismissed && (
        <GentlePrompt
          promptKey="home:remember_today"
          message="Would you like to save a small note or photograph from today, or leave it for another time?"
          actionHref="/today"
          actionLabel="Remember today"
        />
      )}

      <section aria-labelledby="home-people-heading" className="archive-section">
        <hr className="rule" />
        <div className="section-heading-row">
          <div>
            <p className="annotation">Companions &amp; family</p>
            <h2 id="home-people-heading">People close to you</h2>
          </div>
          <Link href="/people" className="btn">
            See all people
          </Link>
        </div>

        <ul className="portrait-strip">
          {featuredPeople.map((person) => {
            const linked = previewPhotoByPerson.get(person.id);
            return (
              <li key={person.id} className="portrait-folio">
                <Link href={`/people/${person.id}`} className="portrait-frame">
                  {linked ? (
                    <PhotoImage
                      photoId={linked.photoId}
                      alt={`${person.display_name} in ${linked.title}`}
                      width={linked.width}
                      height={linked.height}
                      variant="thumb"
                      className="portrait-img"
                    />
                  ) : (
                    <div className="portrait-monogram-box">
                      <Monogram name={person.display_name} large />
                    </div>
                  )}
                </Link>
                <div className="portrait-folio-meta">
                  <span className="annotation">
                    {person.relationship_label ?? 'Family archive'}
                  </span>
                  <h3>
                    <Link href={`/people/${person.id}`}>{person.display_name}</Link>
                  </h3>
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      <section aria-labelledby="home-photos-heading" className="archive-section">
        <hr className="rule" />
        <div className="section-heading-row">
          <div>
            <p className="annotation">Contact sheet</p>
            <h2 id="home-photos-heading">Photographs to revisit</h2>
          </div>
          <Link href="/photographs" className="btn">
            Open all photographs
          </Link>
        </div>

        <PhotoSheet photos={excerptPhotos} placesById={placesById} variant="compact" />
      </section>

      <section aria-labelledby="home-timeline-heading" className="archive-section">
        <hr className="rule" />
        <div className="section-heading-row">
          <div>
            <p className="annotation">Along the years</p>
            <h2 id="home-timeline-heading">Selected moments in time</h2>
          </div>
          <Link href="/timeline" className="btn">
            Open full timeline
          </Link>
        </div>

        <ol className="ledger-list">
          {timelineExcerpt.map((item) => (
            <li key={item.id} className="ledger-row">
              <div className="ledger-date annotation">
                {formatArchiveDate(item.date, item.precision)}
              </div>
              <div className="ledger-body">
                <div className="ledger-title-row">
                  <h3>
                    <Link href={`/events/${item.id}`}>{item.title}</Link>
                  </h3>
                  <StatusTag status={item.status} />
                </div>
                {item.summary && <p>{item.summary}</p>}
                {item.placeId && item.placeName && (
                  <p className="secondary">
                    Place: <Link href={`/places/${item.placeId}`}>{item.placeName}</Link>
                  </p>
                )}
              </div>
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}
