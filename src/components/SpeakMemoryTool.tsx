'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { saveSpokenMemory } from '@/app/actions/memories';
import { extractMentions, type Known, type Mention } from '@/lib/memory/extract';
import {
  appendTranscript,
  describeSpeechError,
  getSpeechConstructor,
  SPEECH_PRIVACY_NOTE,
  type SpeechRecognitionLike,
} from '@/lib/memory/speech';

type PersonOption = Known & { relationship?: string | null };

type Props = {
  people: PersonOption[];
  places: Known[];
};

type MentionChoice = {
  decision: 'confirmed' | 'uncertain' | 'unlinked' | 'note_only';
  targetId: string | null;
  candidateLabel: string | null;
};

function subscribeNoop() {
  return () => {};
}

function getSpeechAvailable(): boolean {
  return getSpeechConstructor(window) !== null;
}

function getSpeechServerSnapshot(): boolean {
  return false;
}

function mentionKey(m: Mention): string {
  return `${m.kind}:${m.start}:${m.text.toLowerCase()}`;
}

function defaultChoiceFor(m: Mention): MentionChoice {
  if (m.kind === 'activity') {
    return { decision: 'note_only', targetId: null, candidateLabel: null };
  }
  if (m.kind === 'date') {
    return { decision: 'confirmed', targetId: null, candidateLabel: m.text };
  }
  // Never auto-pick when multiple candidates share a name.
  return { decision: 'unlinked', targetId: null, candidateLabel: null };
}

