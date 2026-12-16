'use client';

import Link from 'next/link';
import { useRef, useState } from 'react';
import type { VerificationStatus } from '@/lib/archive/format';
import { ReplayIntroButton } from './HomeIntro';
import { MemoryConstellation, type ConstellationPerson } from './MemoryConstellation';
import { MemoryDrawer, type StorySlide } from './MemoryDrawer';
import { useMotionPaused } from './MotionControl';
import { PhotoImage } from './PhotoImage';
import { StatusTag } from './StatusTag';
import { TimelineRibbon, type RibbonItem } from './TimelineRibbon';

export type HeroPlateData = {
  id: string;
  title: string;
  meta: string;
  subtitle: string;
  width: number | null;
  height: number | null;
  href: string;
  slideId: string;
};

export type RevisitedStackItem = {
  id: string;
  photoId: string;
  photoWidth: number | null;
  photoHeight: number | null;
  title: string;
  kicker: string;
  href: string;
  slideId: string;
};

export function HomeShowcaseClient({
  ownerFirstName,
  todayLabel,
  summaryText,
  pendingReflections,
  canReviewCaregiver,
  leadPlate,
  secondaryPlate,
  revisitedLead,
  revisitedQuote,
  revisitedStack,
  people,
  ribbonItems,
  decades,
  slides,
  promptSlot,
}: {
  ownerFirstName: string;
  todayLabel: string;
  summaryText: string;
  pendingReflections: number;
  canReviewCaregiver: boolean;
  leadPlate: HeroPlateData | null;
  secondaryPlate: HeroPlateData | null;
  revisitedLead: {
    photoId: string;
    width: number | null;
    height: number | null;
    kicker: string;
    title: string;
    status: VerificationStatus;
    href: string;
    slideId: string;
  } | null;
  revisitedQuote: string | null;
  revisitedStack: RevisitedStackItem[];
  people: ConstellationPerson[];
  ribbonItems: RibbonItem[];
  decades: string[];
  slides: StorySlide[];
  promptSlot: React.ReactNode;
}) {
  const motionPaused = useMotionPaused();
  const heroRef = useRef<HTMLElement | null>(null);
  const [spot, setSpot] = useState({ x: '55%', y: '42%' });
  const [activeSlideId, setActiveSlideId] = useState<string | null>(null);

  const activeSlide =
    activeSlideId ? slides.find((s) => s.id === activeSlideId) ?? null : null;

  function handleTiltMove(e: React.PointerEvent<HTMLDivElement>) {
    if (motionPaused) return;
    const plate = e.currentTarget;
    const rect = plate.getBoundingClientRect();
    const rx = ((e.clientY - rect.top) / rect.height - 0.5) * -7;
    const ry = ((e.clientX - rect.left) / rect.width - 0.5) * 7;
    plate.style.transform = `rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
  }

  function handleTiltLeave(e: React.PointerEvent<HTMLDivElement>) {
    e.currentTarget.style.transform = '';
  }

  return (
    <>
      <section
        id="home-stage"
        ref={heroRef}
        className="spotlight-surface band-obsidian hero-stage"
        style={
          {
            '--spot-x': spot.x,
            '--spot-y': spot.y,
          } as React.CSSProperties
        }
        onPointerMove={(e) => {
          if (motionPaused || !heroRef.current) return;
          const rect = heroRef.current.getBoundingClientRect();
          const x = ((e.clientX - rect.left) / rect.width) * 100;
          const y = ((e.clientY - rect.top) / rect.height) * 100;
          setSpot({ x: `${x.toFixed(1)}%`, y: `${y.toFixed(1)}%` });
        }}
        aria-labelledby="home-heading"
      >
        <div className="band-inner hero-grid">
          <div className="hero-copy-col">
            <p className="archival-kicker archival-kicker-amber">{todayLabel}</p>
            <h1 id="home-heading" className="hero-heading">
              Welcome, {ownerFirstName}.
            </h1>
            <p className="hero-summary">{summaryText}</p>

            <div className="hero-actions">
              {leadPlate ? (
                <button
                  type="button"
                  className="btn shimmer-btn btn-alabaster"
                  onClick={() => setActiveSlideId(leadPlate.slideId)}
                >
                  Explore Featured Photograph
                </button>
              ) : (
                <Link href="/photographs" className="btn shimmer-btn btn-alabaster">
                  Browse Photographs
                </Link>
              )}

              <Link href="/timeline" className="btn btn-on-dark">
                Walk the Timeline
              </Link>
            </div>

            <div className="hero-secondary-actions">
              <Link href="/today" className="hero-text-link">
                Remember today
              </Link>
              <Link href="/stories" className="hero-text-link">
                Open stories album
              </Link>
              <ReplayIntroButton className="hero-text-btn" label="Replay introduction" />
            </div>

            {pendingReflections > 0 && (
              <p className="hero-pending-note">
                <StatusTag status="pending" />{' '}
                <span>
                  {pendingReflections}{' '}
                  {pendingReflections === 1 ? 'personal note is' : 'personal notes are'} waiting for caregiver review.
                </span>
                {canReviewCaregiver && (
                  <>
                    {' '}
                    <Link href="/care/review" className="btn-link-rust-light">
                      Open review queue
                    </Link>
                  </>
                )}
              </p>
            )}
          </div>

          {leadPlate && (
            <div className="hero-plates-col">
              <div className="tilt-stage hero-plates-grid">
                <div
                  className="tilt-plate plate-card hero-plate-primary"
                  onPointerMove={handleTiltMove}
                  onPointerLeave={handleTiltLeave}
                >
                  <div className="hero-plate-media-wrap">
                    <PhotoImage
                      photoId={leadPlate.id}
                      alt={leadPlate.title}
                      width={leadPlate.width}
                      height={leadPlate.height}
                      variant="full"
                      className="parallax-photo hero-plate-media"
                    />
                    <div className="plate-reveal-caption hero-plate-overlay">
                      <p className="archival-kicker archival-kicker-amber">{leadPlate.meta}</p>
                      <p className="hero-plate-overlay-title">{leadPlate.title}</p>
                    </div>
                  </div>

                  <div className="hero-plate-bar">
                    <span>{leadPlate.subtitle}</span>
                    <button
                      type="button"
                      className="btn-link-amber"
                      onClick={() => setActiveSlideId(leadPlate.slideId)}
                    >
                      Open Story
                    </button>
                  </div>
                </div>

                {secondaryPlate && (
                  <div
                    className="tilt-plate plate-card hero-plate-secondary"
                    onPointerMove={handleTiltMove}
                    onPointerLeave={handleTiltLeave}
                  >
                    <div className="hero-plate-secondary-media-wrap">
                      <PhotoImage
                        photoId={secondaryPlate.id}
                        alt={secondaryPlate.title}
                        width={secondaryPlate.width}
                        height={secondaryPlate.height}
                        variant="thumb"
                        className="hero-plate-media"
                      />
                      <div className="plate-reveal-caption hero-plate-overlay">
                        <p className="archival-kicker archival-kicker-amber">{secondaryPlate.meta}</p>
                        <p className="hero-plate-overlay-title-sm">{secondaryPlate.title}</p>
                      </div>
                    </div>
                    <div className="hero-plate-secondary-foot">
                      <button
                        type="button"
                        className="btn-link-amber"
                        onClick={() => setActiveSlideId(secondaryPlate.slideId)}
                      >
                        Open Note
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </section>

      <section id="revisited-spread" className="scroll-band band-alabaster" aria-labelledby="revisited-heading">
        <div className="band-inner">
          {promptSlot}

          <div className="section-heading-row band-header-rule">
            <div>
              <p className="archival-kicker archival-kicker-rust">Quietly Held</p>
              <h2 id="revisited-heading" className="band-title">
                Photographs &amp; Marginalia
              </h2>
            </div>
            <div className="band-header-aside">
              <p className="secondary">
                Select any photograph or note to open its story, verification label, and connected family.
              </p>
              <Link href="/photographs" className="btn">
                All photographs
              </Link>
            </div>
          </div>

          <div className="revisited-grid">
            {revisitedLead && (
              <div className="revisited-feature-col tilt-stage">
                <div
                  className="tilt-plate revisited-feature-card"
                  onPointerMove={handleTiltMove}
                  onPointerLeave={handleTiltLeave}
                >
                  <Link href={revisitedLead.href} className="revisited-feature-img-wrap">
                    <PhotoImage
                      photoId={revisitedLead.photoId}
                      alt={revisitedLead.title}
                      width={revisitedLead.width}
                      height={revisitedLead.height}
                      variant="full"
                      className="revisited-feature-img"
                    />
                  </Link>
                  <div className="revisited-feature-foot">
                    <div>
                      <div className="plate-head">
                        <p className="archival-kicker archival-kicker-sage">{revisitedLead.kicker}</p>
                        <StatusTag status={revisitedLead.status} />
                      </div>
                      <h3 className="revisited-feature-title">
                        <Link href={revisitedLead.href}>{revisitedLead.title}</Link>
                      </h3>
                    </div>
                    <button
                      type="button"
                      className="btn btn-dark"
                      onClick={() => setActiveSlideId(revisitedLead.slideId)}
                    >
                      Read Memory
                    </button>
                  </div>
                </div>
              </div>
            )}

            <div className="revisited-marginalia-col">
              {revisitedQuote && (
                <blockquote className="marginalia-quote">
                  {revisitedQuote}
                </blockquote>
              )}

              <div className="marginalia-stack">
                {revisitedStack.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className="marginalia-row"
                    onClick={() => setActiveSlideId(item.slideId)}
                  >
                    <div className="marginalia-row-left">
                      <PhotoImage
                        photoId={item.photoId}
                        alt={item.title}
                        width={item.photoWidth}
                        height={item.photoHeight}
                        variant="thumb"
                        className="marginalia-thumb"
                      />
                      <div>
                        <p className="archival-kicker archival-kicker-rust">{item.kicker}</p>
                        <p className="marginalia-row-title">{item.title}</p>
                      </div>
                    </div>
                    <span className="marginalia-open-label">Open</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <MemoryConstellation
        people={people}
        onOpenMemory={(id) => setActiveSlideId(id)}
      />

      <TimelineRibbon
        items={ribbonItems}
        decades={decades}
        onOpenMemory={(id) => setActiveSlideId(id)}
      />

      <MemoryDrawer
        slide={activeSlide}
        onSelect={(id) => setActiveSlideId(id)}
        onClose={() => setActiveSlideId(null)}
      />
    </>
  );
}
