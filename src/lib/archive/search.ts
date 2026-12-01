import type {
  ArchiveGraph,
  EventRow,
  PersonRow,
  PhotoRow,
  PlaceRow,
  ReflectionRow,
} from './connections';

export type SearchResults = {
  query: string;
  people: PersonRow[];
  places: PlaceRow[];
  events: EventRow[];
  photographs: PhotoRow[];
  reflections: Array<{
    reflection: ReflectionRow;
    targetLabel: string;
    targetHref: string;
  }>;
  total: number;
};

function matchesTokens(haystackParts: Array<string | null | undefined>, tokens: string[]): boolean {
  if (tokens.length === 0) return false;
  const combined = haystackParts
    .filter((x): x is string => Boolean(x))
    .join(' ')
    .toLowerCase();
  return tokens.every((t) => combined.includes(t));
}

export function searchArchive(graph: ArchiveGraph, rawQuery: string): SearchResults {
  const query = rawQuery.trim();
  const tokens = query
    .toLowerCase()
    .split(/\s+/)
    .map((t) => t.trim())
    .filter((t) => t.length > 0);

  if (tokens.length === 0) {
    return {
      query: '',
      people: [],
      places: [],
      events: [],
      photographs: [],
      reflections: [],
      total: 0,
    };
  }

  const peopleById = new Map(graph.people.map((p) => [p.id, p]));
  const placesById = new Map(graph.places.map((p) => [p.id, p]));
  const eventsById = new Map(graph.events.map((e) => [e.id, e]));
  const photosById = new Map(graph.photos.map((ph) => [ph.id, ph]));

  const people = graph.people.filter((p) =>
    matchesTokens(
      [p.display_name, ...p.aliases, p.relationship_label, p.notes, p.birth_date],
      tokens,
    ),
  );

  const places = graph.places.filter((pl) =>
    matchesTokens([pl.name, ...pl.aliases, pl.description], tokens),
  );

  const eventPeopleNames = new Map<string, string[]>();
  for (const ep of graph.eventPeople) {
    const person = peopleById.get(ep.person_id);
    if (!person) continue;
    eventPeopleNames.set(ep.event_id, [
      ...(eventPeopleNames.get(ep.event_id) ?? []),
      person.display_name,
      ...person.aliases,
    ]);
  }

  const events = graph.events.filter((ev) => {
    const place = ev.place_id ? placesById.get(ev.place_id) : undefined;
    return matchesTokens(
      [
        ev.title,
        ev.description,
        ev.starts_on,
        place?.name,
        ...(place?.aliases ?? []),
        ...(eventPeopleNames.get(ev.id) ?? []),
      ],
      tokens,
    );
  });

  const photoPeopleNames = new Map<string, string[]>();
  for (const pp of graph.photoPeople) {
    const person = peopleById.get(pp.person_id);
    if (!person) continue;
    photoPeopleNames.set(pp.photo_id, [
      ...(photoPeopleNames.get(pp.photo_id) ?? []),
      person.display_name,
      ...person.aliases,
    ]);
  }

  const photographs = graph.photos.filter((ph) => {
    const ev = ph.event_id ? eventsById.get(ph.event_id) : undefined;
    const placeId = ph.place_id ?? ev?.place_id ?? null;
    const place = placeId ? placesById.get(placeId) : undefined;
    return matchesTokens(
      [
        ph.title,
        ph.caption,
        ph.taken_on,
        ev?.title,
        place?.name,
        ...(place?.aliases ?? []),
        ...(photoPeopleNames.get(ph.id) ?? []),
      ],
      tokens,
    );
  });

  const reflections = graph.reflections
    .filter((r) => r.status !== 'rejected')
    .filter((r) => {
      const person = r.person_id ? peopleById.get(r.person_id) : undefined;
      const place = r.place_id ? placesById.get(r.place_id) : undefined;
      const ev = r.event_id ? eventsById.get(r.event_id) : undefined;
      const ph = r.photo_id ? photosById.get(r.photo_id) : undefined;
      return matchesTokens(
        [
          r.body,
          person?.display_name,
          place?.name,
          ev?.title,
          ph?.title,
        ],
        tokens,
      );
    })
    .map((reflection) => {
      if (reflection.photo_id) {
        const ph = photosById.get(reflection.photo_id);
        return {
          reflection,
          targetLabel: ph?.title ? `Photograph: ${ph.title}` : 'Photograph',
          targetHref: `/photographs/${reflection.photo_id}`,
        };
      }
      if (reflection.person_id) {
        const person = peopleById.get(reflection.person_id);
        return {
          reflection,
          targetLabel: person?.display_name ? `Person: ${person.display_name}` : 'Person',
          targetHref: `/people/${reflection.person_id}`,
        };
      }
      if (reflection.event_id) {
        const ev = eventsById.get(reflection.event_id);
        return {
          reflection,
          targetLabel: ev?.title ? `Event: ${ev.title}` : 'Event',
          targetHref: `/events/${reflection.event_id}`,
        };
      }
      const pl = reflection.place_id ? placesById.get(reflection.place_id) : undefined;
      return {
        reflection,
        targetLabel: pl?.name ? `Place: ${pl.name}` : 'Place',
        targetHref: reflection.place_id ? `/places/${reflection.place_id}` : '/',
      };
    });

  const total =
    people.length +
    places.length +
    events.length +
    photographs.length +
    reflections.length;

  return {
    query,
    people,
    places,
    events,
    photographs,
    reflections,
    total,
  };
}
