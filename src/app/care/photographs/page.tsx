import { requireCaregiver } from '@/lib/auth/context';
import { loadGraph } from '@/lib/archive/graph';
import { CarePhotosManager } from '@/components/CarePhotosManager';

export default async function CarePhotographsPage() {
  await requireCaregiver();
  const loaded = await loadGraph();

  return (
    <>
      <header className="page-head">
        <p className="annotation">Caregiver studio / Photographs</p>
        <h1>Upload &amp; correct photographs</h1>
        <p className="lead secondary">
          Read EXIF capture details, generate resized thumbnails, and keep capture dates separate from upload and file modification timestamps.
        </p>
      </header>

      <CarePhotosManager
        photos={loaded?.graph.photos ?? []}
        metadataList={loaded?.graph.photoMetadata ?? []}
        places={loaded?.graph.places ?? []}
        events={loaded?.graph.events ?? []}
        people={loaded?.graph.people ?? []}
        photoPeople={loaded?.graph.photoPeople ?? []}
      />
    </>
  );
}
