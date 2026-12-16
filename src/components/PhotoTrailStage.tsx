'use client';

import Link from 'next/link';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { PhotoImage } from './PhotoImage';

export type TrailPhotoItem = {
  id: string;
  title: string;
  dateText: string;
  width: number | null;
  height: number | null;
};

type TrailGhost = {
  key: number;
  photo: TrailPhotoItem;
  x: number;
  y: number;
  tilt: number;
};

function subscribeReducedMotion(cb: () => void) {
  const mql = window.matchMedia('(prefers-reduced-motion: reduce)');
  mql.addEventListener('change', cb);
  return () => mql.removeEventListener('change', cb);
}

function getReducedMotionSnapshot(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function getReducedMotionServer(): boolean {
  return true;
}

export function PhotoTrailStage({ photos }: { photos: TrailPhotoItem[] }) {
  const prefersReduced = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    getReducedMotionServer,
  );

  const [enabled, setEnabled] = useState(true);
  const [ghosts, setGhosts] = useState<TrailGhost[]>([]);
  const [previewIdx, setPreviewIdx] = useState(0);

  const lastPosRef = useRef<{ x: number; y: number; time: number }>({
    x: 0,
    y: 0,
    time: 0,
  });
  const indexRef = useRef(0);
  const keyRef = useRef(0);
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      for (const t of timers) {
        window.clearTimeout(t);
      }
    };
  }, []);

  if (photos.length === 0) return null;

  const activePhoto = photos[previewIdx % photos.length];
  const trailActive = enabled && !prefersReduced;

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!trailActive || e.pointerType !== 'mouse') return;

    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const now = Date.now();

    const dx = x - lastPosRef.current.x;
    const dy = y - lastPosRef.current.y;
    const dist = Math.hypot(dx, dy);

    if (dist < 85 && now - lastPosRef.current.time < 160) return;

    lastPosRef.current = { x, y, time: now };
    const photo = photos[indexRef.current % photos.length];
    indexRef.current += 1;
    keyRef.current += 1;
    const ghostKey = keyRef.current;
    const tilt = ((ghostKey % 5) - 2) * 1.4;

    setGhosts((prev) => [...prev.slice(-4), { key: ghostKey, photo, x, y, tilt }]);

    const timer = window.setTimeout(() => {
      setGhosts((prev) => prev.filter((g) => g.key !== ghostKey));
    }, 950);
    timersRef.current.push(timer);
  }

  function stepPreview() {
    setPreviewIdx((prev) => (prev + 1) % photos.length);
  }

  return (
    <section className="trail-stage-wrap" aria-label="Optional gallery preview table">
      <div className="trail-stage-bar">
        <div>
          <p className="annotation">Optional preview table</p>
          <p className="secondary trail-stage-hint">
            {prefersReduced
              ? 'Motion previews are paused because reduced motion is active. Step through plates below or browse the contact sheet.'
              : trailActive
                ? 'Move your pointer gently across the table below to preview plates, or use the button to step one at a time.'
                : 'Pointer trail is turned off. Step through plates below or browse the contact sheet.'}
          </p>
        </div>

        <div className="form-actions">
          {!prefersReduced && (
            <button
              type="button"
              className="btn"
              aria-pressed={trailActive}
              onClick={() => {
                setEnabled((v) => !v);
                setGhosts([]);
              }}
            >
              {enabled ? 'Turn photo trail off' : 'Turn photo trail on'}
            </button>
          )}

          <button type="button" className="btn" onClick={stepPreview}>
            Preview next plate
          </button>
        </div>
      </div>

      <div
        className="trail-canvas"
        onPointerMove={handlePointerMove}
      >
        <div className="trail-touch-spotlight">
          <Link href={`/photographs/${activePhoto.id}`} className="trail-mini-link">
            <PhotoImage
              photoId={activePhoto.id}
              alt={activePhoto.title}
              width={activePhoto.width}
              height={activePhoto.height}
              variant="thumb"
              className="trail-mini-img"
            />
          </Link>
          <div>
            <span className="annotation">{activePhoto.dateText}</span>
            <h3>
              <Link href={`/photographs/${activePhoto.id}`}>{activePhoto.title}</Link>
            </h3>
            <Link href={`/photographs/${activePhoto.id}`} className="inline-action">
              Open this photograph
            </Link>
          </div>
        </div>

        {trailActive &&
          ghosts.map((g) => (
            <div
              key={g.key}
              className="trail-ghost"
              aria-hidden="true"
              style={{
                left: `${g.x}px`,
                top: `${g.y}px`,
                transform: `translate(-50%, -50%) rotate(${g.tilt}deg)`,
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={`/media/photo/${g.photo.id}?variant=thumb`}
                alt=""
                className="trail-ghost-img"
              />
            </div>
          ))}
      </div>
    </section>
  );
}
