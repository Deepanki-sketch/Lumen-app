import { formatTimestamp, type VerificationStatus } from '@/lib/archive/format';
import { requireGraph } from '@/lib/archive/graph';
import { createClient } from '@/lib/supabase/server';
import { MemoryAlbum, type AlbumStoryPage } from '@/components/MemoryAlbum';
import { TrailMark } from '@/components/TrailProvider';

type MomentEntry = {
  id: string;
  note: string | null;
  photo_path: string | null;
  captured_at: string;
  status: VerificationStatus;
};

export default async function StoriesPage() {
  const { ctx, graph } = await requireGraph();
  const supabase = await createClient();

  const { data: momentRows } = await supabase
    .from('moments')
    .select('id, note, photo_path, captured_at, status')
    .eq('archive_id', ctx.archiveId)
    .neq('status', 'rejected')
    .order('captured_at', { ascending: false })
    .limit(20);

  const photosById = new Map(graph.photos.map((ph) => [ph.id, ph]));
  const peopleById = new Map(graph.people.map((p) => [p.id, p]));
  const placesById = new Map(graph.places.map((pl) => [pl.id, pl]));
  const eventsById = new Map(graph.events.map((ev) => [ev.id, ev]));

  const reflectionPages: AlbumStoryPage[] = graph.reflections
    .filter((r) => r.status !== 'rejected')
    .map((r) => {
      if (r.photo_id && photosById.has(r.photo_id)) {
        const ph = photosById.get(r.photo_id)!;
        return {
          id: `ref-${r.id}`,
          kindLabel: 'Photograph story',
          body: r.body,
          status: r.status,
          dateText: formatTimestamp(r.created_at),
          contextTitle: ph.title ?? 'Photograph',
          contextHref: `/photographs/${ph.id}`,
          photoId: ph.id,
          photoTitle: ph.title,
          photoWidth: ph.width,
          photoHeight: ph.height,
        };
      }
      if (r.event_id && eventsById.has(r.event_id)) {
        const ev = eventsById.get(r.event_id)!;
        const linkedPhoto = graph.photos.find((ph) => ph.event_id === ev.id) ?? null;
        return {
          id: `ref-${r.id}`,
          kindLabel: 'Event story',
          body: r.body,
          status: r.status,
          dateText: formatTimestamp(r.created_at),
          contextTitle: ev.title,
          contextHref: `/events/${ev.id}`,
          photoId: linkedPhoto?.id ?? null,
          photoTitle: linkedPhoto?.title ?? null,
          photoWidth: linkedPhoto?.width ?? null,
          photoHeight: linkedPhoto?.height ?? null,
        };
      }
      if (r.person_id && peopleById.has(r.person_id)) {
        const person = peopleById.get(r.person_id)!;
        const pp = graph.photoPeople.find((item) => item.person_id === person.id);
        const linkedPhoto = pp ? photosById.get(pp.photo_id) ?? null : null;
        return {
          id: `ref-${r.id}`,
          kindLabel: 'Person memory',
          body: r.body,
          status: r.status,
          dateText: formatTimestamp(r.created_at),
          contextTitle: person.display_name,
          contextHref: `/people/${person.id}`,
          photoId: linkedPhoto?.id ?? null,
          photoTitle: linkedPhoto?.title ?? null,
          photoWidth: linkedPhoto?.width ?? null,
          photoHeight: linkedPhoto?.height ?? null,
        };
      }
      const pl = r.place_id ? placesById.get(r.place_id) : undefined;
      const linkedPhoto = pl ? graph.photos.find((ph) => ph.place_id === pl.id) ?? null : null;
      return {
        id: `ref-${r.id}`,
        kindLabel: 'Place memory',
        body: r.body,
        status: r.status,
        dateText: formatTimestamp(r.created_at),
        contextTitle: pl?.name ?? 'Place',
        contextHref: pl ? `/places/${pl.id}` : '/places',
        photoId: linkedPhoto?.id ?? null,
        photoTitle: linkedPhoto?.title ?? null,
        photoWidth: linkedPhoto?.width ?? null,
        photoHeight: linkedPhoto?.height ?? null,
      };
    });

  const momentPages: AlbumStoryPage[] = ((momentRows ?? []) as MomentEntry[])
    .filter((m) => Boolean(m.note))
    .map((m) => ({
      id: `mom-${m.id}`,
      kindLabel: 'Shared memory',
      body: m.note!,
      status: m.status,
      dateText: formatTimestamp(m.captured_at),
      contextTitle: 'Remember today',
      contextHref: '/today',
      photoId: m.photo_path ? m.id : null,
      photoTitle: m.photo_path ? 'Photograph from today' : null,
      photoWidth: null,
      photoHeight: null,
      isMomentPhoto: Boolean(m.photo_path),
    }));

  const pages = [...reflectionPages, ...momentPages];

  return (
    <>
      <TrailMark label="Stories album" />

      <header className="page-head">
        <p className="annotation">Memory album / Stories &amp; reflections</p>
        <h1>Stories &amp; reflections</h1>
        <p className="lead secondary">
          Verified family notes and personal recollections gathered side by side with their connected photographs.
        </p>
      </header>

      <MemoryAlbum pages={pages} />
    </>
  );
}
