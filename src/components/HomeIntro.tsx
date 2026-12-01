'use client';

import { useEffect, useRef, useSyncExternalStore } from 'react';
import { PhotoImage } from './PhotoImage';

export type IntroSpotlight = {
  photoId: string;
  photoTitle: string;
  photoWidth: number | null;
  photoHeight: number | null;
  personName: string | null;
  personRelationship: string | null;
  placeName: string | null;
  dateText: string;
  story: string | null;
} | null;

const SEEN_KEY = 'lumen_intro_seen_v1';

type IntroState = {
  open: boolean;
  runId: number;
};

const SERVER_STATE: IntroState = { open: false, runId: 0 };
let clientState: IntroState = SERVER_STATE;
let initialized = false;
const listeners = new Set<() => void>();

function readSeenFlag(): boolean {
  try {
    return localStorage.getItem(SEEN_KEY) === '1';
  } catch {
    return true;
  }
}

function writeSeenFlag() {
  try {
    localStorage.setItem(SEEN_KEY, '1');
  } catch {
    // Ignore storage quota or private mode restrictions.
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot(): IntroState {
  if (!initialized && typeof window !== 'undefined') {
    initialized = true;
    clientState = {
      open: !readSeenFlag(),
      runId: 0,
    };
  }
  return clientState;
}

function getServerSnapshot(): IntroState {
  return SERVER_STATE;
}

function dismissIntro() {
  writeSeenFlag();
  clientState = { open: false, runId: clientState.runId };
  for (const listener of listeners) {
    listener();
  }
}

function triggerReplayIntro() {
  clientState = { open: true, runId: clientState.runId + 1 };
  for (const listener of listeners) {
    listener();
  }
}

export function ReplayIntroButton() {
  return (
    <button
      type="button"
      className="btn"
      onClick={triggerReplayIntro}
    >
      Replay introduction
    </button>
  );
}

export function HomeIntro({
  ownerName,
  spotlight,
}: {
  ownerName: string;
  spotlight: IntroSpotlight;
}) {
  const state = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const enterBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!state.open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        dismissIntro();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [state.open]);

  if (!state.open) return null;

  return (
    <section
      key={state.runId}
      className="intro-curtain"
      role="dialog"
      aria-modal="true"
      aria-labelledby="intro-heading"
    >
      <div className="intro-inner">
        <div className="intro-topbar">
          <div>
            <span className="annotation">Lumen</span>
            <p className="intro-owner">{ownerName}&apos;s personal archive</p>
          </div>
          <button
            type="button"
            className="btn"
            onClick={dismissIntro}
          >
            Skip introduction
          </button>
        </div>

        <div className="intro-stage">
          <div className="intro-photo-frame">
            {spotlight ? (
              <PhotoImage
                photoId={spotlight.photoId}
                alt={spotlight.photoTitle}
                width={spotlight.photoWidth}
                height={spotlight.photoHeight}
                variant="full"
                className="intro-photo"
              />
            ) : (
              <div className="intro-empty-plate">
                <span className="annotation">Personal memory archive</span>
                <p>Photographs, people, places, and stories gathered in one quiet study.</p>
              </div>
            )}
          </div>

          <div className="intro-story">
            <p className="annotation intro-step intro-step-1">
              One photograph, held with its connections
            </p>
            <h1 id="intro-heading" className="intro-step intro-step-1">
              {spotlight ? spotlight.photoTitle : `Welcome to ${ownerName}'s archive.`}
            </h1>

            {spotlight && (
              <dl className="intro-connections">
                {spotlight.personName && (
                  <div className="intro-step intro-step-2">
                    <dt>Who is here</dt>
                    <dd>
                      {spotlight.personName}
                      {spotlight.personRelationship ? `, ${spotlight.personRelationship}` : ''}
                    </dd>
                  </div>
                )}

                <div className="intro-step intro-step-3">
                  <dt>Where and when</dt>
                  <dd>
                    {spotlight.placeName ? `${spotlight.placeName}, ` : ''}
                    {spotlight.dateText}
                  </dd>
                </div>

                {spotlight.story && (
                  <div className="intro-step intro-step-4">
                    <dt>Remembered story</dt>
                    <dd>{spotlight.story}</dd>
                  </div>
                )}
              </dl>
            )}

            <div className="intro-actions intro-step intro-step-4">
              <button
                ref={enterBtnRef}
                type="button"
                className="btn btn-primary"
                onClick={dismissIntro}
              >
                Open your archive
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
