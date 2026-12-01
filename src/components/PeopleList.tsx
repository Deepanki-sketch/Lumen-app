import Link from 'next/link';
import { formatArchiveDate } from '@/lib/archive/format';
import type { PersonRow } from '@/lib/archive/connections';
import { Monogram } from './Monogram';
import { StatusTag } from './StatusTag';

export function PeopleList({
  people,
  countsByPerson,
}: {
  people: PersonRow[];
  countsByPerson?: Map<string, { photos: number; events: number }>;
}) {
  if (people.length === 0) {
    return <p className="secondary">No people are recorded here yet.</p>;
  }

  return (
    <ul className="people-ledger">
      {people.map((person, index) => {
        const counts = countsByPerson?.get(person.id);
        return (
          <li key={person.id} className="people-row">
            <div className="people-row-head">
              <Monogram name={person.display_name} />
              <div className="people-row-meta">
                <span className="annotation">
                  {String(index + 1).padStart(2, '0')}
                  {person.relationship_label ? ` / ${person.relationship_label}` : ''}
                </span>
                <h2>
                  <Link href={`/people/${person.id}`}>{person.display_name}</Link>
                </h2>
              </div>
              <StatusTag status={person.status} />
            </div>

            {person.notes && <p className="people-note">{person.notes}</p>}

            <div className="people-row-foot secondary">
              <span>Born: {formatArchiveDate(person.birth_date, person.birth_precision)}</span>
              {counts && (
                <span>
                  {counts.photos} {counts.photos === 1 ? 'photograph' : 'photographs'},{' '}
                  {counts.events} {counts.events === 1 ? 'event' : 'events'}
                </span>
              )}
              <Link href={`/people/${person.id}`} className="inline-action">
                Open record
              </Link>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