export function SpeakMemoryTool({ people, places }: Props) {
  const router = useRouter();
  const speechAvailable = useSyncExternalStore(
    subscribeNoop,
    getSpeechAvailable,
    getSpeechServerSnapshot,
  );

  const [text, setText] = useState('');
  const [checkedText, setCheckedText] = useState<string | null>(null);
  const [choices, setChoices] = useState<Record<string, MentionChoice>>({});
  const [listening, setListening] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const recRef = useRef<SpeechRecognitionLike | null>(null);

  const relationshipById = useMemo(
    () => new Map(people.map((p) => [p.id, p.relationship ?? null])),
    [people],
  );

  const mentions = useMemo(() => {
    if (checkedText === null) return [];
    return extractMentions(checkedText, people, places);
  }, [checkedText, people, places]);

  useEffect(() => {
    return () => {
      recRef.current?.stop();
    };
  }, []);

  function runExtraction(sourceText: string) {
    const trimmed = sourceText.trim();
    if (!trimmed) {
      setCheckedText(null);
      setFeedback({
        ok: false,
        text: 'Speak or write a short memory first before checking connections.',
      });
      return;
    }

    const found = extractMentions(trimmed, people, places);
    setCheckedText(trimmed);
    setFeedback(null);
    setChoices((prev) => {
      const next: Record<string, MentionChoice> = {};
      for (const m of found) {
        const key = mentionKey(m);
        next[key] = prev[key] ?? defaultChoiceFor(m);
      }
      return next;
    });
  }

  function toggleDictation() {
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
      setText((prev) => {
        const merged = appendTranscript(prev, chunks);
        runExtraction(merged);
        return merged;
      });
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

  function updateChoice(m: Mention, choice: MentionChoice) {
    const key = mentionKey(m);
    setChoices((prev) => ({ ...prev, [key]: choice }));
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) {
      setFeedback({
        ok: false,
        text: 'Please write or speak a memory first. Nothing has been lost.',
      });
      return;
    }

    // Ensure connections are extracted if the user went straight to Save.
    const activeMentions =
      checkedText === trimmed ? mentions : extractMentions(trimmed, people, places);

    const confirmations = activeMentions.map((m) => {
      const key = mentionKey(m);
      const selected = choices[key] ?? defaultChoiceFor(m);
      const targetTable =
        m.kind === 'person' && selected.targetId
          ? ('people' as const)
          : m.kind === 'place' && selected.targetId
            ? ('places' as const)
            : null;

      return {
        mention: m.text,
        kind: m.kind,
        decision: selected.decision,
        targetTable,
        targetId: selected.targetId,
        candidateLabel: selected.candidateLabel,
      };
    });

    setSubmitting(true);
    setFeedback(null);
    const res = await saveSpokenMemory({
      note: trimmed,
      confirmations,
    });
    setSubmitting(false);

    if (res.ok) {
      setText('');
      setCheckedText(null);
      setChoices({});
      setFeedback({ ok: true, text: res.message });
      router.refresh();
    } else {
      setFeedback({ ok: false, text: res.message });
    }
  }

  return (
    <form onSubmit={handleSave} className="speak-form">
      <div className="speak-box">
        <label htmlFor="speak-memory-input">Your memory</label>
        <p className="secondary form-hint">
          Say or type what comes to mind in plain sentences, such as &ldquo;I had tea with Tom and Eleanor at the cottage.&rdquo;
        </p>

        <textarea
          id="speak-memory-input"
          name="note"
          rows={5}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            if (checkedText !== null && e.target.value.trim() !== checkedText) {
              setCheckedText(null);
            }
          }}
          placeholder="Write or speak naturally here..."
        />

        <p className="secondary form-hint">{SPEECH_PRIVACY_NOTE}</p>

        <div className="form-actions">
          {speechAvailable && (
            <button type="button" className="btn" onClick={toggleDictation}>
              {listening ? 'Stop listening' : 'Speak memory'}
            </button>
          )}

          <button
            type="button"
            className="btn"
            onClick={() => runExtraction(text)}
          >
            Find connections in archive
          </button>

          <button
            type="button"
            className="btn"
            onClick={() => {
              const sample = 'I had tea with Tom and Eleanor at the cottage in summer in 1996.';
              setText(sample);
              runExtraction(sample);
            }}
          >
            Try example sentence
          </button>
        </div>
      </div>

      {checkedText !== null && (
        <section aria-labelledby="connections-confirm-heading" className="speak-suggestions">
          <p className="annotation">Gentle check (all optional)</p>
          <h2 id="connections-confirm-heading">Possible connections found in your words</h2>

          {mentions.length === 0 ? (
            <p className="secondary">
              No specific people, places, or dates matched records in the archive yet. You can still save your memory just as you wrote it.
            </p>
          ) : (
            <div className="mention-list">
              {mentions.map((m) => {
                const key = mentionKey(m);
                const selected = choices[key] ?? defaultChoiceFor(m);

                if (m.kind === 'activity') {
                  return (
                    <div key={key} className="mention-card">
                      <p className="annotation">Activity noted</p>
                      <p>
                        <strong>{m.text}</strong> will stay in your written memory note.
                      </p>
                    </div>
                  );
                }

                if (m.kind === 'date') {
                  return (
                    <fieldset key={key} className="mention-card">
                      <legend>
                        Time mentioned: &ldquo;{m.text}&rdquo;
                      </legend>
                      <p className="secondary">
                        This will stay as a note for your caregiver rather than changing any verified calendar date.
                      </p>
                      <div className="choice-grid">
                        <label className="choice-option">
                          <input
                            type="radio"
                            name={`choice-${key}`}
                            checked={selected.decision === 'confirmed'}
                            onChange={() =>
                              updateChoice(m, {
                                decision: 'confirmed',
                                targetId: null,
                                candidateLabel: m.text,
                              })
                            }
                          />
                          <span>Suggest time note &ldquo;{m.text}&rdquo;</span>
                        </label>
                        <label className="choice-option">
                          <input
                            type="radio"
                            name={`choice-${key}`}
                            checked={selected.decision === 'unlinked'}
                            onChange={() =>
                              updateChoice(m, {
                                decision: 'unlinked',
                                targetId: null,
                                candidateLabel: null,
                              })
                            }
                          />
                          <span>Leave unlinked</span>
                        </label>
                      </div>
                    </fieldset>
                  );
                }

                const isSharedName = m.candidates.length > 1;
                const firstCandidate = m.candidates[0];

                return (
                  <fieldset key={key} className="mention-card">
                    <legend>
                      {isSharedName
                        ? `You mentioned "${m.text}". More than one person shares this name.`
                        : `You mentioned "${m.text}". Is this ${firstCandidate.label}?`}
                    </legend>

                    {isSharedName && (
                      <p className="secondary">
                        Choose who you meant, mark it uncertain, or leave it unlinked.
                      </p>
                    )}

                    <div className="choice-grid">
                      {m.candidates.map((cand) => {
                        const rel =
                          m.kind === 'person' ? relationshipById.get(cand.id) : null;
                        const checked =
                          selected.decision === 'confirmed' &&
                          selected.targetId === cand.id;
                        return (
                          <label key={cand.id} className="choice-option">
                            <input
                              type="radio"
                              name={`choice-${key}`}
                              checked={checked}
                              onChange={() =>
                                updateChoice(m, {
                                  decision: 'confirmed',
                                  targetId: cand.id,
                                  candidateLabel: cand.label,
                                })
                              }
                            />
                            <span>
                              {cand.label}
                              {rel ? ` (${rel})` : ''}
                            </span>
                          </label>
                        );
                      })}

                      <label className="choice-option">
                        <input
                          type="radio"
                          name={`choice-${key}`}
                          checked={selected.decision === 'uncertain'}
                          onChange={() =>
                            updateChoice(m, {
                              decision: 'uncertain',
                              targetId: firstCandidate?.id ?? null,
                              candidateLabel: isSharedName
                                ? m.candidates.map((c) => c.label).join(' or ')
                                : firstCandidate?.label ?? m.text,
                            })
                          }
                        />
                        <span>Mark as uncertain</span>
                      </label>

                      <label className="choice-option">
                        <input
                          type="radio"
                          name={`choice-${key}`}
                          checked={selected.decision === 'unlinked'}
                          onChange={() =>
                            updateChoice(m, {
                              decision: 'unlinked',
                              targetId: null,
                              candidateLabel: null,
                            })
                          }
                        />
                        <span>Leave unlinked</span>
                      </label>
                    </div>
                  </fieldset>
                );
              })}
            </div>
          )}
        </section>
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
          {submitting ? 'Saving memory...' : 'Save memory'}
        </button>
      </div>
    </form>
  );
}
