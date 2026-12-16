'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { saveSpokenMemory } from '@/app/actions/memories';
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

export function SpeakQuickModal({
  open,
  ownerFirstName,
  onClose,
}: {
  open: boolean;
  ownerFirstName: string;
  onClose: () => void;
}) {
  const router = useRouter();
  const speechAvailable = useSyncExternalStore(
    subscribeNoop,
    getSpeechAvailable,
    getSpeechServerSnapshot,
  );
  const [note, setNote] = useState('');
  const [listening, setListening] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [statusOk, setStatusOk] = useState<boolean>(true);
  const recRef = useRef<SpeechRecognitionLike | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    if (!open) return;
    textareaRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        recRef.current?.stop();
        setListening(false);
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      recRef.current?.stop();
    };
  }, [open, onClose]);

  if (!open) return null;

  function toggleDictation() {
    if (listening) {
      recRef.current?.stop();
      setListening(false);
      return;
    }

    const Ctor = getSpeechConstructor(window);
    if (!Ctor) return;

    const rec = new Ctor();
    rec.lang = 'en-GB';
    rec.continuous = false;
    rec.interimResults = false;

    rec.onresult = (event) => {
      const parts: string[] = [];
      for (let i = 0; i < event.results.length; i += 1) {
        const piece = event.results[i]?.[0]?.transcript;
        if (piece) parts.push(piece);
      }
      if (parts.length > 0) {
        setNote((prev) => appendTranscript(prev, parts));
        setStatusOk(true);
        setStatusMessage('Words captured below. Read through or add more whenever you are ready.');
      }
    };

    rec.onerror = (ev) => {
      setListening(false);
      setStatusOk(false);
      setStatusMessage(describeSpeechError(ev?.error));
    };

    rec.onend = () => {
      setListening(false);
    };

    recRef.current = rec;
    setStatusMessage(null);
    setListening(true);
    try {
      rec.start();
    } catch {
      setListening(false);
      setStatusOk(false);
      setStatusMessage('Voice dictation could not start right now. You can type your memory below.');
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = note.trim();
    if (!trimmed) {
      setStatusOk(false);
      setStatusMessage('Write or speak a short memory first before saving.');
      return;
    }
    setSubmitting(true);
    const result = await saveSpokenMemory({ note: trimmed, confirmations: [] });
    setSubmitting(false);
    setStatusOk(result.ok);
    setStatusMessage(result.message);
    if (result.ok) {
      setNote('');
      router.refresh();
    }
  }

  return (
    <div
      id="speak-modal"
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="speak-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          recRef.current?.stop();
          setListening(false);
          onClose();
        }
      }}
    >
      <div className="modal-card modal-card-narrow">
        <p className="archival-kicker archival-kicker-rust">Voice &amp; Note Companion</p>
        <h2 id="speak-modal-title" className="modal-title">
          Speak a Memory
        </h2>
        <p className="secondary">
          Say or type whatever comes to mind, {ownerFirstName}. Your recollection will be saved safely as a pending personal note.
        </p>

        <form onSubmit={handleSave} className="speak-modal-form">
          <div className="speak-modal-voice-box">
            {speechAvailable ? (
              <button
                type="button"
                className="btn shimmer-btn btn-rust"
                aria-pressed={listening}
                onClick={toggleDictation}
              >
                {listening ? 'Stop Listening' : 'Start Listening'}
              </button>
            ) : (
              <p className="secondary">
                This browser does not offer voice dictation. Type your words below whenever you wish.
              </p>
            )}
            <p className="secondary speak-modal-privacy">{SPEECH_PRIVACY_NOTE}</p>
          </div>

          <label htmlFor="quick-speak-textarea" className="speak-modal-label">
            Your memory note
          </label>
          <textarea
            ref={textareaRef}
            id="quick-speak-textarea"
            rows={4}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="For example: I had tea with Tom and Eleanor at the cottage..."
            className="speak-modal-textarea"
          />

          {statusMessage && (
            <p
              role="status"
              className={statusOk ? 'form-ok' : 'form-error'}
            >
              {statusMessage}
            </p>
          )}

          <div className="modal-footer-actions">
            <Link
              href="/speak"
              className="inline-action"
              onClick={() => {
                recRef.current?.stop();
                setListening(false);
                onClose();
              }}
            >
              Match people &amp; places on full page &rarr;
            </Link>

            <div className="modal-button-pair">
              <button
                type="button"
                className="btn"
                onClick={() => {
                  recRef.current?.stop();
                  setListening(false);
                  onClose();
                }}
              >
                Close
              </button>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={submitting}
              >
                {submitting ? 'Saving...' : 'Save Memory'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
