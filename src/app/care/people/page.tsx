import { requireCaregiver } from '@/lib/auth/context';
import { loadGraph } from '@/lib/archive/graph';
import { CarePeopleManager } from '@/components/CarePeopleManager';

export default async function CarePeoplePage() {
  await requireCaregiver();
  const loaded = await loadGraph();
  const people = loaded?.graph.people ?? [];
  const relations = loaded?.graph.personRelations ?? [];

  return (
    <>
      <header className="page-head">
        <p className="annotation">Caregiver studio / People</p>
        <h1>Manage people &amp; relationships</h1>
        <p className="lead secondary">
          Add, edit, or connect people in the archive. Relationship labels appear from the primary user&apos;s viewpoint.
        </p>
      </header>

      <CarePeopleManager people={people} relations={relations} />
    </>
  );
}
