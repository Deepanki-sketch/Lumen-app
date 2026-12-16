'use client';

import Link from 'next/link';
import { useState, useSyncExternalStore } from 'react';
import type { VerificationStatus } from '@/lib/archive/format';
import { PhotoImage } from './PhotoImage';
import { StatusTag } from './StatusTag';

export type AlbumStoryPage = {
  id: string;
  kindLabel: string;
  body: string;
  status: VerificationStatus;
  dateText: string;
  contextTitle: string;
  contextHref: string;
  photoId: string | null;
  photoTitle: string | null;
  photoWidth: number | null;
  photoHeight: number | null;
  isMomentPhoto?: boolean;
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
  return false;
}

export function MemoryAlbum({ pages }: { pages: AlbumStoryPage[] }) {
  const prefersReduced = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    getReducedMotionServer,
  );

  const [readingMode, setReadingMode] = useState<'album' | 'plain'>('album');
  const [pageIndex, setPageIndex] = useState(0);
  const [turnSeq, setTurnSeq] = useState(0);
  const [direction, setDirection] = useState<'next' | 'prev'>('next');

  if (pages.length === 0) {
    return (
      <div className="empty-box">
        <p>No stories or recollections are saved in this archive yet.</p>
        <div className="form-actions">
          <Link href="/speak" className="btn btn-primary">
            Speak or write a memory
          </Link>
        </div>
      </div>
    );
  }

  const effectiveMode = prefersReduced ? 'plain' : readingMode;
  const current = pages[pageIndex] ?? pages[0];

  function goTo(nextIdx: number, dir: 'next' | 'prev') {
    const clamped = Math.max(0, Math.min(pages.length - 1, nextIdx));
    if (clamped === pageIndex) return;
    setDirection(dir);
    setPageIndex(clamped);
    setTurnSeq((s) => s + 1);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLElement>) {
    if (effectiveMode !== 'album') return;
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      goTo(pageIndex + 1, 'next');
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      goTo(pageIndex - 1, 'prev');
    }
  }

  return (
    <div className="album-container">
      <div className="album-toolbar">
        <p className="secondary" style={{ margin: 0 }}>
          {prefersReduced
            ? 'Plain reading view is active for reduced motion.'
            : effectiveMode === 'album'
              ? `Viewing album page ${pageIndex + 1} of ${pages.length}. Use the buttons or Left/Right arrow keys.`
              : `Showing all ${pages.length} saved stories and recollections in one reading list.`}
        </p>

        {!prefersReduced && (
          <button
            type="button"
            className="btn"
            aria-pressed={readingMode === 'plain'}
            onClick={() =>
              setReadingMode((m) => (m === 'album' ? 'plain' : 'album'))
            }
          >
            {readingMode === 'album'
              ? 'Switch to plain reading view'
              : 'Open album page view'}
          </button>
        )}
      </div>

      {effectiveMode === 'album' ? (
        <section
          aria-label="Personal story album"
          tabIndex={0}
          onKeyDown={handleKeyDown}
          className="album-perspective"
        >
          <article
            key={turnSeq}
            className={
              turnSeq === 0
                ? 'album-spread'
                : direction === 'next'
                  ? 'album-spread album-turn-next'
                  : 'album-spread album-turn-prev'
            }
          >
            <div className="album-folio-left">
              {current.photoId ? (
                current.isMomentPhoto ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={`/media/moment/${current.photoId}`}
                    alt={current.photoTitle ?? 'Memory photograph'}
                    className="album-photo"
                  />
                ) : (
                  <PhotoImage
                    photoId={current.photoId}
                    alt={current.photoTitle ?? current.contextTitle}
                    width={current.photoWidth}
                    height={current.photoHeight}
                    variant="full"
                    className="album-photo"
                  />
                )
              ) : (
                <div className="album-no-photo">
                  <span className="annotation">Written memory folio</span>
                  <p className="editorial-pullquote">{current.contextTitle}</p>
                </div>
              )}
              {current.photoTitle && (
                <p className="annotation album-photo-cap">{current.photoTitle}</p>
              )}
            </div>

            <div className="album-folio-right">
              <div className="album-folio-head">
                <span className="annotation">
                  Page {String(pageIndex + 1).padStart(2, '0')} / {current.kindLabel}
                </span>
                <StatusTag status={current.status} />
              </div>

              <blockquote className="album-story-text">
                <p>{current.body}</p>
              </blockquote>

              <div className="album-folio-foot">
                <p className="secondary">{current.dateText}</p>
                <Link href={current.contextHref} className="inline-action">
                  Connected with: {current.contextTitle}
                </Link>
              </div>
            </div>
          </article>

          <div className="album-controls">
            <button
              type="button"
              className="btn"
              disabled={pageIndex === 0}
              onClick={() => goTo(pageIndex - 1, 'prev')}
            >
              Previous page
            </button>

            <span className="annotation">
              Page {pageIndex + 1} of {pages.length}
            </span>

            <button
              type="button"
              className="btn btn-primary"
              disabled={pageIndex >= pages.length - 1}
              onClick={() => goTo(pageIndex + 1, 'next')}
            >
              Next page
            </button>
          </div>
        </section>
      ) : (
        <ol className="ledger-list">
          {pages.map((item, idx) => (
            <li key={item.id} className="ledger-row">
              <div className="ledger-date">
                <span className="annotation">
                  Page {String(idx + 1).padStart(2, '0')}
                </span>
                <span className="secondary ledger-kind">{item.dateText}</span>
              </div>

              <div className="ledger-body">
                <div className="ledger-title-row">
                  <h2>
                    <Link href={item.contextHref}>{item.contextTitle}</Link>
                  </h2>
                  <StatusTag status={item.status} />
                </div>
                <p className="album-plain-quote">{item.body}</p>
                {item.status === 'pending' && (
                  <p className="secondary">
                    Personal recollection waiting for caregiver review.
                  </p>
                )}
              </div>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
