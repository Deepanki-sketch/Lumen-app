'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { deleteEvent, saveEvent } from '@/app/actions/care-records';
import { formatArchiveDate, type DatePrecision } from '@/lib/archive/format';
import type { EventPersonRow, EventRow, PersonRow, PlaceRow } from '@/lib/archive/connections';
import { StatusTag } from './StatusTag';

export function CareEventsManager({
  events,
  places,
  people,
  eventPeople,
}: {
  events: EventRow[];
  places: PlaceRow[];
  people: PersonRow[];
  eventPeople: EventPersonRow[];
}) {
  const router = useRouter();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [startsOn, setStartsOn] = useState('');
  const [startsPrecision, setStartsPrecision] = useState<DatePrecision>('unknown');
  const [placeId, setPlaceId] = useState('');
  const [status, setStatus] = useState<'verified' | 'uncertain' | 'imported'>('verified');
  const [personIds, setPersonIds] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const placesById = new Map(places.map((p) => [p.id, p]));

  function loadIntoForm(ev: EventRow) {
    setEditingId(ev.id);
    setTitle(ev.title);
    setDescription(ev.description ?? '');
    setStartsOn(ev.starts_on ?? '');
    setStartsPrecision(ev.starts_precision);
    setPlaceId(ev.place_id ?? '');
    setStatus(ev.status === 'uncertain' || ev.status === 'imported' ? ev.status : 'verified');
    setPersonIds(
      eventPeople.filter((ep) => ep.event_id === ev.id).map((ep) => ep.person_id),
    );
    setFeedback(null);
  }

  function resetForm() {
    setEditingId(null);
    setTitle('');
    setDescription('');
    setStartsOn('');
    setStartsPrecision('unknown');
    setPlaceId('');
    setStatus('verified');
    setPersonIds([]);
  }

  function togglePerson(id: string) {
    setPersonIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);
    const res = await saveEvent({
      id: editingId ?? undefined,
      title,
      description,
      startsOn,
      startsPrecision,
      placeId,
      status,
      personIds,
    });
    setBusy(false);
    setFeedback({ ok: res.ok, text: res.message });
    if (res.ok) {
      resetForm();
      router.refresh();
    }
  }

  return (
    <div className="care-split-layout">
      <section className="care-panel" aria-labelledby="event-form-heading">
        <p className="annotation">{editingId ? 'Edit event' : 'New event'}</p>
        <h2 id="event-form-heading">{editingId ? 'Edit timeline event' : 'Add a life event'}</h2>

        <form onSubmit={handleSave} className="care-form">
          <label htmlFor="ev-title">Event title</label>
          <input
            id="ev-title"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="For example: Wedding at St Bartholomew"
          />

          <div className="care-form-row">
            <div>
              <label htmlFor="ev-date">Date (optional)</label>
              <input
                id="ev-date"
                type="date"
                value={startsOn}
                onChange={(e) => setStartsOn(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="ev-prec">Date precision</label>
              <select
                id="ev-prec"
                value={startsPrecision}
                onChange={(e) => setStartsPrecision(e.target.value as DatePrecision)}
              >
                <option value="unknown">Unknown</option>
                <option value="day">Exact day</option>
                <option value="month">Month and year</option>
                <option value="year">Year only</option>
                <option value="decade">Decade only</option>
              </select>
            </div>
          </div>

          <label htmlFor="ev-place">Place</label>
          <select id="ev-place" value={placeId} onChange={(e) => setPlaceId(e.target.value)}>
            <option value="">No place linked</option>
            {places.map((pl) => (
              <option key={pl.id} value={pl.id}>
                {pl.name}
              </option>
            ))}
          </select>

          <label htmlFor="ev-status">Verification status</label>
          <select
            id="ev-status"
            value={status}
            onChange={(e) => setStatus(e.target.value as 'verified' | 'uncertain' | 'imported')}
          >
            <option value="verified">Verified</option>
            <option value="uncertain">Uncertain</option>
            <option value="imported">Imported</option>
          </select>

          <fieldset className="care-checkbox-group">
            <legend>People involved</legend>
            {people.map((person) => (
              <label key={person.id} className="choice-option">
                <input
                  type="checkbox"
                  checked={personIds.includes(person.id)}
                  onChange={() => togglePerson(person.id)}
                />
                <span>{person.display_name}</span>
              </label>
            ))}
          </fieldset>

          <label htmlFor="ev-desc">Description</label>
          <textarea
            id="ev-desc"
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />

          {feedback && (
            <p role={feedback.ok ? 'status' : 'alert'} className={feedback.ok ? 'form-success' : 'form-error'}>
              {feedback.text}
            </p>
          )}

          <div className="form-actions">
            <button type="submit" className="btn btn-primary" disabled={busy}>
              {editingId ? 'Save event' : 'Add event'}
            </button>
            {editingId && (
              <button type="button" className="btn" onClick={resetForm}>
                Cancel edit
              </button>
            )}
          </div>
        </form>
      </section>

      <section aria-labelledby="events-table-heading">
        <p className="annotation">Timeline organisation</p>
        <h2 id="events-table-heading">Events ({events.length})</h2>
        <ul className="reflection-list">
          {events.map((ev) => {
            const place = ev.place_id ? placesById.get(ev.place_id) : undefined;
            return (
              <li key={ev.id} className="reflection-item">
                <div className="reflection-meta">
                  <StatusTag status={ev.status} />
                  <span className="annotation">
                    {formatArchiveDate(ev.starts_on, ev.starts_precision)}
                  </span>
                </div>
                <h3>{ev.title}</h3>
                {place && <p className="secondary">Place: {place.name}</p>}
                {ev.description && <p>{ev.description}</p>}
                <div className="form-actions">
                  <button type="button" className="btn" onClick={() => loadIntoForm(ev)}>
                    Edit
                  </button>
                  <button
                    type="button"
                    className="btn"
                    disabled={busy}
                    onClick={async () => {
                      setBusy(true);
                      const res = await deleteEvent(ev.id);
                      setBusy(false);
                      setFeedback({ ok: res.ok, text: res.message });
                      if (res.ok) router.refresh();
                    }}
                  >
                    Delete
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
