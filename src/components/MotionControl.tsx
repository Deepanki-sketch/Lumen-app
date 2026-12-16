'use client';

import { useEffect, useSyncExternalStore } from 'react';

const STORAGE_KEY = 'lumen_motion_paused_v1';

const listeners = new Set<() => void>();
let clientOverride: boolean | null = null;
let loadedStorage = false;
let mediaSubscribed = false;

function readReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function readStoredOverride(): boolean | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw === '1') return true;
    if (raw === '0') return false;
  } catch {
    // Ignore storage access errors.
  }
  return null;
}

function emit() {
  for (const listener of listeners) {
    listener();
  }
}

function ensureMediaListener() {
  if (mediaSubscribed || typeof window === 'undefined' || !window.matchMedia) return;
  mediaSubscribed = true;
  const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (typeof mq.addEventListener === 'function') {
    mq.addEventListener('change', emit);
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  ensureMediaListener();
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot(): boolean {
  if (!loadedStorage && typeof window !== 'undefined') {
    loadedStorage = true;
    clientOverride = readStoredOverride();
  }
  if (readReducedMotion()) return true;
  return clientOverride ?? false;
}

function getServerSnapshot(): boolean {
  return false;
}

export function setMotionPaused(paused: boolean) {
  clientOverride = paused;
  try {
    localStorage.setItem(STORAGE_KEY, paused ? '1' : '0');
  } catch {
    // Ignore storage errors.
  }
  emit();
}

export function useMotionPaused(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

/** Syncs body.motion-paused class and page-wide scroll parallax/reveal enhancements. */
export function MotionBodySync() {
  const paused = useMotionPaused();

  useEffect(() => {
    document.body.classList.toggle('motion-paused', paused);
    if (paused) {
      document.documentElement.style.setProperty('--parallax-y', '0px');
    }
  }, [paused]);

  useEffect(() => {
    if (paused) return;

    const onScroll = () => {
      const offset = Math.min(28, window.scrollY * 0.045);
      document.documentElement.style.setProperty('--parallax-y', `${offset.toFixed(1)}px`);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    const bands = document.querySelectorAll('.scroll-band');
    let observer: IntersectionObserver | null = null;
    if ('IntersectionObserver' in window) {
      observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) {
              entry.target.classList.add('is-revealed');
              observer?.unobserve(entry.target);
            }
          }
        },
        { threshold: 0.1 },
      );
      bands.forEach((b) => observer?.observe(b));
    } else {
      bands.forEach((b) => b.classList.add('is-revealed'));
    }

    return () => {
      window.removeEventListener('scroll', onScroll);
      observer?.disconnect();
    };
  }, [paused]);

  return null;
}

export function PauseMotionButton({ className }: { className?: string }) {
  const paused = useMotionPaused();

  return (
    <button
      type="button"
      className={className ?? 'header-utility-btn'}
      aria-pressed={paused}
      onClick={() => setMotionPaused(!paused)}
    >
      {paused ? 'Resume Motion' : 'Pause Motion'}
    </button>
  );
}
