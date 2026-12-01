'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import {
  decideSuggestion,
  deleteMoment,
  deleteReflection,
  editMoment,
  editReflection,
  setMomentStatus,
  setReflectionStatus,
} from '@/app/actions/care-review';

export function ReflectionCareControls({
  id,
  initialBody,
  status,
}: {
  id: string;
  initialBody: string;
  status: string;
}) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [body, setBody] = useState(initialBody);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function run(fn: () => Promise<{ ok: boolean; message: string }>) {
    setBusy(true);
    setMessage(null);
    const res = await fn();
    setBusy(false);
    setMessage(res.message);
    if (res.ok) {
      setEditing(false);
      setConfirmDelete(false);
      router.refresh();
    }
  }

  return (
    <div className="care-controls">
      {editing ? (
        <div className="care-inline-edit">
          <label htmlFor={`edit-ref-${id}`}>Edit reflection wording</label>
          <textarea
            id={`edit-ref-${id}`}
            rows={3}
            value={body}
            onChange={(e) => setBody(e.target.value)}
          />
          <div className="form-actions">
            <button
              type="button"
              className="btn btn-primary"
              disabled={busy}
              onClick={() => run(() => editReflection({ id, body }))}
            >
              Save edit
            </button>
            <button
              type="button"
              className="btn"
              disabled={busy}
              onClick={() => {
                setBody(initialBody);
                setEditing(false);
              }}
            >
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <div className="form-actions">
          {status !== 'verified' && (
            <button
              type="button"
              className="btn btn-primary"
              disabled={busy}
              onClick={() => run(() => setReflectionStatus({ id, status: 'verified' }))}
            >
              Approve
            </button>
          )}
          {status !== 'uncertain' && (
            <button
              type="button"
              className="btn"
              disabled={busy}
              onClick={() => run(() => setReflectionStatus({ id, status: 'uncertain' }))}
            >
              Mark uncertain
            </button>
          )}
          {status !== 'rejected' && (
            <button
              type="button"
              className="btn"
              disabled={busy}
              onClick={() => run(() => setReflectionStatus({ id, status: 'rejected' }))}
            >
              Set aside
            </button>
          )}
          <button
            type="button"
            className="btn"
            disabled={busy}
            onClick={() => setEditing(true)}
          >
            Edit note
          </button>

          {!confirmDelete ? (
            <button
              type="button"
              className="btn"
              disabled={busy}
              onClick={() => setConfirmDelete(true)}
            >
              Delete
            </button>
          ) : (
            <>
              <button
                type="button"
                className="btn btn-primary"
                disabled={busy}
                onClick={() => run(() => deleteReflection({ id }))}
              >
                Confirm delete
              </button>
              <button
                type="button"
                className="btn"
                disabled={busy}
                onClick={() => setConfirmDelete(false)}
              >
                Keep note
              </button>
            </>
          )}
        </div>
      )}

      {message && (
        <p role="status" className="secondary care-feedback">
          {message}
        </p>
      )}
    </div>
  );
}

export function MomentCareControls({
  id,
  initialNote,
  status,
}: {
  id: string;
  initialNote: string;
  status: string;
}) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [note, setNote] = useState(initialNote);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function run(fn: () => Promise<{ ok: boolean; message: string }>) {
    setBusy(true);
    setMessage(null);
    const res = await fn();
    setBusy(false);
    setMessage(res.message);
    if (res.ok) {
      setEditing(false);
      setConfirmDelete(false);
      router.refresh();
    }
  }

  return (
    <div className="care-controls">
      {editing ? (
        <div className="care-inline-edit">
          <label htmlFor={`edit-mom-${id}`}>Edit moment wording</label>
          <textarea
            id={`edit-mom-${id}`}
            rows={3}
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
          <div className="form-actions">
            <button
              type="button"
              className="btn btn-primary"
              disabled={busy}
              onClick={() => run(() => editMoment({ id, body: note }))}
            >
              Save edit
            </button>
            <button
              type="button"
              className="btn"
              disabled={busy}
              onClick={() => {
                setNote(initialNote);
                setEditing(false);
              }}
            >
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <div className="form-actions">
          {status !== 'verified' && (
            <button
              type="button"
              className="btn btn-primary"
              disabled={busy}
              onClick={() => run(() => setMomentStatus({ id, status: 'verified' }))}
            >
              Approve
            </button>
          )}
          {status !== 'uncertain' && (
            <button
              type="button"
              className="btn"
              disabled={busy}
              onClick={() => run(() => setMomentStatus({ id, status: 'uncertain' }))}
            >
              Mark uncertain
            </button>
          )}
          {status !== 'rejected' && (
            <button
              type="button"
              className="btn"
              disabled={busy}
              onClick={() => run(() => setMomentStatus({ id, status: 'rejected' }))}
            >
              Set aside
            </button>
          )}
          <button
            type="button"
            className="btn"
            disabled={busy}
            onClick={() => setEditing(true)}
          >
            Edit note
          </button>
          {!confirmDelete ? (
            <button
              type="button"
              className="btn"
              disabled={busy}
              onClick={() => setConfirmDelete(true)}
            >
              Delete
            </button>
          ) : (
            <>
              <button
                type="button"
                className="btn btn-primary"
                disabled={busy}
                onClick={() => run(() => deleteMoment({ id }))}
              >
                Confirm delete
              </button>
              <button
                type="button"
                className="btn"
                disabled={busy}
                onClick={() => setConfirmDelete(false)}
              >
                Keep note
              </button>
            </>
          )}
        </div>
      )}

      {message && (
        <p role="status" className="secondary care-feedback">
          {message}
        </p>
      )}
    </div>
  );
}

export function SuggestionCareControls({ id }: { id: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function decide(decision: 'accepted' | 'rejected') {
    setBusy(true);
    setMessage(null);
    const res = await decideSuggestion({ id, decision });
    setBusy(false);
    setMessage(res.message);
    if (res.ok) router.refresh();
  }

  return (
    <div className="care-controls">
      <div className="form-actions">
        <button
          type="button"
          className="btn btn-primary"
          disabled={busy}
          onClick={() => decide('accepted')}
        >
          Accept suggestion
        </button>
        <button
          type="button"
          className="btn"
          disabled={busy}
          onClick={() => decide('rejected')}
        >
          Reject
        </button>
      </div>
      {message && (
        <p role="status" className="secondary care-feedback">
          {message}
        </p>
      )}
    </div>
  );
}
