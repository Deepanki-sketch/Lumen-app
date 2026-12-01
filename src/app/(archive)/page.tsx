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

  // Choose a verified photograph with rich connections for the intro and spotlight.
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

  const excerptPhotos = graph.photos.slice(0, 3);
  const featuredPeople = graph.people.slice(0, 6);
  const timelineExcerpt = getTimelineEntries(graph, { kind: 'event' }).slice(0, 5);
  const pendingReflections = graph.reflections.filter((r) => r.status === 'pending').length;
  const homePromptDismissed = await isPromptDismissed(ctx, 'home:remember_today');

  return (
    <>
      <HomeIntro ownerName={ownerName} spotlight={introSpotlight} />

      <section className="home-masthead" aria-labelledby="home-heading">
        <div className="home-opening">
          <p className="annotation">Study table / {ownerName}</p>
          <h1 id="home-heading">Welcome, {firstName}.</h1>
          <p className="lead">
            Everything in this archive connects together: familiar people, places you know well, life milestones, and photographs with their stories.
          </p>
          <p className="secondary">
            Move at your own pace. Open any person, photograph, or place to see how moments link across {graph.archive.owner_name}&apos;s life.
          </p>

          <div className="form-actions">
            <Link href="/speak" className="btn btn-primary">
              Speak or write a memory
            </Link>
            <Link href="/today" className="btn">
              Remember today
            </Link>
            <Link href="/people" className="btn">
              Browse people
            </Link>
            <Link href="/photographs" className="btn">
              Browse photographs
            </Link>
            <ReplayIntroButton />
          </div>

          {!homePromptDismissed && (
            <GentlePrompt
              promptKey="home:remember_today"
              message="Would you like to save a small note or photograph from today, or leave it for another time?"
              actionHref="/today"
              actionLabel="Remember today"
            />
          )}

          <form method="get" action="/search" className="home-search" role="search" aria-label="Search archive">
            <label htmlFor="home-search-input">Search people, places, dates, or stories</label>
            <div className="search-row">
              <input
                id="home-search-input"
                name="q"
                type="search"
                placeholder="For example: Tom, the cottage, 1974..."
              />
              <button type="submit" className="btn">
                Search
              </button>
            </div>
          </form>
        </div>

        <aside className="home-index-box" aria-label="Archive summary">
          <p className="annotation">Archive contents</p>
          <dl className="home-counts">
            <div>
              <dt>People</dt>
              <dd>
                <Link href="/people">{graph.people.length} recorded</Link>
              </dd>
            </div>
            <div>
              <dt>Photographs</dt>
              <dd>
                <Link href="/photographs">{graph.photos.length} plates</Link>
              </dd>
            </div>
            <div>
              <dt>Places</dt>
              <dd>
                <Link href="/places">{graph.places.length} locations</Link>
              </dd>
            </div>
            <div>
              <dt>Life timeline</dt>
              <dd>
                <Link href="/timeline">{graph.events.length} events</Link>
              </dd>
            </div>
          </dl>

          <p className="secondary home-role-note">
            Signed in as: <strong>{ctx.role === 'caregiver' ? 'Caregiver' : 'Primary user'}</strong>
          </p>
        </aside>
      </section>

      {leadPhoto && leadConn && (
        <section aria-labelledby="spotlight-heading" className="archive-section">
          <hr className="rule" />
          <p className="annotation">Connected memory</p>
          <div className="home-spotlight">
            <Link href={`/photographs/${leadPhoto.id}`} className="plate-link">
              <PhotoImage
                photoId={leadPhoto.id}
                alt={leadPhoto.title ?? 'Featured photograph'}
                width={leadPhoto.width}
                height={leadPhoto.height}
                variant="full"
                className="plate-img"
              />
            </Link>

            <div className="home-spotlight-body">
              <div className="detail-title-bar">
                <h2 id="spotlight-heading">
                  <Link href={`/photographs/${leadPhoto.id}`}>
                    {leadPhoto.title ?? 'Featured photograph'}
                  </Link>
                </h2>
                <StatusTag status={leadPhoto.status} />
              </div>

              {leadPhoto.caption && <p>{leadPhoto.caption}</p>}

              <dl className="meta-list">
                <div>
                  <dt>When</dt>
                  <dd>{formatArchiveDate(leadPhoto.taken_on, leadPhoto.taken_precision)}</dd>
                </div>

                {leadConn.place && (
                  <div>
                    <dt>Where</dt>
                    <dd>
                      <Link href={`/places/${leadConn.place.id}`}>{leadConn.place.name}</Link>
                    </dd>
                  </div>
                )}

                {leadConn.event && (
                  <div>
                    <dt>Occasion</dt>
                    <dd>
                      <Link href={`/events/${leadConn.event.id}`}>{leadConn.event.title}</Link>
                    </dd>
                  </div>
                )}

                {leadConn.taggedPeople.length > 0 && (
                  <div>
                    <dt>Who appears here</dt>
                    <dd>
                      {leadConn.taggedPeople.map(({ person }, idx) => (
                        <span key={person.id}>
                          {idx > 0 ? ', ' : ''}
                          <Link href={`/people/${person.id}`}>{person.display_name}</Link>
                        </span>
                      ))}
                    </dd>
                  </div>
                )}
              </dl>

              {leadReflection && (
                <blockquote className="home-quote">
                  <p>{leadReflection.body}</p>
                </blockquote>
              )}

              <div className="form-actions">
                <Link href={`/photographs/${leadPhoto.id}`} className="btn">
                  Open this photograph
                </Link>
              </div>
            </div>
          </div>
        </section>
      )}

      <section aria-labelledby="home-photos-heading" className="archive-section">
        <hr className="rule" />
        <div className="section-heading-row">
          <div>
            <p className="annotation">Contact sheet</p>
            <h2 id="home-photos-heading">Photographs in your archive</h2>
          </div>
          <Link href="/photographs" className="btn">
            See all photographs
          </Link>
        </div>

        <PhotoSheet photos={excerptPhotos} placesById={placesById} variant="compact" />
      </section>

      <section className="archive-section home-split" aria-label="People and life milestones">
        <div>
          <hr className="rule" />
          <div className="section-heading-row">
            <div>
              <p className="annotation">Familiar people</p>
              <h2>People in your world</h2>
            </div>
            <Link href="/people" className="inline-action">
              All people
            </Link>
          </div>

          <ul className="home-people-list">
            {featuredPeople.map((person) => (
              <li key={person.id} className="home-person-item">
                <Monogram name={person.display_name} />
                <div>
                  <Link href={`/people/${person.id}`} className="home-person-name">
                    {person.display_name}
                  </Link>
                  {person.relationship_label && (
                    <span className="secondary home-person-rel">
                      {person.relationship_label}
                    </span>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <hr className="rule" />
          <div className="section-heading-row">
            <div>
              <p className="annotation">Milestones</p>
              <h2>Along the timeline</h2>
            </div>
            <Link href="/timeline" className="inline-action">
              Open full timeline
            </Link>
          </div>

          <ol className="home-milestone-list">
            {timelineExcerpt.map((item) => (
              <li key={item.id} className="home-milestone-item">
                <span className="annotation">
                  {formatArchiveDate(item.date, item.precision)}
                </span>
                <Link href={`/events/${item.id}`} className="home-milestone-title">
                  {item.title}
                </Link>
                {item.placeName && (
                  <span className="secondary">{item.placeName}</span>
                )}
              </li>
            ))}
          </ol>
        </div>
      </section>

      {pendingReflections > 0 && (
        <section className="archive-section" aria-labelledby="review-notice-heading">
          <hr className="rule" />
          <div className="home-review-notice">
            <div>
              <p className="annotation">Personal recollections</p>
              <h2 id="review-notice-heading">Notes waiting for caregiver review</h2>
              <p>
                {pendingReflections}{' '}
                {pendingReflections === 1 ? 'personal recollection is' : 'personal recollections are'}{' '}
                labelled separately and waiting for a caregiver to look over. Verified archive records remain unchanged until reviewed.
              </p>
            </div>
            {ctx.role === 'caregiver' && (
              <Link href="/care" className="btn">
                Open caregiver area
              </Link>
            )}
          </div>
        </section>
      )}
    </>
  );
}
