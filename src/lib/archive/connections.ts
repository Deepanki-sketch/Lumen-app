import { dateSortKey, decadeOf, type DatePrecision, type VerificationStatus } from './format';

export type ArchiveInfo = {
  id: string;
  owner_name: string;
  is_demo: boolean;
};

export type PersonRow = {
  id: string;
  archive_id: string;
  display_name: string;
  aliases: string[];
  relationship_label: string | null;
  notes: string | null;
  portrait_path: string | null;
  birth_date: string | null;
  birth_precision: DatePrecision;
  status: VerificationStatus;
};

export type PlaceRow = {
  id: string;
  archive_id: string;
  name: string;
  aliases: string[];
  description: string | null;
  lat: number | null;
  lng: number | null;
  match_radius_m: number;
  status: VerificationStatus;
};

export type EventRow = {
  id: string;
  archive_id: string;
  title: string;
  description: string | null;
  starts_on: string | null;
  starts_precision: DatePrecision;
  place_id: string | null;
  status: VerificationStatus;
};

export type PhotoRow = {
  id: string;
  archive_id: string;
  storage_path: string;
  title: string | null;
  caption: string | null;
  event_id: string | null;
  place_id: string | null;
  taken_on: string | null;
  taken_precision: DatePrecision;
  taken_basis: 'exif' | 'caregiver' | 'estimated' | 'unknown';
  source: 'caregiver' | 'family_upload' | 'remember_today' | 'import';
  status: VerificationStatus;
  width: number | null;
  height: number | null;
  created_at: string;
};

export type PhotoMetadataRow = {
  photo_id: string;
  archive_id: string;
  capture_at: string | null;
  capture_source: 'exif' | 'caregiver' | 'unknown';
  file_modified_at: string | null;
  uploaded_at: string;
  camera_make: string | null;
  camera_model: string | null;
  lens_model: string | null;
  iso: number | null;
  gps_lat: number | null;
  gps_lng: number | null;
};

export type PhotoPersonRow = {
  photo_id: string;
  person_id: string;
  status: VerificationStatus;
};

export type EventPersonRow = {
  event_id: string;
  person_id: string;
  status: VerificationStatus;
};

export type PersonRelationRow = {
  id: string;
  from_person: string;
  to_person: string;
  label: string;
};

export type ReflectionRow = {
  id: string;
  archive_id: string;
  author_id: string;
  body: string;
  audio_path: string | null;
  photo_id: string | null;
  person_id: string | null;
  event_id: string | null;
  place_id: string | null;
  status: VerificationStatus;
  created_at: string;
};

export type ArchiveGraph = {
  archive: ArchiveInfo;
  people: PersonRow[];
  places: PlaceRow[];
  events: EventRow[];
  photos: PhotoRow[];
  photoMetadata: PhotoMetadataRow[];
  photoPeople: PhotoPersonRow[];
  eventPeople: EventPersonRow[];
  personRelations: PersonRelationRow[];
  reflections: ReflectionRow[];
};

function sortByDateDesc<T>(
  items: T[],
  getDate: (item: T) => { date: string | null; precision: DatePrecision; title: string },
): T[] {
  return [...items].sort((a, b) => {
    const da = getDate(a);
    const db = getDate(b);
    const ka = dateSortKey(da.date, da.precision);
    const kb = dateSortKey(db.date, db.precision);
    if (ka && kb) return ka.localeCompare(kb) || da.title.localeCompare(db.title);
    if (ka) return -1;
    if (kb) return 1;
    return da.title.localeCompare(db.title);
  });
}

export function getPersonConnections(graph: ArchiveGraph, personId: string) {
  const person = graph.people.find((p) => p.id === personId) ?? null;
  if (!person) return null;

  const peopleById = new Map(graph.people.map((p) => [p.id, p]));
  const placesById = new Map(graph.places.map((p) => [p.id, p]));

  const relations = graph.personRelations
    .filter((r) => r.from_person === personId || r.to_person === personId)
    .map((r) => {
      const otherId = r.from_person === personId ? r.to_person : r.from_person;
      const other = peopleById.get(otherId) ?? null;
      return other ? { id: r.id, label: r.label, person: other } : null;
    })
    .filter((x): x is { id: string; label: string; person: PersonRow } => x !== null);

  const photoIds = new Set(
    graph.photoPeople.filter((pp) => pp.person_id === personId).map((pp) => pp.photo_id),
  );
  const photos = sortByDateDesc(
    graph.photos.filter((p) => photoIds.has(p.id)),
    (p) => ({ date: p.taken_on, precision: p.taken_precision, title: p.title ?? '' }),
  );

  const eventIds = new Set(
    graph.eventPeople.filter((ep) => ep.person_id === personId).map((ep) => ep.event_id),
  );
  const events = sortByDateDesc(
    graph.events.filter((e) => eventIds.has(e.id)),
    (e) => ({ date: e.starts_on, precision: e.starts_precision, title: e.title }),
  );

  const placeIds = new Set<string>();
  for (const e of events) {
    if (e.place_id) placeIds.add(e.place_id);
  }
  for (const ph of photos) {
    if (ph.place_id) placeIds.add(ph.place_id);
  }
  const places = [...placeIds]
    .map((id) => placesById.get(id))
    .filter((p): p is PlaceRow => Boolean(p));

  const reflections = graph.reflections.filter(
    (r) => r.person_id === personId && r.status !== 'rejected',
  );

  return { person, relations, photos, events, places, reflections };
}

