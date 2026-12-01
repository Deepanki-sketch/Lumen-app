import { describe, expect, it } from 'vitest';
import type { ArchiveGraph } from './connections';
import { searchArchive } from './search';

const graph: ArchiveGraph = {
  archive: { id: 'a1', owner_name: 'Arthur Vance', is_demo: true },
  people: [
    {
      id: 'p1',
      archive_id: 'a1',
      display_name: 'Eleanor Vance',
      aliases: ['Ellie'],
      relationship_label: 'Your wife',
      notes: 'Played cello in Bath.',
      portrait_path: null,
      birth_date: '1948-09-03',
      birth_precision: 'day',
      status: 'verified',
    },
    {
      id: 'p2',
      archive_id: 'a1',
      display_name: 'Tom Vance',
      aliases: [],
      relationship_label: 'Your younger brother',
      notes: 'Wooden-boat builder.',
      portrait_path: null,
      birth_date: '1949-06-18',
      birth_precision: 'day',
      status: 'verified',
    },
  ],
  places: [
    {
      id: 'l1',
      archive_id: 'a1',
      name: 'Rosemullion Cottage, Helford',
      aliases: ['the cottage'],
      description: 'Stone cottage in Cornwall.',
      lat: 50.1045,
      lng: -5.1068,
      match_radius_m: 400,
      status: 'verified',
    },
  ],
  events: [
    {
      id: 'e1',
      archive_id: 'a1',
      title: 'Buying Rosemullion Cottage',
      description: 'Replaced the roof timbers.',
      starts_on: '1988-07-01',
      starts_precision: 'month',
      place_id: 'l1',
      status: 'verified',
    },
  ],
  photos: [
    {
      id: 'ph1',
      archive_id: 'a1',
      storage_path: 'a1/photos/ph1.jpg',
      title: 'Red door in Helford',
      caption: 'Tom standing by the slate steps.',
      event_id: 'e1',
      place_id: 'l1',
      taken_on: '1988-08-01',
      taken_precision: 'month',
      taken_basis: 'caregiver',
      source: 'caregiver',
      status: 'verified',
      width: 1080,
      height: 880,
      created_at: '2026-01-01T00:00:00Z',
    },
  ],
  photoMetadata: [],
  photoPeople: [{ photo_id: 'ph1', person_id: 'p2', status: 'verified' }],
  eventPeople: [{ event_id: 'e1', person_id: 'p2', status: 'verified' }],
  personRelations: [],
  reflections: [
    {
      id: 'r1',
      archive_id: 'a1',
      author_id: 'u1',
      body: 'We painted the door burnt red.',
      audio_path: null,
      photo_id: 'ph1',
      person_id: null,
      event_id: null,
      place_id: null,
      status: 'pending',
      created_at: '2026-01-02T00:00:00Z',
    },
    {
      id: 'r2',
      archive_id: 'a1',
      author_id: 'u1',
      body: 'Burnt red rejected draft.',
      audio_path: null,
      photo_id: 'ph1',
      person_id: null,
      event_id: null,
      place_id: null,
      status: 'rejected',
      created_at: '2026-01-02T00:00:00Z',
    },
  ],
};

describe('searchArchive', () => {
  it('returns empty results for blank queries', () => {
    const res = searchArchive(graph, '   ');
    expect(res.total).toBe(0);
  });

  it('finds connected places, events, and photographs through aliases and links', () => {
    const res = searchArchive(graph, 'the cottage');
    expect(res.places.map((p) => p.id)).toEqual(['l1']);
    expect(res.events.map((e) => e.id)).toEqual(['e1']);
    expect(res.photographs.map((p) => p.id)).toEqual(['ph1']);
  });

  it('finds reflections while hiding rejected entries', () => {
    const res = searchArchive(graph, 'burnt red');
    expect(res.reflections).toHaveLength(1);
    expect(res.reflections[0].reflection.id).toBe('r1');
    expect(res.reflections[0].targetHref).toBe('/photographs/ph1');
  });

  it('matches multi-word queries across connected person and place fields', () => {
    const res = searchArchive(graph, 'Tom Helford');
    expect(res.photographs.map((p) => p.id)).toEqual(['ph1']);
  });
});
