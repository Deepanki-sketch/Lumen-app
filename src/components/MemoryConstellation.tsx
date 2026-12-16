'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Monogram } from './Monogram';
import { PhotoImage } from './PhotoImage';

export type ConstellationPerson = {
  id: string;
  name: string;
  firstName: string;
  subtitle: string;
  yearsLabel: string;
  note: string;
  portraitPhotoId: string | null;
  portraitWidth: number | null;
  portraitHeight: number | null;
  threads: string[];
  primarySlideId: string | null;
};

export function MemoryConstellation({
  people,
  onOpenMemory,
}: {
  people: ConstellationPerson[];
  onOpenMemory: (slideId: string) => void;
}) {
  const [selectedId, setSelectedId] = useState<string>(people[0]?.id ?? '');

  if (people.length === 0) return null;

  const active = people.find((p) => p.id === selectedId) ?? people[0];
  const node1 = active.threads[0] ?? 'Archive story';
  const node2 = active.threads[1] ?? 'Family connection';
  const node3 = active.threads[2] ?? 'Saved moments';

  return (
    <section id="people-threads" className="scroll-band band-parchment" aria-labelledby="constellation-heading">
      <div className="band-inner">
        <div className="section-heading-row band-header-rule">
          <div>
            <p className="archival-kicker archival-kicker-sage">Connected Archive</p>
            <h2 id="constellation-heading" className="band-title">
              People Close to You
            </h2>
          </div>
          <div className="band-header-aside">
            <p className="secondary">
              Choose a familiar person to trace the connections linking them to places, events, and photographs.
            </p>
            <Link href="/people" className="btn">
              See all people
            </Link>
          </div>
        </div>

        <div className="constellation-grid">
          <div className="constellation-selector" role="list" aria-label="Select a person">
            {people.map((person) => {
              const isSelected = person.id === active.id;
              return (
                <button
                  key={person.id}
                  type="button"
                  className={`person-thread-btn${isSelected ? ' is-selected' : ''}`}
                  aria-pressed={isSelected}
                  onClick={() => setSelectedId(person.id)}
                >
                  {person.portraitPhotoId ? (
                    <PhotoImage
                      photoId={person.portraitPhotoId}
                      alt={person.name}
                      width={person.portraitWidth}
                      height={person.portraitHeight}
                      variant="thumb"
                      className="constellation-avatar"
                    />
                  ) : (
                    <Monogram name={person.name} />
                  )}

                  <span className="constellation-btn-text">
                    <span className="constellation-person-name">{person.name}</span>
                    <span className="constellation-person-sub">{person.subtitle}</span>
                  </span>

                  {isSelected && (
                    <span className="constellation-active-tag">Selected</span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="constellation-stage">
            <div className="constellation-stage-head">
              <div>
                <p className="archival-kicker archival-kicker-amber">Memory Constellation</p>
                <h3 className="constellation-stage-name">{active.name}</h3>
              </div>
              <span className="constellation-years">{active.yearsLabel}</span>
            </div>

            <svg
              key={active.id}
              viewBox="0 0 600 170"
              className="constellation-svg"
              role="img"
              aria-label={`Connection threads from ${active.name} to ${node1}, ${node2}, and ${node3}`}
            >
              <path
                d="M 80 85 C 190 25, 310 25, 415 42"
                fill="none"
                stroke="rgba(245,241,232,0.14)"
                strokeWidth="2"
              />
              <path
                d="M 80 85 C 190 85, 310 85, 415 85"
                fill="none"
                stroke="rgba(245,241,232,0.14)"
                strokeWidth="2"
              />
              <path
                d="M 80 85 C 190 145, 310 145, 415 128"
                fill="none"
                stroke="rgba(245,241,232,0.14)"
                strokeWidth="2"
              />

              <path
                className="thread-path is-active"
                d="M 80 85 C 190 25, 310 25, 415 42"
                fill="none"
                stroke="#D4A359"
                strokeWidth="2.5"
              />
              <path
                className="thread-path is-active"
                d="M 80 85 C 190 85, 310 85, 415 85"
                fill="none"
                stroke="#E58A73"
                strokeWidth="2.5"
              />
              <path
                className="thread-path is-active"
                d="M 80 85 C 190 145, 310 145, 415 128"
                fill="none"
                stroke="#8FB096"
                strokeWidth="2.5"
              />

              <circle cx="80" cy="85" r="10" fill="#D4A359" />
              <text
                x="80"
                y="115"
                textAnchor="middle"
                fill="#F5F1E8"
                fontSize="13"
              >
                {active.firstName}
              </text>

              <circle cx="415" cy="42" r="6" fill="#D4A359" />
              <text x="430" y="47" fill="#F5F1E8" fontSize="13">
                {node1}
              </text>

              <circle cx="415" cy="85" r="6" fill="#E58A73" />
              <text x="430" y="90" fill="#F5F1E8" fontSize="13">
                {node2}
              </text>

              <circle cx="415" cy="128" r="6" fill="#8FB096" />
              <text x="430" y="133" fill="#F5F1E8" fontSize="13">
                {node3}
              </text>
            </svg>

            <p className="constellation-note">{active.note}</p>

            <div className="constellation-actions">
              {active.primarySlideId && (
                <button
                  type="button"
                  className="btn shimmer-btn btn-rust"
                  onClick={() => onOpenMemory(active.primarySlideId!)}
                >
                  Open Connected Memory
                </button>
              )}
              <Link href={`/people/${active.id}`} className="btn btn-on-dark">
                Open {active.firstName}&apos;s Profile
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
