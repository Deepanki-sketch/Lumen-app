import Link from 'next/link';
import { formatArchiveDate } from '@/lib/archive/format';
import type { EventRow, PlaceRow } from '@/lib/archive/connections';
import { StatusTag } from './StatusTag';

export function EventList({
  events,
  placesById,
}: {
  events: EventRow[];
  placesById?: Map<string, PlaceRow>;
}) {
  if (events.length === 0) {
    return <p className="secondary">No events are connected here yet.</p>;
  }

  return (
    <ol className="ledger-list">
      {events.map((ev) => {
        const place = ev.place_id ? placesById?.get(ev.place_id) : undefined;
        return (
          <li key={ev.id} className="ledger-row">
            <div className="ledger-date annotation">
              {formatArchiveDate(ev.starts_on, ev.starts_precision)}
            </div>
            <div className="ledger-body">
              <div className="ledger-title-row">
                <h3>
                  <Link href={`/events/${ev.id}`}>{ev.title}</Link>
                </h3>
                <StatusTag status={ev.status} />
              </div>
              {ev.description && <p>{ev.description}</p>}
              {place && (
                <p className="secondary">
                  Place: <Link href={`/places/${place.id}`}>{place.name}</Link>
                </p>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
