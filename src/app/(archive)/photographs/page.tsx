import { formatArchiveDate } from '@/lib/archive/format';
import { requireGraph } from '@/lib/archive/graph';
import { PhotoSheet } from '@/components/PhotoSheet';
import { PhotoTrailStage, type TrailPhotoItem } from '@/components/PhotoTrailStage';

export default async function PhotographsPage() {
  const { graph } = await requireGraph();
  const placesById = new Map(graph.places.map((p) => [p.id, p]));

  const trailItems: TrailPhotoItem[] = graph.photos.map((ph) => ({
    id: ph.id,
    title: ph.title ?? 'Untitled photograph',
    dateText: formatArchiveDate(ph.taken_on, ph.taken_precision),
    width: ph.width,
    height: ph.height,
  }));

  return (
    <>
      <header className="page-head">
        <p className="annotation">Contact sheet / Photographs</p>
        <h1>Photographs</h1>
        <p className="lead secondary">
          {graph.photos.length} {graph.photos.length === 1 ? 'photograph' : 'photographs'} in{' '}
          {graph.archive.owner_name}&apos;s collection. Open any plate below to explore who appears in it, where it was taken, and its saved stories.
        </p>
      </header>

      <PhotoTrailStage photos={trailItems} />

      <hr className="rule" />

      <PhotoSheet photos={graph.photos} placesById={placesById} variant="editorial" />
    </>
  );
}
