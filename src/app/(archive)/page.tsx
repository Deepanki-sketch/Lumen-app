import {
  getPersonConnections,
  getPhotoConnections,
  getTimelineEntries,
} from '@/lib/archive/connections';
import { formatArchiveDate } from '@/lib/archive/format';
import { requireGraph } from '@/lib/archive/graph';
import { isPromptDismissed } from '@/lib/archive/prompts';
import { selectLeadPhoto } from '@/lib/archive/spotlight';
import { GentlePrompt } from '@/components/GentlePrompt';
import {
  HomeShowcaseClient,
  type HeroPlateData,
  type RevisitedStackItem,
} from '@/components/HomeShowcaseClient';
import type { ConstellationPerson } from '@/components/MemoryConstellation';
import type { StorySlide } from '@/components/MemoryDrawer';
import type { RibbonItem } from '@/components/TimelineRibbon';

export default async function HomePage() {
  const { ctx, graph } = await requireGraph();
  const ownerName = graph.archive.owner_name;
  const ownerFirstName = ownerName.trim().split(/\s+/)[0] || ownerName;

  const todayLabel = new Intl.DateTimeFormat('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(new Date());

  const leadPhoto = selectLeadPhoto(graph);
  const otherPhotos = graph.photos.filter((p) => p.id !== leadPhoto?.id);
  const secondaryPhoto = otherPhotos[0] ?? null;
  const revisitedLeadPhoto = otherPhotos[1] ?? leadPhoto;

  // Build StoryDrawer slides across archive photographs so connected-memory navigation works cleanly.
  const orderedPhotos = leadPhoto
    ? [leadPhoto, ...otherPhotos.slice(0, 8)]
    : graph.photos.slice(0, 9);

  const slides: StorySlide[] = orderedPhotos.map((ph, idx) => {
    const conn = getPhotoConnections(graph, ph.id);
    const reflection =
      conn?.reflections.find((r) => r.status === 'verified') ??
      conn?.reflections[0] ??
      null;
    const dateText = formatArchiveDate(ph.taken_on, ph.taken_precision);
    const placeName = conn?.place?.name ?? null;
    const nextPhoto = orderedPhotos.length > 1
      ? orderedPhotos[(idx + 1) % orderedPhotos.length]
      : null;

    return {
      id: ph.id,
      photoId: ph.id,
      photoWidth: ph.width,
      photoHeight: ph.height,
      title: ph.title ?? 'Archive photograph',
      meta: [dateText, placeName].filter(Boolean).join(' · '),
      body:
        reflection?.body ??
        ph.caption ??
        conn?.event?.description ??
        'A preserved photograph from this archive.',
      peopleLinks: (conn?.taggedPeople ?? []).map(({ person }) => ({
        id: person.id,
        name: person.display_name,
      })),
      placeLink: conn?.place
        ? { id: conn.place.id, name: conn.place.name }
        : null,
      status: ph.status,
      nextId: nextPhoto ? nextPhoto.id : null,
      href: `/photographs/${ph.id}`,
    };
  });

  const slidesSet = new Set(slides.map((s) => s.id));

  function buildHeroPlate(ph: typeof leadPhoto): HeroPlateData | null {
    if (!ph) return null;
    const conn = getPhotoConnections(graph, ph.id);
    const peopleNames = (conn?.taggedPeople ?? [])
      .map(({ person }) => person.display_name)
      .slice(0, 2);
    const placeText = conn?.place?.name ?? null;
    return {
      id: ph.id,
      title: ph.title ?? 'Photograph',
      meta: formatArchiveDate(ph.taken_on, ph.taken_precision),
      subtitle:
        peopleNames.length > 0
          ? `With ${peopleNames.join(' & ')}`
          : placeText ?? 'Archive plate',
      width: ph.width,
      height: ph.height,
      href: `/photographs/${ph.id}`,
      slideId: slidesSet.has(ph.id) ? ph.id : (slides[0]?.id ?? ph.id),
    };
  }

  const leadPlate = buildHeroPlate(leadPhoto);
  const secondaryPlate = buildHeroPlate(secondaryPhoto);

  const revisitedConn = revisitedLeadPhoto
    ? getPhotoConnections(graph, revisitedLeadPhoto.id)
    : null;
  const revisitedLead = revisitedLeadPhoto
    ? {
        photoId: revisitedLeadPhoto.id,
        width: revisitedLeadPhoto.width,
        height: revisitedLeadPhoto.height,
        kicker: [
          revisitedConn?.place?.name ?? null,
          formatArchiveDate(revisitedLeadPhoto.taken_on, revisitedLeadPhoto.taken_precision),
        ]
          .filter(Boolean)
          .join(' · '),
        title: revisitedLeadPhoto.title ?? 'Saved photograph',
        status: revisitedLeadPhoto.status,
        href: `/photographs/${revisitedLeadPhoto.id}`,
        slideId: slidesSet.has(revisitedLeadPhoto.id)
          ? revisitedLeadPhoto.id
          : (slides[0]?.id ?? revisitedLeadPhoto.id),
      }
    : null;

  const firstReflection =
    revisitedConn?.reflections[0]?.body ??
    graph.reflections.find((r) => r.status === 'verified')?.body ??
    graph.reflections[0]?.body ??
    null;

  const revisitedStack: RevisitedStackItem[] = orderedPhotos
    .filter((p) => p.id !== revisitedLeadPhoto?.id)
    .slice(0, 2)
    .map((ph) => {
      const conn = getPhotoConnections(graph, ph.id);
      return {
        id: ph.id,
        photoId: ph.id,
        photoWidth: ph.width,
        photoHeight: ph.height,
        title: ph.title ?? 'Photograph',
        kicker: [
          formatArchiveDate(ph.taken_on, ph.taken_precision),
          conn?.place?.name ?? null,
        ]
          .filter(Boolean)
          .join(' · '),
        href: `/photographs/${ph.id}`,
        slideId: slidesSet.has(ph.id) ? ph.id : (slides[0]?.id ?? ph.id),
      };
    });

  // Build People Constellation from real graph.people (excluding owner, fallback to all if needed).
  const featuredPeopleRaw = graph.people
    .filter((p) => p.display_name !== ownerName)
    .slice(0, 4);
  const peopleSource =
    featuredPeopleRaw.length > 0 ? featuredPeopleRaw : graph.people.slice(0, 4);

  const constellationPeople: ConstellationPerson[] = peopleSource.map((person) => {
    const pConn = getPersonConnections(graph, person.id);
    const firstPhoto = pConn?.photos[0] ?? null;

    const placeThreads = (pConn?.places ?? []).map((pl) => pl.name);
    const eventThreads = (pConn?.events ?? []).map((ev) => {
      const year = ev.starts_on ? ev.starts_on.slice(0, 4) : '';
      return year ? `${ev.title} (${year})` : ev.title;
    });
    const threads = [...placeThreads, ...eventThreads].slice(0, 3);

    const birthYear = person.birth_date ? `Born ${person.birth_date.slice(0, 4)}` : '';
    const subtitle = [person.relationship_label, birthYear].filter(Boolean).join(' · ') || 'Family archive';

    return {
      id: person.id,
      name: person.display_name,
      firstName: person.display_name.trim().split(/\s+/)[0] || person.display_name,
      subtitle,
      yearsLabel: person.relationship_label ?? 'Archive connection',
      note:
        person.notes ??
        pConn?.reflections[0]?.body ??
        `Connected across ${pConn?.photos.length ?? 0} photographs and ${pConn?.events.length ?? 0} shared moments.`,
      portraitPhotoId: firstPhoto?.id ?? null,
      portraitWidth: firstPhoto?.width ?? null,
      portraitHeight: firstPhoto?.height ?? null,
      threads,
      primarySlideId:
        firstPhoto && slidesSet.has(firstPhoto.id)
          ? firstPhoto.id
          : (slides[0]?.id ?? null),
    };
  });

  // Build the Home horizontal photo ribbon from chronological entries that have photographs.
  // (Text-only early milestones still remain visible on /timeline.)
  const photosById = new Map(graph.photos.map((ph) => [ph.id, ph]));
  const rawTimeline = getTimelineEntries(graph, { kind: 'all' });
  const seenRibbon = new Set<string>();
  const ribbonItems: RibbonItem[] = [];
  const hasAnyPhotos = graph.photos.length > 0;

  for (const entry of rawTimeline) {
    const linkedPhoto =
      entry.kind === 'photo'
        ? photosById.get(entry.id) ?? null
        : graph.photos.find((ph) => ph.event_id === entry.id) ?? null;

    if (hasAnyPhotos && !linkedPhoto) continue;

    const dedupKey = linkedPhoto ? `photo:${linkedPhoto.id}` : `event:${entry.id}`;
    if (seenRibbon.has(dedupKey)) continue;
    seenRibbon.add(dedupKey);

    const dateStr = formatArchiveDate(entry.date, entry.precision);
    ribbonItems.push({
      id: entry.id,
      decade: entry.decade ?? 'unknown',
      kicker: [dateStr, entry.placeName].filter(Boolean).join(' · '),
      title: entry.title,
      summary:
        entry.summary ??
        (entry.kind === 'photo'
          ? 'Preserved photograph in your personal collection.'
          : 'Preserved event on your timeline.'),
      photoId: linkedPhoto?.id ?? null,
      photoWidth: linkedPhoto?.width ?? null,
      photoHeight: linkedPhoto?.height ?? null,
      href: entry.kind === 'photo' ? `/photographs/${entry.id}` : `/events/${entry.id}`,
      slideId:
        linkedPhoto && slidesSet.has(linkedPhoto.id) ? linkedPhoto.id : null,
    });

    if (ribbonItems.length >= 12) break;
  }

  const ribbonDecadeSet = new Set(
    ribbonItems.map((item) => item.decade).filter((d) => d && d !== 'unknown'),
  );
  const decades = [...ribbonDecadeSet].sort();
  if (ribbonItems.some((item) => item.decade === 'unknown')) {
    decades.push('unknown');
  }
  const pendingReflections = graph.reflections.filter((r) => r.status === 'pending').length;
  const homePromptDismissed = await isPromptDismissed(ctx, 'home:remember_today');

  const featuredPeopleNames = peopleSource
    .slice(0, 3)
    .map((p) => p.display_name.trim().split(/\s+/)[0])
    .filter(Boolean);

  const summaryText = leadPhoto
    ? `Begin with "${leadPhoto.title ?? 'today\'s plate'}"${
        featuredPeopleNames.length > 0
          ? `, alongside ${featuredPeopleNames.join(', ')}`
          : ''
      }. Take your time following the faces, places, and years gathered here.`
    : `Take your time exploring your archive of familiar people, places, photographs, and personal stories.`;

  return (
    <div className="home-fullbleed">
      <HomeShowcaseClient
        ownerFirstName={ownerFirstName}
        todayLabel={todayLabel}
        summaryText={summaryText}
        pendingReflections={pendingReflections}
        canReviewCaregiver={ctx.role === 'caregiver'}
        leadPlate={leadPlate}
        secondaryPlate={secondaryPlate}
        revisitedLead={revisitedLead}
        revisitedQuote={firstReflection}
        revisitedStack={revisitedStack}
        people={constellationPeople}
        ribbonItems={ribbonItems}
        decades={decades}
        slides={slides}
        promptSlot={
          !homePromptDismissed ? (
            <GentlePrompt
              promptKey="home:remember_today"
              message="Would you like to save a small note or photograph from today, or leave it for another time?"
              actionHref="/today"
              actionLabel="Remember today"
            />
          ) : null
        }
      />
    </div>
  );
}
