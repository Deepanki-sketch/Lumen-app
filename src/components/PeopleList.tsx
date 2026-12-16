import Link from 'next/link';
import { formatArchiveDate } from '@/lib/archive/format';
import type { PersonRow } from '@/lib/archive/connections';
import { Monogram } from './Monogram';
import { PhotoImage } from './PhotoImage';
import { StatusTag } from './StatusTag';

export type PersonPreviewPhoto = {
  photoId: string;
  title: string;
  width: number | null;
  height: number | null;
};

export function PeopleList({
  people,
  countsByPerson,
  previewPhotosByPerson,
}: {
  people: PersonRow[];
  countsByPerson?: Map<string, { photos: number; events: number }>;
  previewPhotosByPerson?: Map<string, PersonPreviewPhoto>;
}) {
  if (people.length === 0) {
    return <p className="secondary">No people are recorded here yet.</p>;
  }

  return (
    <ul className="people-editorial-list">
      {people.map((person, index) => {
        const counts = countsByPerson?.get(person.id);
        const preview = previewPhotosByPerson?.get(person.id);
        return (
          <li key={person.id} className="person-editorial-row">
            <Link href={`/people/${person.id}`} className="person-editorial-media">
              {preview ? (
                <PhotoImage
                  photoId={preview.photoId}
                  alt={`${person.display_name} in ${preview.title}`}
                  width={preview.width}
                  height={preview.height}
                  variant="thumb"
                  className="person-editorial-img"
                />
              ) : (
                <div className="person-editorial-monogram">
                  <Monogram name={person.display_name} large />
                </div>
              )}
            </Link>

            <div className="person-editorial-body">
              <div className="person-editorial-head">
                <span className="annotation">
                  {String(index + 1).padStart(2, '0')}
                  {person.relationship_label ? ` / ${person.relationship_label}` : ''}
                </span>
                <StatusTag status={person.status} />
              </div>

              <h2>
                <Link href={`/people/${person.id}`}>{person.display_name}</Link>
              </h2>

              {person.notes && <p className="person-editorial-note">{person.notes}</p>}

              {preview && (
                <p className="secondary person-plate-caption">
                  Connected plate: {preview.title}
                </p>
              )}

              <div className="person-editorial-foot secondary">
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
            </div>
          </li>
        );
      })}
    </ul>
  );
}
