'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { createContext, useCallback, useContext, useEffect, useSyncExternalStore } from 'react';

type Step = { href: string; label: string };

const STATIC: Record<string, string> = {
  '/': 'Home',
  '/people': 'People',
  '/photographs': 'Photographs',
  '/places': 'Places',
  '/timeline': 'Timeline',
  '/stories': 'Stories album',
  '/speak': 'Speak a memory',
  '/today': 'Remember today',
  '/search': 'Search',
};

const KEY = 'lumen_trail_v1';
const HOME: Step = { href: '/', label: 'Home' };
const SERVER_STEPS: Step[] = [HOME];

let cachedSteps: Step[] = SERVER_STEPS;
let loadedFromStorage = false;
const listeners = new Set<() => void>();

function push(prev: Step[], step: Step): Step[] {
  const last = prev[prev.length - 1];
  if (last && last.href === step.href && last.label === step.label) {
    return prev;
  }

  const i = prev.findIndex((s) => s.href === step.href);
  const next = i >= 0 ? [...prev.slice(0, i), step] : [...prev, step];

  return next.length > 6 ? [next[0], ...next.slice(-5)] : next;
}

function readStoredSteps(): Step[] | null {
  try {
    const raw = JSON.parse(sessionStorage.getItem(KEY) ?? 'null');
    if (
      Array.isArray(raw) &&
      raw.length > 0 &&
      raw.every((item) => item && typeof item.href === 'string' && typeof item.label === 'string')
    ) {
      return raw;
    }
  } catch {
    // Ignore invalid saved trail.
  }
  return null;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot(): Step[] {
  if (!loadedFromStorage && typeof window !== 'undefined') {
    loadedFromStorage = true;
    const saved = readStoredSteps();
    if (saved) {
      cachedSteps = saved;
    }
  }
  return cachedSteps;
}

function getServerSnapshot(): Step[] {
  return SERVER_STEPS;
}

function recordTrailStep(href: string, label: string) {
  const current = getSnapshot();
  const next = push(current, { href, label });
  if (next === current) return;

  cachedSteps = next;
  try {
    sessionStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors.
  }
  for (const listener of listeners) {
    listener();
  }
}

const Ctx = createContext<{
  steps: Step[];
  mark: (label: string) => void;
}>({
  steps: SERVER_STEPS,
  mark: () => {},
});

export function TrailProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const steps = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const mark = useCallback((label: string) => {
    recordTrailStep(pathname, label);
  }, [pathname]);

  useEffect(() => {
    const label = STATIC[pathname];
    if (label) recordTrailStep(pathname, label);
  }, [pathname]);

  return (
    <Ctx.Provider value={{ steps, mark }}>
      {children}
    </Ctx.Provider>
  );
}

/** Pages with dynamic names render <TrailMark label="Tom" />. */
export function TrailMark({ label }: { label: string }) {
  const { mark } = useContext(Ctx);

  useEffect(() => {
    mark(label);
  }, [mark, label]);

  return null;
}

export function MemoryTrail() {
  const { steps } = useContext(Ctx);
  const pathname = usePathname();
  const previousStep = steps.length > 1 ? steps[steps.length - 2] : null;

  return (
    <nav aria-label="Memory Trail" className="trail">
      <div className="trail-inner">
        <div className="trail-path">
          <span className="trail-heading">Your path</span>
          <ol>
            {steps.map((s) => (
              <li key={s.href}>
                {s.href === pathname
                  ? <span aria-current="page">{s.label}</span>
                  : <Link href={s.href}>{s.label}</Link>}
              </li>
            ))}
          </ol>
        </div>

        {previousStep && previousStep.href !== pathname && (
          <Link href={previousStep.href} className="trail-back">
            Back to {previousStep.label}
          </Link>
        )}
      </div>
    </nav>
  );
}
