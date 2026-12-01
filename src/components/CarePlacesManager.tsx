'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { deletePlace, savePlace } from '@/app/actions/care-records';
import { formatCoordinates } from '@/lib/archive/format';
import type { PlaceRow } from '@/lib/archive/connections';
import { StatusTag } from './StatusTag';

export function CarePlacesManager({ places }: { places: PlaceRow[] }) {
  const router = useRouter();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [aliases, setAliases] = useState('');
  const [description, setDescription] = useState('');
  const [lat, setLat] = useState('');
  const [lng, setLng] = useState('');
  const [matchRadiusM, setMatchRadiusM] = useState('300');
  const [status, setStatus] = useState<'verified' | 'uncertain' | 'imported'>('verified');
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  function loadIntoForm(pl: PlaceRow) {
    setEditingId(pl.id);
    setName(pl.name);
    setAliases(pl.aliases.join(', '));
    setDescription(pl.description ?? '');
    setLat(pl.lat !== null ? String(pl.lat) : '');
    setLng(pl.lng !== null ? String(pl.lng) : '');
    setMatchRadiusM(String(pl.match_radius_m));
    setStatus(pl.status === 'uncertain' || pl.status === 'imported' ? pl.status : 'verified');
    setFeedback(null);
  }

  function resetForm() {
    setEditingId(null);
    setName('');
    setAliases('');
    setDescription('');
    setLat('');
    setLng('');
    setMatchRadiusM('300');
    setStatus('verified');
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);
    const res = await savePlace({
      id: editingId ?? undefined,
      name,
      aliases,
      description,
      lat,
      lng,
      matchRadiusM: Number(matchRadiusM) || 300,
      status,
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
      <section className="care-panel" aria-labelledby="place-form-heading">
        <p className="annotation">{editingId ? 'Edit place' : 'New place'}</p>
        <h2 id="place-form-heading">{editingId ? 'Edit place record' : 'Add a place'}</h2>

        <form onSubmit={handleSave} className="care-form">
          <label htmlFor="pl-name">Place name</label>
          <input
            id="pl-name"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="For example: Rosemullion Cottage, Helford"
          />

          <label htmlFor="pl-aliases">Familiar names or aliases (comma-separated)</label>
          <input
            id="pl-aliases"
            value={aliases}
            onChange={(e) => setAliases(e.target.value)}
            placeholder="For example: the cottage, Helford"
          />

          <div className="care-form-row">
            <div>
              <label htmlFor="pl-lat">Latitude (optional)</label>
              <input
                id="pl-lat"
                value={lat}
                onChange={(e) => setLat(e.target.value)}
                placeholder="50.1045"
              />
            </div>
            <div>
              <label htmlFor="pl-lng">Longitude (optional)</label>
              <input
                id="pl-lng"
                value={lng}
                onChange={(e) => setLng(e.target.value)}
                placeholder="-5.1068"
              />
            </div>
          </div>

          <label htmlFor="pl-radius">GPS match radius in metres (20 to 50000)</label>
          <input
            id="pl-radius"
            type="number"
            min={20}
            max={50000}
            value={matchRadiusM}
            onChange={(e) => setMatchRadiusM(e.target.value)}
          />

          <label htmlFor="pl-status">Verification status</label>
          <select
            id="pl-status"
            value={status}
            onChange={(e) => setStatus(e.target.value as 'verified' | 'uncertain' | 'imported')}
          >
            <option value="verified">Verified</option>
            <option value="uncertain">Uncertain</option>
            <option value="imported">Imported</option>
          </select>

          <label htmlFor="pl-desc">Description</label>
          <textarea
            id="pl-desc"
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
              {editingId ? 'Save changes' : 'Add place'}
            </button>
            {editingId && (
              <button type="button" className="btn" onClick={resetForm}>
                Cancel edit
              </button>
            )}
          </div>
        </form>
      </section>

      <section aria-labelledby="places-table-heading">
        <p className="annotation">Existing places</p>
        <h2 id="places-table-heading">Places ({places.length})</h2>
        <ul className="reflection-list">
          {places.map((pl) => {
            const coords = formatCoordinates(pl.lat, pl.lng);
            return (
              <li key={pl.id} className="reflection-item">
                <div className="reflection-meta">
                  <StatusTag status={pl.status} />
                  {coords && <span className="annotation">{coords}</span>}
                </div>
                <h3>{pl.name}</h3>
                {pl.description && <p>{pl.description}</p>}
                <div className="form-actions">
                  <button type="button" className="btn" onClick={() => loadIntoForm(pl)}>
                    Edit
                  </button>
                  <button
                    type="button"
                    className="btn"
                    disabled={busy}
                    onClick={async () => {
                      setBusy(true);
                      const res = await deletePlace(pl.id);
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
