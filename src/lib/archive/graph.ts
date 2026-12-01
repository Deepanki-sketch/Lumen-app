import 'server-only';
import { cache } from 'react';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { getContext, type ArchiveContext } from '@/lib/auth/context';
import type {
  ArchiveGraph,
  ArchiveInfo,
  EventPersonRow,
  EventRow,
  PersonRelationRow,
  PersonRow,
  PhotoMetadataRow,
  PhotoPersonRow,
  PhotoRow,
  PlaceRow,
  ReflectionRow,
} from './connections';

const PAGE_SIZE = 1000;

async function fetchAllRows<T>(
  fetchPage: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>,
): Promise<T[]> {
  const rows: T[] = [];
  for (let from = 0; ; from += PAGE_SIZE) {
    const to = from + PAGE_SIZE - 1;
    const { data, error } = await fetchPage(from, to);
    if (error) {
      throw new Error(error.message);
    }
    if (!data || data.length === 0) break;
    rows.push(...data);
    if (data.length < PAGE_SIZE) break;
  }
  return rows;
}

const fetchGraphForContext = cache(async (
  archiveId: string,
): Promise<ArchiveGraph | null> => {
  const supabase = await createClient();

  const { data: archive, error: archiveError } = await supabase
    .from('archives')
    .select('id, owner_name, is_demo')
    .eq('id', archiveId)
    .maybeSingle();

  if (archiveError || !archive) return null;

  const [
    people,
    places,
    events,
    photos,
    photoMetadata,
    photoPeople,
    eventPeople,
    personRelations,
    reflections,
  ] = await Promise.all([
    fetchAllRows<PersonRow>((from, to) =>
      supabase
        .from('people')
        .select('id, archive_id, display_name, aliases, relationship_label, notes, portrait_path, birth_date, birth_precision, status')
        .eq('archive_id', archiveId)
        .order('display_name')
        .range(from, to),
    ),
    fetchAllRows<PlaceRow>((from, to) =>
      supabase
        .from('places')
        .select('id, archive_id, name, aliases, description, lat, lng, match_radius_m, status')
        .eq('archive_id', archiveId)
        .order('name')
        .range(from, to),
    ),
    fetchAllRows<EventRow>((from, to) =>
      supabase
        .from('events')
        .select('id, archive_id, title, description, starts_on, starts_precision, place_id, status')
        .eq('archive_id', archiveId)
        .order('starts_on', { ascending: true, nullsFirst: false })
        .range(from, to),
    ),
    fetchAllRows<PhotoRow>((from, to) =>
      supabase
        .from('photos')
        .select('id, archive_id, storage_path, title, caption, event_id, place_id, taken_on, taken_precision, taken_basis, source, status, width, height, created_at')
        .eq('archive_id', archiveId)
        .order('taken_on', { ascending: true, nullsFirst: false })
        .range(from, to),
    ),
    fetchAllRows<PhotoMetadataRow>((from, to) =>
      supabase
        .from('photo_metadata')
        .select('photo_id, archive_id, capture_at, capture_source, file_modified_at, uploaded_at, camera_make, camera_model, lens_model, iso, gps_lat, gps_lng')
        .eq('archive_id', archiveId)
        .range(from, to),
    ),
    fetchAllRows<PhotoPersonRow>((from, to) =>
      supabase
        .from('photo_people')
        .select('photo_id, person_id, status')
        .eq('archive_id', archiveId)
        .range(from, to),
    ),
    fetchAllRows<EventPersonRow>((from, to) =>
      supabase
        .from('event_people')
        .select('event_id, person_id, status')
        .eq('archive_id', archiveId)
        .range(from, to),
    ),
    fetchAllRows<PersonRelationRow>((from, to) =>
      supabase
        .from('person_relations')
        .select('id, from_person, to_person, label')
        .eq('archive_id', archiveId)
        .range(from, to),
    ),
    fetchAllRows<ReflectionRow>((from, to) =>
      supabase
        .from('reflections')
        .select('id, archive_id, author_id, body, audio_path, photo_id, person_id, event_id, place_id, status, created_at')
        .eq('archive_id', archiveId)
        .neq('status', 'rejected')
        .order('created_at', { ascending: false })
        .range(from, to),
    ),
  ]);

  return {
    archive: archive as ArchiveInfo,
    people,
    places,
    events,
    photos,
    photoMetadata,
    photoPeople,
    eventPeople,
    personRelations,
    reflections,
  };
});

export async function loadGraph(): Promise<{ ctx: ArchiveContext; graph: ArchiveGraph } | null> {
  const ctx = await getContext();
  if (!ctx) return null;
  const graph = await fetchGraphForContext(ctx.archiveId);
  if (!graph) return null;
  return { ctx, graph };
}

export async function requireGraph(): Promise<{ ctx: ArchiveContext; graph: ArchiveGraph }> {
  const ctx = await getContext();
  if (!ctx) redirect('/sign-in');
  const graph = await fetchGraphForContext(ctx.archiveId);
  if (!graph) {
    throw new Error('Archive could not be loaded.');
  }
  return { ctx, graph };
}
