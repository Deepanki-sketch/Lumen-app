'use client';

import Link from 'next/link';
import { useEffect, useRef } from 'react';
import type { VerificationStatus } from '@/lib/archive/format';
import { PhotoImage } from './PhotoImage';
import { StatusTag } from './StatusTag';

export type StorySlide = {
  id: string;
  photoId: string;
  photoWidth: number | null;
  photoHeight: number | null;
  title: string;
  meta: string;
  body: string;
  peopleLinks: Array<{ id: string; name: string }>;
  placeLink: { id: string; name: string } | null;
  status: VerificationStatus;
  nextId: string | null;
  href: string;
};

export function MemoryDrawer({
  slide,
  onSelect,
  onClose,
}: {
  slide: StorySlide | null;
  onSelect: (id: string) => void;
  onClose: () => void;
}) {
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!slide) return;
    closeBtnRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [slide, onClose]);

  if (!slide) return null;

  return (
    <div
      id="memory-drawer"
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="drawer-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-card modal-card-wide">
        <div className="drawer-grid">
          <div className="drawer-plate-col">
            <PhotoImage
              photoId={slide.photoId}
              alt={slide.title}
              width={slide.photoWidth}
              height={slide.photoHeight}
              variant="full"
              className="drawer-plate-img"
            />
          </div>

          <div className="drawer-copy-col">
            <div className="plate-head">
              <p className="archival-kicker archival-kicker-rust">{slide.meta}</p>
              <StatusTag status={slide.status} />
            </div>

            <h2 id="drawer-title" className="drawer-title">
              {slide.title}
            </h2>

            <p className="drawer-body">{slide.body}</p>

            {(slide.peopleLinks.length > 0 || slide.placeLink) && (
              <div className="drawer-links">
                {slide.peopleLinks.length > 0 && (
                  <p className="drawer-connections-row">
                    <strong>Connected People:</strong>{' '}
                    {slide.peopleLinks.map((person, idx) => (
                      <span key={person.id}>
                        {idx > 0 ? ', ' : ''}
                        <Link
                          href={`/people/${person.id}`}
                          className="inline-action"
                          onClick={onClose}
                        >
                          {person.name}
                        </Link>
                      </span>
                    ))}
                  </p>
                )}

                {slide.placeLink && (
                  <p className="drawer-connections-row">
                    <strong>Place:</strong>{' '}
                    <Link
                      href={`/places/${slide.placeLink.id}`}
                      className="inline-action"
                      onClick={onClose}
                    >
                      {slide.placeLink.name}
                    </Link>
                  </p>
                )}
              </div>
            )}

            <div className="modal-footer-actions">
              <div className="modal-button-pair">
                {slide.nextId && slide.nextId !== slide.id && (
                  <button
                    id="drawer-next-btn"
                    type="button"
                    className="btn-link-rust"
                    onClick={() => onSelect(slide.nextId!)}
                  >
                    Jump to Connected Memory
                  </button>
                )}
                <Link
                  href={slide.href}
                  className="inline-action"
                  onClick={onClose}
                >
                  Open full plate page
                </Link>
              </div>

              <button
                ref={closeBtnRef}
                id="close-drawer-btn"
                type="button"
                className="btn btn-dark"
                onClick={onClose}
              >
                Return to Archive
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
