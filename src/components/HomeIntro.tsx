'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import type { IntroSpotlight } from '@/lib/archive/spotlight';
import { useMotionPaused } from './MotionControl';
import { PhotoImage } from './PhotoImage';

const SESSION_KEY = 'lumen_intro_seen';
const LEGACY_LOCAL_KEY = 'lumen_intro_seen_v1';

type IntroState = {
  open: boolean;
  leaving: boolean;
  runId: number;
};

const SERVER_STATE: IntroState = { open: false, leaving: false, runId: 0 };
let clientState: IntroState = SERVER_STATE;
let initialized = false;
let leaveTimer: number | null = null;
const listeners = new Set<() => void>();

function readSessionSeen(): boolean {
  try {
    // Clear legacy cross-session key if present so fresh sessions always show intro.
    localStorage.removeItem(LEGACY_LOCAL_KEY);
  } catch {
    // Ignore storage errors.
  }
  try {
    return window.sessionStorage.getItem(SESSION_KEY) === '1';
  } catch {
    return false;
  }
}

function writeSessionSeen() {
  try {
    window.sessionStorage.setItem(SESSION_KEY, '1');
  } catch {
    // Ignore private mode restrictions.
  }
}

function emit() {
  for (const listener of listeners) {
    listener();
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
      open: !readSessionSeen(),
      leaving: false,
      runId: 0,
    };
  }
  return clientState;
}

function getServerSnapshot(): IntroState {
  return SERVER_STATE;
}

function finishDismiss() {
  if (leaveTimer !== null) {
    window.clearTimeout(leaveTimer);
    leaveTimer = null;
  }
  clientState = { open: false, leaving: false, runId: clientState.runId };
  emit();
}

function dismissIntro(instant: boolean) {
  writeSessionSeen();
  if (leaveTimer !== null) {
    window.clearTimeout(leaveTimer);
    leaveTimer = null;
  }
  if (instant) {
    finishDismiss();
    return;
  }
  clientState = { open: true, leaving: true, runId: clientState.runId };
  emit();
  leaveTimer = window.setTimeout(finishDismiss, 700);
}

export function triggerReplayIntro() {
  if (leaveTimer !== null) {
    window.clearTimeout(leaveTimer);
    leaveTimer = null;
  }
  clientState = { open: true, leaving: false, runId: clientState.runId + 1 };
  emit();
}

export function ReplayIntroButton({
  className,
  label = 'Replay Intro',
}: {
  className?: string;
  label?: string;
}) {
  return (
    <button
      type="button"
      className={className ?? 'btn'}
      onClick={triggerReplayIntro}
    >
      {label}
    </button>
  );
}

const BRAND_CHARS = ['L', 'u', 'm', 'e', 'n'];
const SUBTITLE_WORDS = [
  'Every',
  'life',
  'is',
  'an',
  'archive',
  'worth',
  'revisiting.',
];

