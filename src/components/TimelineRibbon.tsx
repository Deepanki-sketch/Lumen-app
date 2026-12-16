'use client';

import Link from 'next/link';
import { useRef, useState } from 'react';
import { useMotionPaused } from './MotionControl';
import { PhotoImage } from './PhotoImage';

export type RibbonItem = {
  id: string;
  decade: string;
  kicker: string;
  title: string;
  summary: string;
  photoId: string | null;
  photoWidth: number | null;
  photoHeight: number | null;
  href: string;
  slideId: string | null;
};

export function TimelineRibbon({
  items,
  decades,
  onOpenMemory,
}: {
  items: RibbonItem[];
  decades: string[];
  onOpenMemory: (slideId: string) => void;
}) {
  const [selectedDecade, setSelectedDecade] = useState<string>('all');
  const motionPaused = useMotionPaused();
  const trackRef = useRef<HTMLDivElement | null>(null);

  if (items.length === 0) return null;

  const visibleItems =
    selectedDecade === 'all'
      ? items
      : items.filter((item) => item.decade === selectedDecade);

  function scrollTrack(direction: -1 | 1) {
    trackRef.current?.scrollBy({
      left: direction * 360,
      behavior: motionPaused ? 'auto' : 'smooth',
    });
  }

  return (
    <section id="timeline-ribbon" className="scroll-band band-obsidian" aria-labelledby="ribbon-heading">
      <div className="band-inner">
        <div className="ribbon-top-bar">
          <div>
            <p className="archival-kicker archival-kicker-amber">Chronological Exploration</p>
            <h2 id="ribbon-heading" className="band-title band-title-light">
              Walk Across the Years
            </h2>
          </div>

          <div className="decade-filter-group" role="group" aria-label="Filter timeline ribbon by decade">
            <button
              type="button"
              className={`decade-pill${selectedDecade === 'all' ? ' is-active' : ''}`}
              aria-pressed={selectedDecade === 'all'}
              onClick={() => setSelectedDecade('all')}
            >
              All Years
            </button>
            {decades.map((dec) => (
              <button
                key={dec}
                type="button"
                className={`decade-pill${selectedDecade === dec ? ' is-active' : ''}`}
                aria-pressed={selectedDecade === dec}
                onClick={() => setSelectedDecade(dec)}
              >
                {dec}
              </button>
            ))}
          </div>
        </div>

        <div className="ribbon-subcontrols">
          <p className="ribbon-hint">
            Select any plate to open its full story, or step through decades along the ribbon.
          </p>
          <div className="ribbon-scroll-buttons">
            <button
              type="button"
              id="ribbon-prev"
              className="btn btn-on-dark ribbon-step-btn"
              onClick={() => scrollTrack(-1)}
            >
              Earlier
            </button>
            <button
              type="button"
              id="ribbon-next"
              className="btn btn-on-dark ribbon-step-btn"
              onClick={() => scrollTrack(1)}
            >
              Later
            </button>
            <Link href="/timeline" className="btn btn-on-dark ribbon-step-btn">
              Full Timeline
            </Link>
          </div>
        </div>

        <div ref={trackRef} id="ribbon-track" className="ribbon-scroll ribbon-track">
          {visibleItems.map((item) => (
            <article key={item.id} className="ribbon-item plate-card">
              <Link href={item.href} className="ribbon-plate-link">
                {item.photoId ? (
                  <PhotoImage
                    photoId={item.photoId}
                    alt={item.title}
                    width={item.photoWidth}
                    height={item.photoHeight}
                    variant="thumb"
                    className="ribbon-plate-img"
                  />
                ) : (
                  <div className="ribbon-plate-text-fallback">
                    <span className="archival-kicker archival-kicker-amber">{item.kicker}</span>
                  </div>
                )}
              </Link>

              <p className="archival-kicker archival-kicker-amber ribbon-item-kicker">
                {item.kicker}
              </p>
              <h3 className="ribbon-item-title">
                <Link href={item.href}>{item.title}</Link>
              </h3>
              <p className="ribbon-item-summary">{item.summary}</p>

              <div className="ribbon-item-actions">
                {item.slideId ? (
                  <button
                    type="button"
                    className="btn-link-rust-light"
                    onClick={() => onOpenMemory(item.slideId!)}
                  >
                    Reveal Memory
                  </button>
                ) : (
                  <Link href={item.href} className="btn-link-rust-light">
                    Open Record
                  </Link>
                )}
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
