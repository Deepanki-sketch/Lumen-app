import { requireGraph } from '@/lib/archive/graph';
import { PhotoSheet } from '@/components/PhotoSheet';

export default async function PhotographsPage() {
  const { graph } = await requireGraph();
  const placesById = new Map(graph.places.map((p) => [p.id, p]));

  return (
    <>
      <header className="page-head">
        <p className="annotation">Contact sheet / Photographs</p>
        <h1>Photographs</h1>
        <p className="lead secondary">
          {graph.photos.length} {graph.photos.length === 1 ? 'photograph' : 'photographs'} in{' '}
          {graph.archive.owner_name}&apos;s archive. Select any plate to view who appears in it, where it was taken, and notes saved with it.
        </p>
      </header>

      <hr className="rule" />

      <PhotoSheet photos={graph.photos} placesById={placesById} variant="editorial" />
    </>
  );
}
