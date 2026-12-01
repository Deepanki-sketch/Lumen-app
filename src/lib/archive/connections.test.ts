import { describe, expect, it } from 'vitest';
import {
  getEventConnections,
  getPersonConnections,
  getPhotoConnections,
  getPlaceConnections,
  getTimelineEntries,
  type ArchiveGraph,
} from './connections';

const fixture: ArchiveGraph = {
  archive: { id: 'a1', owner_name: 'Arthur Vance', is_demo: true },
  people: [
    {
      id: 'p1',
      archive_id: 'a1',
      display_name: 'Eleanor Vance',
      aliases: ['Ellie'],
      relationship_label: 'Your wife',
      notes: null,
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
      relationship_label: 'Your brother',
      notes: null,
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
      name: 'Rosemullion Cottage',
      aliases: ['the cottage'],
      description: 'Cottage on the estuary',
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
      description: null,
      starts_on: '1988-07-01',
      starts_precision: 'month',
      place_id: 'l1',
      status: 'verified',
    },
    {
      id: 'e2',
      archive_id: 'a1',
      title: 'Undated tea on the terrace',
      description: null,
      starts_on: null,
      starts_precision: 'unknown',
      place_id: null,
      status: 'uncertain',
    },
  ],
  photos: [
    {
      id: 'ph1',
      archive_id: 'a1',
      storage_path: 'a1/photos/ph1.jpg',
      title: 'Red door at the cottage',
      caption: 'Tom on the steps',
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
  eventPeople: [
    { event_id: 'e1', person_id: 'p1', status: 'verified' },
    { event_id: 'e1', person_id: 'p2', status: 'verified' },
  ],
  personRelations: [{ id: 'r1', from_person: 'p1', to_person: 'p2', label: 'Sister-in-law' }],
  reflections: [
    {
      id: 'ref1',
      archive_id: 'a1',
      author_id: 'u1',
      body: 'Painted the door burnt red.',
      audio_path: null,
      photo_id: 'ph1',
      person_id: null,
      event_id: null,
      place_id: null,
      status: 'pending',
      created_at: '2026-01-02T00:00:00Z',
    },
    {
      id: 'ref2',
      archive_id: 'a1',
      author_id: 'u1',
      body: 'Rejected draft note.',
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

describe('archive connections graph helpers', () => {
  it('resolves connected places, events, photos, and relations for a person', () => {
    const res = getPersonConnections(fixture, 'p2')!;
    expect(res.person.display_name).toBe('Tom Vance');
    expect(res.places.map((p) => p.id)).toEqual(['l1']);
    expect(res.photos.map((p) => p.id)).toEqual(['ph1']);
    expect(res.events.map((e) => e.id)).toEqual(['e1']);
    expect(res.relations[0].person.id).toBe('p1');
  });

  it('filters out rejected reflections from photo connections', () => {
    const res = getPhotoConnections(fixture, 'ph1')!;
    expect(res.reflections.map((r) => r.id)).toEqual(['ref1']);
    expect(res.event?.id).toBe('e1');
    expect(res.place?.id).toBe('l1');
  });

  it('connects place and event entities reciprocally', () => {
    const placeRes = getPlaceConnections(fixture, 'l1')!;
    expect(placeRes.people.map((p) => p.id).sort()).toEqual(['p1', 'p2']);

    const eventRes = getEventConnections(fixture, 'e1')!;
    expect(eventRes.photos.map((p) => p.id)).toEqual(['ph1']);
  });

  it('builds and filters timeline entries with dated items before unknown dates', () => {
    const all = getTimelineEntries(fixture);
    expect(all.map((e) => e.id)).toEqual(['e1', 'ph1', 'e2']);

    const filteredByPerson = getTimelineEntries(fixture, { personId: 'p1' });
    expect(filteredByPerson.map((e) => e.id)).toEqual(['e1']);

    const unknownOnly = getTimelineEntries(fixture, { decade: 'unknown' });
    expect(unknownOnly.map((e) => e.id)).toEqual(['e2']);
  });
});
