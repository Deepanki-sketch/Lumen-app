import { requireGraph } from '@/lib/archive/graph';
import { PeopleList } from '@/components/PeopleList';

export default async function PeoplePage() {
  const { graph } = await requireGraph();

  const counts = new Map<string, { photos: number; events: number }>();
  for (const person of graph.people) {
    counts.set(person.id, { photos: 0, events: 0 });
  }
  for (const pp of graph.photoPeople) {
    const entry = counts.get(pp.person_id);
    if (entry) entry.photos += 1;
  }
  for (const ep of graph.eventPeople) {
    const entry = counts.get(ep.person_id);
    if (entry) entry.events += 1;
  }

  return (
    <>
      <header className="page-head">
        <p className="annotation">Directory / People</p>
        <h1>People</h1>
        <p className="lead secondary">
          Family, old friends, and familiar companions in {graph.archive.owner_name}&apos;s life.
          Open any record to see shared places, events, and photographs.
        </p>
      </header>

      <hr className="rule" />

      <PeopleList people={graph.people} countsByPerson={counts} />
    </>
  );
}
