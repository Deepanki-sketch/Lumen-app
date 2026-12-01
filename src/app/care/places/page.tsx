import { requireCaregiver } from '@/lib/auth/context';
import { loadGraph } from '@/lib/archive/graph';
import { CarePlacesManager } from '@/components/CarePlacesManager';

export default async function CarePlacesPage() {
  await requireCaregiver();
  const loaded = await loadGraph();
  const places = loaded?.graph.places ?? [];

  return (
    <>
      <header className="page-head">
        <p className="annotation">Caregiver studio / Places</p>
        <h1>Manage places</h1>
        <p className="lead secondary">
          Coordinates stored here are matched locally against photo EXIF GPS metadata without sending location data to external geocoding services.
        </p>
      </header>

      <CarePlacesManager places={places} />
    </>
  );
}