export function getPlaceConnections(graph: ArchiveGraph, placeId: string) {
  const place = graph.places.find((p) => p.id === placeId) ?? null;
  if (!place) return null;

  const peopleById = new Map(graph.people.map((p) => [p.id, p]));

  const events = sortByDateDesc(
    graph.events.filter((e) => e.place_id === placeId),
    (e) => ({ date: e.starts_on, precision: e.starts_precision, title: e.title }),
  );
  const eventIdSet = new Set(events.map((e) => e.id));

  const photos = sortByDateDesc(
    graph.photos.filter((p) => p.place_id === placeId || (p.event_id && eventIdSet.has(p.event_id))),
    (p) => ({ date: p.taken_on, precision: p.taken_precision, title: p.title ?? '' }),
  );
  const photoIdSet = new Set(photos.map((p) => p.id));

  const personIdSet = new Set<string>();
  for (const ep of graph.eventPeople) {
    if (eventIdSet.has(ep.event_id)) personIdSet.add(ep.person_id);
  }
  for (const pp of graph.photoPeople) {
    if (photoIdSet.has(pp.photo_id)) personIdSet.add(pp.person_id);
  }
  const people = [...personIdSet]
    .map((id) => peopleById.get(id))
    .filter((p): p is PersonRow => Boolean(p));

  const reflections = graph.reflections.filter(
    (r) => r.place_id === placeId && r.status !== 'rejected',
  );

  return { place, events, photos, people, reflections };
}

export function getEventConnections(graph: ArchiveGraph, eventId: string) {
  const event = graph.events.find((e) => e.id === eventId) ?? null;
  if (!event) return null;

  const place = event.place_id
    ? graph.places.find((p) => p.id === event.place_id) ?? null
    : null;
  const peopleById = new Map(graph.people.map((p) => [p.id, p]));
  const people = graph.eventPeople
    .filter((ep) => ep.event_id === eventId)
    .map((ep) => peopleById.get(ep.person_id))
    .filter((p): p is PersonRow => Boolean(p));

  const photos = sortByDateDesc(
    graph.photos.filter((p) => p.event_id === eventId),
    (p) => ({ date: p.taken_on, precision: p.taken_precision, title: p.title ?? '' }),
  );

  const reflections = graph.reflections.filter(
    (r) => r.event_id === eventId && r.status !== 'rejected',
  );

  return { event, place, people, photos, reflections };
}

export function getPhotoConnections(graph: ArchiveGraph, photoId: string) {
  const photo = graph.photos.find((p) => p.id === photoId) ?? null;
  if (!photo) return null;

  const metadata = graph.photoMetadata.find((m) => m.photo_id === photoId) ?? null;
  const event = photo.event_id
    ? graph.events.find((e) => e.id === photo.event_id) ?? null
    : null;
  const directPlace = photo.place_id
    ? graph.places.find((p) => p.id === photo.place_id) ?? null
    : null;
  const place =
    directPlace ??
    (event?.place_id ? graph.places.find((p) => p.id === event.place_id) ?? null : null);

  const peopleById = new Map(graph.people.map((p) => [p.id, p]));
  const taggedPeople = graph.photoPeople
    .filter((pp) => pp.photo_id === photoId)
    .map((pp) => {
      const person = peopleById.get(pp.person_id);
      return person ? { person, linkStatus: pp.status } : null;
    })
    .filter((x): x is { person: PersonRow; linkStatus: VerificationStatus } => x !== null);

  const siblingPhotos = event
    ? graph.photos.filter((p) => p.event_id === event.id && p.id !== photo.id)
    : [];

  const reflections = graph.reflections.filter(
    (r) => r.photo_id === photoId && r.status !== 'rejected',
  );

  return { photo, metadata, event, place, taggedPeople, siblingPhotos, reflections };
}

