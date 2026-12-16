'use client';

import { useSyncExternalStore } from 'react';

type TextSizeId = 'standard' | 'large' | 'xlarge';

const SIZES: { id: TextSizeId; label: string }[] = [
  { id: 'standard', label: 'Standard' },
  { id: 'large', label: 'Large' },
  { id: 'xlarge', label: 'Extra large' },
];

const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot(): TextSizeId {
  const saved = document.documentElement.dataset.text;
  return saved === 'large' || saved === 'xlarge' ? saved : 'standard';
}

function getServerSnapshot(): TextSizeId {
  return 'standard';
}

function applyTextSize(id: TextSizeId) {
  document.documentElement.dataset.text = id;
  document.cookie = `lumen_text=${id}; path=/; max-age=31536000; samesite=lax`;
  for (const listener of listeners) {
    listener();
  }
}

export function TextSize() {
  const current = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  return (
    <div
      role="group"
      aria-label="Text size"
      style={{ display: 'flex', gap: '.5rem', flexWrap: 'wrap' }}
    >
      {SIZES.map((s) => (
        <button
          key={s.id}
          type="button"
          className="btn"
          aria-pressed={current === s.id}
          style={
            current === s.id
              ? { background: 'var(--ink)', color: 'var(--bone)' }
              : undefined
          }
          onClick={() => applyTextSize(s.id)}
        >
          {s.label}
        </button>
      ))}
    </div>
  );
}

export function TextSizeQuickToggle({ className }: { className?: string }) {
  const current = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const isLarger = current !== 'standard';

  return (
    <button
      type="button"
      className={className ?? 'header-utility-btn'}
      aria-pressed={isLarger}
      onClick={() => applyTextSize(isLarger ? 'standard' : 'large')}
    >
      {isLarger ? 'Standard Text' : 'Larger Text'}
    </button>
  );
}
