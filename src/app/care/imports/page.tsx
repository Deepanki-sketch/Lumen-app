import { requireCaregiver } from '@/lib/auth/context';
import { loadGraph } from '@/lib/archive/graph';
import { CareImportsManager } from '@/components/CareImportsManager';

export default async function CareImportsPage() {
  await requireCaregiver();
  const loaded = await loadGraph();

  return (
    <>
      <header className="page-head">
        <p className="annotation">Caregiver studio / Imports</p>
        <h1>Import calendars, contacts &amp; shared photographs</h1>
        <p className="lead secondary">
          All imports require explicit caregiver file selection, previewing, deduplication, and consent confirmation. External messaging apps are never monitored silently.
        </p>
      </header>

      <CareImportsManager
        existingEvents={
          loaded?.graph.events.map((e) => ({
            title: e.title,
            starts_on: e.starts_on,
          })) ?? []
        }
        existingPeople={
          loaded?.graph.people.map((p) => ({
            display_name: p.display_name,
          })) ?? []
        }
      />
    </>
  );
}