export type TimelineEntry = {
  kind: 'event' | 'photo';
  id: string;
  title: string;
  date: string | null;
  precision: DatePrecision;
  sortKey: string | null;
  decade: string | null;
  status: VerificationStatus;
  placeId: string | null;
  placeName: string | null;
  people: PersonRow[];
  summary: string | null;
};

export type TimelineFilters = {
  personId?: string;
  placeId?: string;
  kind?: 'all' | 'event' | 'photo';
  decade?: string;
};

export function getTimelineEntries(
  graph: ArchiveGraph,
  filters: TimelineFilters = {},
): TimelineEntry[] {
  const peopleById = new Map(graph.people.map((p) => [p.id, p]));
  const placesById = new Map(graph.places.map((p) => [p.id, p]));
  const eventsById = new Map(graph.events.map((e) => [e.id, e]));

  const eventPeopleMap = new Map<string, PersonRow[]>();
  for (const ep of graph.eventPeople) {
    const person = peopleById.get(ep.person_id);
    if (!person) continue;
    eventPeopleMap.set(ep.event_id, [...(eventPeopleMap.get(ep.event_id) ?? []), person]);
  }

  const photoPeopleMap = new Map<string, PersonRow[]>();
  for (const pp of graph.photoPeople) {
    const person = peopleById.get(pp.person_id);
    if (!person) continue;
    photoPeopleMap.set(pp.photo_id, [...(photoPeopleMap.get(pp.photo_id) ?? []), person]);
  }

  const entries: TimelineEntry[] = [];

  if (!filters.kind || filters.kind === 'all' || filters.kind === 'event') {
    for (const ev of graph.events) {
      const place = ev.place_id ? placesById.get(ev.place_id) ?? null : null;
      entries.push({
        kind: 'event',
        id: ev.id,
        title: ev.title,
        date: ev.starts_on,
        precision: ev.starts_precision,
        sortKey: dateSortKey(ev.starts_on, ev.starts_precision),
        decade: decadeOf(ev.starts_on, ev.starts_precision),
        status: ev.status,
        placeId: ev.place_id,
        placeName: place?.name ?? null,
        people: eventPeopleMap.get(ev.id) ?? [],
        summary: ev.description,
      });
    }
  }

  if (!filters.kind || filters.kind === 'all' || filters.kind === 'photo') {
    for (const ph of graph.photos) {
      const linkedEvent = ph.event_id ? eventsById.get(ph.event_id) ?? null : null;
      const effectivePlaceId = ph.place_id ?? linkedEvent?.place_id ?? null;
      const place = effectivePlaceId ? placesById.get(effectivePlaceId) ?? null : null;
      entries.push({
        kind: 'photo',
        id: ph.id,
        title: ph.title ?? 'Photograph',
        date: ph.taken_on,
        precision: ph.taken_precision,
        sortKey: dateSortKey(ph.taken_on, ph.taken_precision),
        decade: decadeOf(ph.taken_on, ph.taken_precision),
        status: ph.status,
        placeId: effectivePlaceId,
        placeName: place?.name ?? null,
        people: photoPeopleMap.get(ph.id) ?? [],
        summary: ph.caption,
      });
    }
  }

  const filtered = entries.filter((entry) => {
    if (filters.personId && !entry.people.some((p) => p.id === filters.personId)) {
      return false;
    }
    if (filters.placeId && entry.placeId !== filters.placeId) {
      return false;
    }
    if (filters.decade && filters.decade !== 'all') {
      if (filters.decade === 'unknown') {
        if (entry.sortKey !== null) return false;
      } else if (entry.decade !== filters.decade) {
        return false;
      }
    }
    return true;
  });

  return filtered.sort((a, b) => {
    if (a.sortKey && b.sortKey) {
      return a.sortKey.localeCompare(b.sortKey) || a.kind.localeCompare(b.kind) || a.title.localeCompare(b.title);
    }
    if (a.sortKey) return -1;
    if (b.sortKey) return 1;
    return a.title.localeCompare(b.title);
  });
}

export function listAvailableDecades(graph: ArchiveGraph): string[] {
  const set = new Set<string>();
  let hasUnknown = false;

  for (const ev of graph.events) {
    const dec = decadeOf(ev.starts_on, ev.starts_precision);
    if (dec) set.add(dec);
    else hasUnknown = true;
  }
  for (const ph of graph.photos) {
    const dec = decadeOf(ph.taken_on, ph.taken_precision);
    if (dec) set.add(dec);
    else hasUnknown = true;
  }

  const ordered = [...set].sort();
  if (hasUnknown) ordered.push('unknown');
  return ordered;
}
