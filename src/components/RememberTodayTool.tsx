'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import {
  appendTranscript,
  describeSpeechError,
  getSpeechConstructor,
  SPEECH_PRIVACY_NOTE,
  type SpeechRecognitionLike,
} from '@/lib/memory/speech';

function subscribeNoop() {
  return () => {};
}

function getSpeechAvailable(): boolean {
  return getSpeechConstructor(window) !== null;
}

function getSpeechServerSnapshot(): boolean {
  return false;
}

export function RememberTodayTool({
  people,
  places,
}: {
  people: Array<{ id: string; display_name: string }>;
  places: Array<{ id: string; name: string }>;
}) {
  const router = useRouter();
  const speechAvailable = useSyncExternalStore(
    subscribeNoop,
    getSpeechAvailable,
    getSpeechServerSnapshot,
  );

  const [note, setNote] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [personIds, setPersonIds] = useState<string[]>([]);
  const [placeId, setPlaceId] = useState('');
  const [listening, setListening] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const recRef = useRef<SpeechRecognitionLike | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    return () => {
      recRef.current?.stop();
    };
  }, []);

  function toggleVoice() {
    if (listening) {
      recRef.current?.stop();
      setListening(false);
      return;
    }

    const Ctor = getSpeechConstructor(window);
    if (!Ctor) return;

    const rec = new Ctor();
    rec.continuous = false;
    rec.interimResults = false;
    rec.lang = 'en-GB';
    rec.onresult = (event) => {
      const chunks: string[] = [];
      for (let i = 0; i < event.results.length; i++) {
        const chunk = event.results[i]?.[0]?.transcript;
        if (chunk) chunks.push(chunk);
      }
      setNote((prev) => appendTranscript(prev, chunks));
    };
    rec.onerror = (ev) => {
      setListening(false);
      setFeedback({ ok: false, text: describeSpeechError(ev?.error) });
    };
    rec.onend = () => {
      setListening(false);
    };

    recRef.current = rec;
    setListening(true);
    setFeedback(null);
    rec.start();
  }

  function togglePerson(id: string) {
    setPersonIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = note.trim();
    if (!trimmed && !file) {
      setFeedback({
        ok: false,
        text: 'Add a photograph, a short note, or both before saving.',
      });
      return;
    }

    if (file) {
      const lower = file.name.toLowerCase();
      if (
        file.type === 'image/heic' ||
        file.type === 'image/heif' ||
        lower.endsWith('.heic') ||
        lower.endsWith('.heif')
      ) {
        setFeedback({
          ok: false,
          text: 'HEIC photographs are not supported. Please choose a JPEG, PNG, or WebP file.',
        });
        return;
      }
      if (file.size > 15 * 1024 * 1024) {
        setFeedback({
          ok: false,
          text: 'Photographs must be 15 MB or smaller.',
        });
        return;
      }
    }

    const body = new FormData();
    body.append('note', trimmed);
    if (file) body.append('file', file);
    if (placeId) body.append('placeId', placeId);
    for (const pid of personIds) {
      body.append('personIds', pid);
    }

    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/moments', {
        method: 'POST',
        body,
      });
      const json = (await res.json()) as { ok: boolean; message: string };
      setSubmitting(false);
      setFeedback({ ok: json.ok, text: json.message });
      if (json.ok) {
        setNote('');
        setFile(null);
        setPersonIds([]);
        setPlaceId('');
        if (fileInputRef.current) fileInputRef.current.value = '';
        router.refresh();
      }
    } catch {
      setSubmitting(false);
      setFeedback({
        ok: false,
        text: 'Could not reach the server just now. What you entered is still kept here.',
      });
    }
  }

  return (
    <form onSubmit={handleSubmit} className="speak-form">
      <div className="speak-box">
        <label htmlFor="today-photo">Photograph from today (optional; you can also save a photo alone)</label>
        <input
          ref={fileInputRef}
          id="today-photo"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
        />
        <p className="secondary form-hint">
          Supports JPEG, PNG, and WebP up to 15 MB. Every entry is automatically stamped with today&apos;s date and time.
        </p>

        <label htmlFor="today-note">Short note or spoken memory (optional if uploading a photograph)</label>
        <textarea
          id="today-note"
          rows={4}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="For example: Walked down to the garden bench with Clara before tea."
        />
        <p className="secondary form-hint">{SPEECH_PRIVACY_NOTE}</p>

        {speechAvailable && (
          <div className="form-actions">
            <button type="button" className="btn" onClick={toggleVoice}>
              {listening ? 'Stop voice note' : 'Speak short note'}
            </button>
          </div>
        )}
      </div>

      <fieldset className="mention-card">
        <legend>Optional suggestions (never assumed automatically)</legend>
        <p className="secondary">
          If you wish, suggest who was there or where this happened. A caregiver will review any links before they become permanent.
        </p>

        <div className="care-form-row">
          <div>
            <label htmlFor="today-place">Place (optional)</label>
            <select
              id="today-place"
              value={placeId}
              onChange={(e) => setPlaceId(e.target.value)}
            >
              <option value="">Leave unlinked</option>
              {places.map((pl) => (
                <option key={pl.id} value={pl.id}>
                  {pl.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <fieldset className="care-checkbox-group">
          <legend>People with you (optional)</legend>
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
      </fieldset>

      {feedback && (
        <p role={feedback.ok ? 'status' : 'alert'} className={feedback.ok ? 'form-success' : 'form-error'}>
          {feedback.text}
        </p>
      )}

      <div className="form-actions">
        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting ? 'Saving moment...' : 'Save today\'s moment'}
        </button>
      </div>
    </form>
  );
}
