'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import {
  addPersonRelation,
  deletePerson,
  deletePersonRelation,
  savePerson,
} from '@/app/actions/care-records';
import { formatArchiveDate, type DatePrecision } from '@/lib/archive/format';
import type { PersonRelationRow, PersonRow } from '@/lib/archive/connections';
import { StatusTag } from './StatusTag';

export function CarePeopleManager({
  people,
  relations,
}: {
  people: PersonRow[];
  relations: PersonRelationRow[];
}) {
  const router = useRouter();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [displayName, setDisplayName] = useState('');
  const [aliases, setAliases] = useState('');
  const [relationshipLabel, setRelationshipLabel] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [birthPrecision, setBirthPrecision] = useState<DatePrecision>('unknown');
  const [notes, setNotes] = useState('');
  const [status, setStatus] = useState<'verified' | 'uncertain' | 'imported'>('verified');

  const [fromPerson, setFromPerson] = useState(people[0]?.id ?? '');
  const [toPerson, setToPerson] = useState(people[1]?.id ?? '');
  const [relLabel, setRelLabel] = useState('');
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const peopleById = new Map(people.map((p) => [p.id, p]));

  function loadIntoForm(p: PersonRow) {
    setEditingId(p.id);
    setDisplayName(p.display_name);
    setAliases(p.aliases.join(', '));
    setRelationshipLabel(p.relationship_label ?? '');
    setBirthDate(p.birth_date ?? '');
    setBirthPrecision(p.birth_precision);
    setNotes(p.notes ?? '');
    setStatus(p.status === 'uncertain' || p.status === 'imported' ? p.status : 'verified');
    setFeedback(null);
  }

  function resetForm() {
    setEditingId(null);
    setDisplayName('');
    setAliases('');
    setRelationshipLabel('');
    setBirthDate('');
    setBirthPrecision('unknown');
    setNotes('');
    setStatus('verified');
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);
    const res = await savePerson({
      id: editingId ?? undefined,
      displayName,
      aliases,
      relationshipLabel,
      birthDate,
      birthPrecision,
      notes,
      status,
    });
    setBusy(false);
    setFeedback({ ok: res.ok, text: res.message });
    if (res.ok) {
      resetForm();
      router.refresh();
    }
  }

  async function handleAddRelation(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);
    const res = await addPersonRelation({
      fromPerson,
      toPerson,
      label: relLabel,
    });
    setBusy(false);
    setFeedback({ ok: res.ok, text: res.message });
    if (res.ok) {
      setRelLabel('');
      router.refresh();
    }
  }

  return (
    <div className="care-split-layout">
      <section className="care-panel" aria-labelledby="person-form-heading">
        <p className="annotation">{editingId ? 'Edit person' : 'New person'}</p>
        <h2 id="person-form-heading">{editingId ? 'Edit person record' : 'Add a person'}</h2>

        <form onSubmit={handleSave} className="care-form">
          <label htmlFor="p-name">Full name</label>
          <input
            id="p-name"
            required
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder="For example: Eleanor Vance"
          />

          <label htmlFor="p-aliases">Also known as (comma-separated)</label>
          <input
            id="p-aliases"
            value={aliases}
            onChange={(e) => setAliases(e.target.value)}
            placeholder="For example: Ellie, Mum"
          />

          <label htmlFor="p-rel">Relationship to archive owner</label>
          <input
            id="p-rel"
            value={relationshipLabel}
            onChange={(e) => setRelationshipLabel(e.target.value)}
            placeholder="For example: Your younger brother"
          />

          <div className="care-form-row">
            <div>
              <label htmlFor="p-bdate">Birth date (optional)</label>
              <input
                id="p-bdate"
                type="date"
                value={birthDate}
                onChange={(e) => setBirthDate(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="p-bprec">Date precision</label>
              <select
                id="p-bprec"
                value={birthPrecision}
                onChange={(e) => setBirthPrecision(e.target.value as DatePrecision)}
              >
                <option value="unknown">Unknown</option>
                <option value="day">Exact day</option>
                <option value="month">Month and year</option>
                <option value="year">Year only</option>
                <option value="decade">Decade only</option>
              </select>
            </div>
          </div>

          <label htmlFor="p-status">Verification status</label>
          <select
            id="p-status"
            value={status}
            onChange={(e) => setStatus(e.target.value as 'verified' | 'uncertain' | 'imported')}
          >
            <option value="verified">Verified</option>
            <option value="uncertain">Uncertain</option>
            <option value="imported">Imported</option>
          </select>

          <label htmlFor="p-notes">Biographical note</label>
          <textarea
            id="p-notes"
            rows={4}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />

          {feedback && (
            <p role={feedback.ok ? 'status' : 'alert'} className={feedback.ok ? 'form-success' : 'form-error'}>
              {feedback.text}
            </p>
          )}

          <div className="form-actions">
            <button type="submit" className="btn btn-primary" disabled={busy}>
              {editingId ? 'Save changes' : 'Add person'}
            </button>
            {editingId && (
              <button type="button" className="btn" onClick={resetForm}>
                Cancel edit
              </button>
            )}
          </div>
        </form>

        <hr className="rule" />

        <h3>Connect two people</h3>
        <form onSubmit={handleAddRelation} className="care-form">
          <label htmlFor="rel-from">First person</label>
          <select id="rel-from" value={fromPerson} onChange={(e) => setFromPerson(e.target.value)}>
            {people.map((p) => (
              <option key={p.id} value={p.id}>
                {p.display_name}
              </option>
            ))}
          </select>

          <label htmlFor="rel-to">Second person</label>
          <select id="rel-to" value={toPerson} onChange={(e) => setToPerson(e.target.value)}>
            {people.map((p) => (
              <option key={p.id} value={p.id}>
                {p.display_name}
              </option>
            ))}
          </select>

          <label htmlFor="rel-label">Relationship label</label>
          <input
            id="rel-label"
            required
            value={relLabel}
            onChange={(e) => setRelLabel(e.target.value)}
            placeholder="For example: Husband and wife"
          />

          <button type="submit" className="btn" disabled={busy || people.length < 2}>
            Add connection
          </button>
        </form>
      </section>

      <section aria-labelledby="people-table-heading">
        <p className="annotation">Existing records</p>
        <h2 id="people-table-heading">People ({people.length})</h2>
        <ul className="reflection-list">
          {people.map((p) => (
            <li key={p.id} className="reflection-item">
              <div className="reflection-meta">
                <StatusTag status={p.status} />
                <span className="annotation">
                  Born: {formatArchiveDate(p.birth_date, p.birth_precision)}
                </span>
              </div>
              <h3>{p.display_name}</h3>
              {p.relationship_label && <p className="secondary">{p.relationship_label}</p>}
              {p.notes && <p>{p.notes}</p>}
              <div className="form-actions">
                <button type="button" className="btn" onClick={() => loadIntoForm(p)}>
                  Edit
                </button>
                <button
                  type="button"
                  className="btn"
                  disabled={busy}
                  onClick={async () => {
                    setBusy(true);
                    const res = await deletePerson(p.id);
                    setBusy(false);
                    setFeedback({ ok: res.ok, text: res.message });
                    if (res.ok) router.refresh();
                  }}
                >
                  Delete
                </button>
              </div>
            </li>
          ))}
        </ul>

        {relations.length > 0 && (
          <>
            <hr className="rule" />
            <h3>Recorded relationships ({relations.length})</h3>
            <ul className="link-ledger">
              {relations.map((r) => (
                <li key={r.id} className="relation-row">
                  <span>
                    {peopleById.get(r.from_person)?.display_name ?? 'Unknown'} &rarr;{' '}
                    {peopleById.get(r.to_person)?.display_name ?? 'Unknown'} ({r.label})
                  </span>
                  <button
                    type="button"
                    className="btn"
                    disabled={busy}
                    onClick={async () => {
                      setBusy(true);
                      await deletePersonRelation(r.id);
                      setBusy(false);
                      router.refresh();
                    }}
                  >
                    Remove
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>
    </div>
  );
}
