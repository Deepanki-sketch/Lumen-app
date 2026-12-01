'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { deletePhoto, updatePhotoMetadata } from '@/app/actions/care-records';
import {
  formatArchiveDate,
  formatCameraSummary,
  formatCoordinates,
  formatTimestamp,
  type DatePrecision,
} from '@/lib/archive/format';
import type {
  EventRow,
  PersonRow,
  PhotoMetadataRow,
  PhotoPersonRow,
  PhotoRow,
  PlaceRow,
} from '@/lib/archive/connections';
import { PhotoImage } from './PhotoImage';
import { StatusTag } from './StatusTag';

export function CarePhotosManager({
  photos,
  metadataList,
  places,
  events,
  people,
  photoPeople,
}: {
  photos: PhotoRow[];
  metadataList: PhotoMetadataRow[];
  places: PlaceRow[];
  events: EventRow[];
  people: PersonRow[];
  photoPeople: PhotoPersonRow[];
}) {
  const router = useRouter();
  const metaByPhoto = new Map(metadataList.map((m) => [m.photo_id, m]));

  // Upload state
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState('');
  const [caption, setCaption] = useState('');
  const [takenOn, setTakenOn] = useState('');
  const [takenPrecision, setTakenPrecision] = useState<DatePrecision>('day');
  const [placeId, setPlaceId] = useState('');
  const [eventId, setEventId] = useState('');
  const [status, setStatus] = useState<'verified' | 'uncertain' | 'imported'>('verified');
  const [uploadPeople, setUploadPeople] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [uploadMsg, setUploadMsg] = useState<{ ok: boolean; text: string } | null>(null);

  // Edit state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [edTitle, setEdTitle] = useState('');
  const [edCaption, setEdCaption] = useState('');
  const [edTakenOn, setEdTakenOn] = useState('');
  const [edPrecision, setEdPrecision] = useState<DatePrecision>('unknown');
  const [edBasis, setEdBasis] = useState<'exif' | 'caregiver' | 'estimated' | 'unknown'>('caregiver');
  const [edPlaceId, setEdPlaceId] = useState('');
  const [edEventId, setEdEventId] = useState('');
  const [edStatus, setEdStatus] = useState<'verified' | 'uncertain' | 'imported'>('verified');
  const [edPeople, setEdPeople] = useState<string[]>([]);
  const [edCameraMake, setEdCameraMake] = useState('');
  const [edCameraModel, setEdCameraModel] = useState('');
  const [edLensModel, setEdLensModel] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [editMsg, setEditMsg] = useState<{ ok: boolean; text: string } | null>(null);

  function toggleId(list: string[], id: string, setter: (v: string[]) => void) {
    setter(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  }

  async function handleUpload(e: React.FormEvent) {
    e.preventDefault();
    if (!file) {
      setUploadMsg({ ok: false, text: 'Please select a JPEG, PNG, or WebP file first.' });
      return;
    }

    const lower = file.name.toLowerCase();
    if (file.type === 'image/heic' || file.type === 'image/heif' || lower.endsWith('.heic') || lower.endsWith('.heif')) {
      setUploadMsg({
        ok: false,
        text: 'HEIC files are not supported. Please convert to JPEG, PNG, or WebP first.',
      });
      return;
    }

    if (file.size > 15 * 1024 * 1024) {
      setUploadMsg({ ok: false, text: 'Photographs must be 15 MB or smaller.' });
      return;
    }

    const body = new FormData();
    body.append('file', file);
    body.append('title', title);
    body.append('caption', caption);
    body.append('takenOn', takenOn);
    body.append('takenPrecision', takenPrecision);
    body.append('placeId', placeId);
    body.append('eventId', eventId);
    body.append('status', status);
    body.append('fileModifiedAt', new Date(file.lastModified).toISOString());
    for (const pid of uploadPeople) {
      body.append('personIds', pid);
    }

    setUploading(true);
    setUploadMsg(null);
    try {
      const res = await fetch('/api/care/photos', {
        method: 'POST',
        body,
      });
      const json = (await res.json()) as { ok: boolean; message: string };
      setUploading(false);
      setUploadMsg({ ok: json.ok, text: json.message });
      if (json.ok) {
        setFile(null);
        setTitle('');
        setCaption('');
        setTakenOn('');
        setPlaceId('');
        setEventId('');
        setUploadPeople([]);
        router.refresh();
      }
    } catch {
      setUploading(false);
      setUploadMsg({ ok: false, text: 'Network error during upload. Your form values are kept.' });
    }
  }

  function startEdit(ph: PhotoRow) {
    const meta = metaByPhoto.get(ph.id);
    setEditingId(ph.id);
    setEdTitle(ph.title ?? '');
    setEdCaption(ph.caption ?? '');
    setEdTakenOn(ph.taken_on ?? '');
    setEdPrecision(ph.taken_precision);
    setEdBasis(ph.taken_basis);
    setEdPlaceId(ph.place_id ?? '');
    setEdEventId(ph.event_id ?? '');
    setEdStatus(ph.status === 'uncertain' || ph.status === 'imported' ? ph.status : 'verified');
    setEdPeople(photoPeople.filter((pp) => pp.photo_id === ph.id).map((pp) => pp.person_id));
    setEdCameraMake(meta?.camera_make ?? '');
    setEdCameraModel(meta?.camera_model ?? '');
    setEdLensModel(meta?.lens_model ?? '');
    setEditMsg(null);
  }

  async function saveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingId) return;
    setBusyId(editingId);
    const res = await updatePhotoMetadata({
      id: editingId,
      title: edTitle,
      caption: edCaption,
      takenOn: edTakenOn,
      takenPrecision: edPrecision,
      takenBasis: edBasis,
      placeId: edPlaceId,
      eventId: edEventId,
      status: edStatus,
      personIds: edPeople,
      cameraMake: edCameraMake,
      cameraModel: edCameraModel,
      lensModel: edLensModel,
    });
    setBusyId(null);
    setEditMsg({ ok: res.ok, text: res.message });
    if (res.ok) {
      setEditingId(null);
      router.refresh();
    }
  }

  return (
    <div className="care-split-layout">
      <section className="care-panel" aria-labelledby="upload-photo-heading">
        <p className="annotation">Upload &amp; EXIF extraction</p>
        <h2 id="upload-photo-heading">Add a photograph</h2>
        <p className="secondary">
          JPEG, PNG, or WebP up to 15 MB (HEIC is not allowed). EXIF capture dates, camera details, and GPS coordinates are read automatically without guessing missing fields.
        </p>

        <form onSubmit={handleUpload} className="care-form">
          <label htmlFor="up-file">Photograph file</label>
          <input
            id="up-file"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          />

          <label htmlFor="up-title">Title (optional)</label>
          <input
            id="up-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Uses file name if left blank"
          />

          <label htmlFor="up-caption">Caption or context</label>
          <textarea
            id="up-caption"
            rows={3}
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
          />

          <div className="care-form-row">
            <div>
              <label htmlFor="up-date">Date taken (overrides EXIF if entered)</label>
              <input
                id="up-date"
                type="date"
                value={takenOn}
                onChange={(e) => setTakenOn(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="up-prec">Date precision</label>
              <select
                id="up-prec"
                value={takenPrecision}
                onChange={(e) => setTakenPrecision(e.target.value as DatePrecision)}
              >
                <option value="day">Exact day</option>
                <option value="month">Month and year</option>
                <option value="year">Year only</option>
                <option value="decade">Decade only</option>
                <option value="unknown">Unknown</option>
              </select>
            </div>
          </div>

          <label htmlFor="up-place">Place (optional; GPS suggests nearby archive places)</label>
          <select id="up-place" value={placeId} onChange={(e) => setPlaceId(e.target.value)}>
            <option value="">Detect or leave unlinked</option>
            {places.map((pl) => (
              <option key={pl.id} value={pl.id}>
                {pl.name}
              </option>
            ))}
          </select>

          <label htmlFor="up-event">Event (optional)</label>
          <select id="up-event" value={eventId} onChange={(e) => setEventId(e.target.value)}>
            <option value="">No event linked</option>
            {events.map((ev) => (
              <option key={ev.id} value={ev.id}>
                {ev.title}
              </option>
            ))}
          </select>

          <label htmlFor="up-status">Verification status</label>
          <select
            id="up-status"
            value={status}
            onChange={(e) => setStatus(e.target.value as 'verified' | 'uncertain' | 'imported')}
          >
            <option value="verified">Verified</option>
            <option value="uncertain">Uncertain</option>
            <option value="imported">Imported</option>
          </select>

          <fieldset className="care-checkbox-group">
            <legend>Tag people appearing in photograph</legend>
            {people.map((person) => (
              <label key={person.id} className="choice-option">
                <input
                  type="checkbox"
                  checked={uploadPeople.includes(person.id)}
                  onChange={() => toggleId(uploadPeople, person.id, setUploadPeople)}
                />
                <span>{person.display_name}</span>
              </label>
            ))}
          </fieldset>

          {uploadMsg && (
            <p role={uploadMsg.ok ? 'status' : 'alert'} className={uploadMsg.ok ? 'form-success' : 'form-error'}>
              {uploadMsg.text}
            </p>
          )}

          <button type="submit" className="btn btn-primary" disabled={uploading}>
            {uploading ? 'Uploading and creating thumbnail...' : 'Upload photograph'}
          </button>
        </form>
      </section>

      <section aria-labelledby="photos-manage-heading">
        <p className="annotation">Metadata correction</p>
        <h2 id="photos-manage-heading">Archive photographs ({photos.length})</h2>

        {editMsg && (
          <p role={editMsg.ok ? 'status' : 'alert'} className={editMsg.ok ? 'form-success' : 'form-error'}>
            {editMsg.text}
          </p>
        )}

        <ul className="reflection-list">
          {photos.map((ph) => {
            const meta = metaByPhoto.get(ph.id);
            const camera = formatCameraSummary(meta);
            const coords = formatCoordinates(meta?.gps_lat, meta?.gps_lng);
            const isEditing = editingId === ph.id;

            return (
              <li key={ph.id} className="reflection-item">
                <div className="care-photo-row">
                  <div className="care-photo-thumb">
                    <PhotoImage
                      photoId={ph.id}
                      alt={ph.title ?? 'Photograph'}
                      width={ph.width}
                      height={ph.height}
                      variant="thumb"
                    />
                  </div>
                  <div>
                    <div className="reflection-meta">
                      <StatusTag status={ph.status} />
                      <span className="annotation">
                        {formatArchiveDate(ph.taken_on, ph.taken_precision)} ({ph.taken_basis})
                      </span>
                    </div>
                    <h3>{ph.title ?? 'Untitled photograph'}</h3>
                    {ph.caption && <p>{ph.caption}</p>}
                    <p className="secondary">
                      Capture: {meta?.capture_at ? formatTimestamp(meta.capture_at) : 'Unknown'} | Added:{' '}
                      {formatTimestamp(meta?.uploaded_at ?? ph.created_at)}
                    </p>
                    {camera && <p className="secondary">Camera: {camera}</p>}
                    {coords && <p className="secondary">GPS: {coords}</p>}

                    <div className="form-actions">
                      <button type="button" className="btn" onClick={() => startEdit(ph)}>
                        Correct metadata
                      </button>
                      <button
                        type="button"
                        className="btn"
                        disabled={busyId === ph.id}
                        onClick={async () => {
                          setBusyId(ph.id);
                          const res = await deletePhoto(ph.id);
                          setBusyId(null);
                          setEditMsg({ ok: res.ok, text: res.message });
                          if (res.ok) router.refresh();
                        }}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </div>

                {isEditing && (
                  <form onSubmit={saveEdit} className="care-form care-inline-edit" style={{ marginTop: '1rem' }}>
                    <label htmlFor={`ed-title-${ph.id}`}>Title</label>
                    <input
                      id={`ed-title-${ph.id}`}
                      value={edTitle}
                      onChange={(e) => setEdTitle(e.target.value)}
                    />

                    <label htmlFor={`ed-cap-${ph.id}`}>Caption</label>
                    <textarea
                      id={`ed-cap-${ph.id}`}
                      rows={2}
                      value={edCaption}
                      onChange={(e) => setEdCaption(e.target.value)}
                    />

                    <div className="care-form-row">
                      <div>
                        <label htmlFor={`ed-date-${ph.id}`}>Taken date</label>
                        <input
                          id={`ed-date-${ph.id}`}
                          type="date"
                          value={edTakenOn}
                          onChange={(e) => setEdTakenOn(e.target.value)}
                        />
                      </div>
                      <div>
                        <label htmlFor={`ed-prec-${ph.id}`}>Precision</label>
                        <select
                          id={`ed-prec-${ph.id}`}
                          value={edPrecision}
                          onChange={(e) => setEdPrecision(e.target.value as DatePrecision)}
                        >
                          <option value="day">Exact day</option>
                          <option value="month">Month and year</option>
                          <option value="year">Year only</option>
                          <option value="decade">Decade only</option>
                          <option value="unknown">Unknown</option>
                        </select>
                      </div>
                    </div>

                    <div className="care-form-row">
                      <div>
                        <label htmlFor={`ed-basis-${ph.id}`}>Date source</label>
                        <select
                          id={`ed-basis-${ph.id}`}
                          value={edBasis}
                          onChange={(e) => setEdBasis(e.target.value as 'exif' | 'caregiver' | 'estimated' | 'unknown')}
                        >
                          <option value="caregiver">Caregiver</option>
                          <option value="exif">EXIF</option>
                          <option value="estimated">Estimated</option>
                          <option value="unknown">Unknown</option>
                        </select>
                      </div>
                      <div>
                        <label htmlFor={`ed-status-${ph.id}`}>Status</label>
                        <select
                          id={`ed-status-${ph.id}`}
                          value={edStatus}
                          onChange={(e) => setEdStatus(e.target.value as 'verified' | 'uncertain' | 'imported')}
                        >
                          <option value="verified">Verified</option>
                          <option value="uncertain">Uncertain</option>
                          <option value="imported">Imported</option>
                        </select>
                      </div>
                    </div>

                    <div className="care-form-row">
                      <div>
                        <label htmlFor={`ed-place-${ph.id}`}>Place</label>
                        <select
                          id={`ed-place-${ph.id}`}
                          value={edPlaceId}
                          onChange={(e) => setEdPlaceId(e.target.value)}
                        >
                          <option value="">No place</option>
                          {places.map((pl) => (
                            <option key={pl.id} value={pl.id}>
                              {pl.name}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label htmlFor={`ed-event-${ph.id}`}>Event</label>
                        <select
                          id={`ed-event-${ph.id}`}
                          value={edEventId}
                          onChange={(e) => setEdEventId(e.target.value)}
                        >
                          <option value="">No event</option>
                          {events.map((ev) => (
                            <option key={ev.id} value={ev.id}>
                              {ev.title}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="care-form-row">
                      <div>
                        <label htmlFor={`ed-make-${ph.id}`}>Camera make</label>
                        <input
                          id={`ed-make-${ph.id}`}
                          value={edCameraMake}
                          onChange={(e) => setEdCameraMake(e.target.value)}
                        />
                      </div>
                      <div>
                        <label htmlFor={`ed-model-${ph.id}`}>Camera model</label>
                        <input
                          id={`ed-model-${ph.id}`}
                          value={edCameraModel}
                          onChange={(e) => setEdCameraModel(e.target.value)}
                        />
                      </div>
                    </div>

                    <label htmlFor={`ed-lens-${ph.id}`}>Lens model</label>
                    <input
                      id={`ed-lens-${ph.id}`}
                      value={edLensModel}
                      onChange={(e) => setEdLensModel(e.target.value)}
                    />

                    <fieldset className="care-checkbox-group">
                      <legend>People tagged</legend>
                      {people.map((person) => (
                        <label key={person.id} className="choice-option">
                          <input
                            type="checkbox"
                            checked={edPeople.includes(person.id)}
                            onChange={() => toggleId(edPeople, person.id, setEdPeople)}
                          />
                          <span>{person.display_name}</span>
                        </label>
                      ))}
                    </fieldset>

                    <div className="form-actions">
                      <button type="submit" className="btn btn-primary" disabled={busyId === ph.id}>
                        Save metadata
                      </button>
                      <button type="button" className="btn" onClick={() => setEditingId(null)}>
                        Cancel
                      </button>
                    </div>
                  </form>
                )}
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
