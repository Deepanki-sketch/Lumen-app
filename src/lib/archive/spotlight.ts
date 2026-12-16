import { getPhotoConnections, type ArchiveGraph } from './connections';
import { formatArchiveDate } from './format';

export type IntroSpotlight = {
  photoId: string;
  photoTitle: string;
  photoWidth: number | null;
  photoHeight: number | null;
  personName: string | null;
  personRelationship: string | null;
  placeName: string | null;
  dateText: string;
  story: string | null;
} | null;

export function selectLeadPhoto(graph: ArchiveGraph) {
  return (
    graph.photos.find((ph) => {
      if (ph.status !== 'verified') return false;
      const conn = getPhotoConnections(graph, ph.id);
      return Boolean(conn && conn.taggedPeople.length > 0 && conn.reflections.length > 0);
    }) ??
    graph.photos[0] ??
    null
  );
}

export function buildIntroSpotlight(graph: ArchiveGraph): IntroSpotlight {
  const leadPhoto = selectLeadPhoto(graph);
  if (!leadPhoto) return null;

  const conn = getPhotoConnections(graph, leadPhoto.id);
  const leadReflection =
    conn?.reflections.find((r) => r.status === 'verified') ??
    conn?.reflections[0] ??
    null;

  const ownerName = graph.archive.owner_name;
  const leadPerson =
    conn?.taggedPeople.find((tp) => tp.person.display_name !== ownerName)?.person ??
    conn?.taggedPeople[0]?.person ??
    null;

  return {
    photoId: leadPhoto.id,
    photoTitle: leadPhoto.title ?? 'Photograph',
    photoWidth: leadPhoto.width,
    photoHeight: leadPhoto.height,
    personName: leadPerson?.display_name ?? null,
    personRelationship: leadPerson?.relationship_label ?? null,
    placeName: conn?.place?.name ?? null,
    dateText: formatArchiveDate(leadPhoto.taken_on, leadPhoto.taken_precision),
    story: leadReflection?.body ?? leadPhoto.caption ?? null,
  };
}
