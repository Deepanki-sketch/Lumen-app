import { requireCaregiver } from '@/lib/auth/context';
import { loadGraph } from '@/lib/archive/graph';
import { CareEventsManager } from '@/components/CareEventsManager';

export default async function CareEventsPage() {
  await requireCaregiver();
  const loaded = await loadGraph();

  return (
    <>
      <header className="page-head">
        <p className="annotation">Caregiver studio / Events &amp; Timeline</p>
        <h1>Organise events &amp; timeline</h1>
        <p className="lead secondary">
          Create and refine milestones, link places and companions, and set date precision cleanly.
        </p>
      </header>

      <CareEventsManager
        events={loaded?.graph.events ?? []}
        places={loaded?.graph.places ?? []}
        people={loaded?.graph.people ?? []}
        eventPeople={loaded?.graph.eventPeople ?? []}
      />
    </>
  );
}
