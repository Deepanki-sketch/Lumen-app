'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { submitReflection } from '@/app/actions/reflections';

type Target = {
  kind: 'photo' | 'person' | 'event' | 'place';
  id: string;
};

type SpeechRecognitionInstance = {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};

type SpeechWindow = Window & {
  SpeechRecognition?: new () => SpeechRecognitionInstance;
  webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
};

function subscribeNoop() {
  return () => {};
}

function getSpeechSnapshot(): boolean {
  const win = window as SpeechWindow;
  return Boolean(win.SpeechRecognition || win.webkitSpeechRecognition);
}

function getSpeechServerSnapshot(): boolean {
  return false;
}

export function ReflectionForm({
  target,
  promptLabel,
}: {
  target: Target;
  promptLabel: string;
}) {
  const router = useRouter();
  const speechSupported = useSyncExternalStore(
    subscribeNoop,
    getSpeechSnapshot,
    getSpeechServerSnapshot,
  );
  const [body, setBody] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
    };
  }, []);

  function toggleVoice() {
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }

    const win = window as SpeechWindow;
    const Ctor = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!Ctor) return;

    const rec = new Ctor();
    rec.continuous = false;
    rec.interimResults = false;
    rec.lang = 'en-GB';
    rec.onresult = (event) => {
      const parts: string[] = [];
      for (let i = 0; i < event.results.length; i++) {
        const chunk = event.results[i]?.[0]?.transcript;
        if (chunk) parts.push(chunk.trim());
      }
      const spoken = parts.join(' ').trim();
      if (spoken) {
        setBody((prev) => (prev.trim() ? `${prev.trim()} ${spoken}` : spoken));
      }
    };
    rec.onerror = () => {
      setListening(false);
      setFeedback({
        ok: false,
        text: 'Voice input stopped before completing. You can type your note below at any time.',
      });
    };
    rec.onend = () => {
      setListening(false);
    };

    recognitionRef.current = rec;
    setListening(true);
    setFeedback(null);
    rec.start();
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!body.trim()) {
      setFeedback({
        ok: false,
        text: 'Write or speak a few words first. Nothing has been lost.',
      });
      return;
    }

    setSubmitting(true);
    setFeedback(null);
    const res = await submitReflection({
      target,
      body,
      links: [],
    });
    setSubmitting(false);

    if (res.ok) {
      setBody('');
      setFeedback({ ok: true, text: res.message });
      router.refresh();
    } else {
      // Preserve what the user wrote on any failure.
      setFeedback({ ok: false, text: res.message });
    }
  }

  const inputId = `reflection-${target.kind}-${target.id}`;

  return (
    <form onSubmit={handleSubmit} className="reflection-form">
      <label htmlFor={inputId}>{promptLabel}</label>
      <p className="secondary form-hint">
        Optional. Any note you save is labelled as your personal recollection and kept separate from verified dates and facts.
      </p>

      <textarea
        id={inputId}
        name="body"
        rows={4}
        value={body}
        onChange={(e) => setBody(e.target.value)}
        placeholder="For example: I remember the sound of the rain on the glass..."
      />

      {speechSupported ? (
        <p className="secondary form-hint">
          Voice input uses your browser&apos;s speech service (audio is sent to your browser provider in Chrome or Safari). Typing always stays on this page.
        </p>
      ) : (
        <p className="secondary form-hint">
          Voice dictation is not available in this browser. Typing works directly below.
        </p>
      )}

      {feedback && (
        <p
          role={feedback.ok ? 'status' : 'alert'}
          className={feedback.ok ? 'form-success' : 'form-error'}
        >
          {feedback.text}
        </p>
      )}

      <div className="form-actions">
        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting ? 'Saving note...' : 'Save personal note'}
        </button>

        {speechSupported && (
          <button type="button" className="btn" onClick={toggleVoice}>
            {listening ? 'Stop voice note' : 'Speak a note'}
          </button>
        )}
      </div>
    </form>
  );
}