export function HomeIntro({
  ownerName,
  spotlight,
}: {
  ownerName: string;
  spotlight: IntroSpotlight;
}) {
  const state = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const motionPaused = useMotionPaused();
  const enterBtnRef = useRef<HTMLButtonElement | null>(null);
  const overlayRef = useRef<HTMLElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [spot, setSpot] = useState({ x: '55%', y: '42%' });

  useEffect(() => {
    if (!state.open) return;
    enterBtnRef.current?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        dismissIntro(motionPaused);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [state.open, motionPaused]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !state.open || motionPaused) {
      if (canvas) {
        const emptyCtx = canvas.getContext('2d');
        emptyCtx?.clearRect(0, 0, canvas.width, canvas.height);
      }
      return;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    type Particle = {
      x: number;
      y: number;
      r: number;
      vx: number;
      vy: number;
      alpha: number;
    };

    let particles: Particle[] = [];
    let rafId: number | null = null;

    const resetSizeAndParticles = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      const count = Math.min(34, Math.floor(window.innerWidth / 40));
      particles = Array.from({ length: count }, () => ({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        r: 1 + Math.random() * 2.1,
        vx: (Math.random() - 0.5) * 0.25,
        vy: -0.15 - Math.random() * 0.35,
        alpha: 0.18 + Math.random() * 0.45,
      }));
    };

    const renderFrame = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        if (p.y < -10) p.y = canvas.height + 10;
        if (p.x < -10) p.x = canvas.width + 10;
        if (p.x > canvas.width + 10) p.x = -10;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(212, 163, 89, ${p.alpha})`;
        ctx.fill();
      }
      rafId = window.requestAnimationFrame(renderFrame);
    };

    resetSizeAndParticles();
    renderFrame();
    window.addEventListener('resize', resetSizeAndParticles);

    return () => {
      window.removeEventListener('resize', resetSizeAndParticles);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    };
  }, [state.open, motionPaused]);

  if (!state.open) return null;

  return (
    <section
      key={state.runId}
      ref={overlayRef}
      id="cinematic-intro"
      className={`intro-overlay spotlight-surface${state.leaving ? ' is-leaving' : ''}`}
      style={
        {
          '--spot-x': spot.x,
          '--spot-y': spot.y,
        } as React.CSSProperties
      }
      onPointerMove={(e) => {
        if (motionPaused || !overlayRef.current) return;
        const rect = overlayRef.current.getBoundingClientRect();
        const x = ((e.clientX - rect.left) / rect.width) * 100;
        const y = ((e.clientY - rect.top) / rect.height) * 100;
        setSpot({ x: `${x.toFixed(1)}%`, y: `${y.toFixed(1)}%` });
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="intro-brand-heading"
    >
      <div className="intro-backdrop" aria-hidden="true">
        {spotlight && (
          <PhotoImage
            photoId={spotlight.photoId}
            alt=""
            width={spotlight.photoWidth}
            height={spotlight.photoHeight}
            variant="full"
            className="intro-mask-reveal intro-backdrop-img"
          />
        )}
        <div className="intro-scrim" />
      </div>

      <canvas
        ref={canvasRef}
        id="intro-particles"
        className="intro-particles-canvas"
        aria-hidden="true"
      />

      <div className="intro-center-stage">
        <p className="intro-eyebrow">
          Personal Archive of {ownerName}
        </p>

        <h1
          id="intro-brand-heading"
          className="intro-brand-display"
          aria-label="Lumen"
        >
          {BRAND_CHARS.map((ch, idx) => (
            <span
              key={ch + idx}
              className="intro-char"
              style={{ animationDelay: `${0.15 + idx * 0.1}s` }}
            >
              {ch}
            </span>
          ))}
        </h1>

        <p className="intro-poetic-line">
          {SUBTITLE_WORDS.map((word, idx) => (
            <span
              key={word + idx}
              className="intro-word"
              style={{ animationDelay: `${0.68 + idx * 0.09}s` }}
            >
              {word}
              {idx < SUBTITLE_WORDS.length - 1 ? '\u00A0' : ''}
            </span>
          ))}
        </p>

        <p className="intro-subcopy">
          Step inside at your own pace. Your photographs, the people who love you, and the places you walked stay connected here.
        </p>

        {spotlight && (
          <div className="intro-spotlight-note">
            <span className="intro-spotlight-kicker">Featured plate</span>
            <p className="intro-spotlight-title">{spotlight.photoTitle}</p>
            <p className="intro-spotlight-meta">
              {spotlight.personName
                ? `${spotlight.personName}${spotlight.personRelationship ? ` (${spotlight.personRelationship})` : ''}`
                : ownerName}
              {spotlight.placeName ? ` · ${spotlight.placeName}` : ''}
              {spotlight.dateText ? ` · ${spotlight.dateText}` : ''}
            </p>
          </div>
        )}

        <div className="intro-cta-row">
          <button
            ref={enterBtnRef}
            id="enter-lumen-btn"
            type="button"
            className="btn shimmer-btn btn-rust"
            onClick={() => dismissIntro(motionPaused)}
          >
            Enter Lumen
          </button>
          <button
            id="skip-intro-btn"
            type="button"
            className="btn btn-on-dark"
            onClick={() => dismissIntro(motionPaused)}
          >
            Skip to Home
          </button>
        </div>
      </div>
    </section>
  );
}
