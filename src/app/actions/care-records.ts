'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { PermissionError, requireCaregiver } from '@/lib/auth/context';
import { createClient } from '@/lib/supabase/server';
import type { ActionResult } from './reflections';

function fail(e: unknown): ActionResult {
  if (e instanceof PermissionError) return { ok: false, message: e.message };
  return { ok: false, message: 'The record could not be saved just now.' };
}

const PrecisionEnum = z.enum(['day', 'month', 'year', 'decade', 'unknown']);
const StatusEnum = z.enum(['verified', 'uncertain', 'imported']);

function parseAliases(raw: string): string[] {
  return raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 20);
}

function normalizeOptionalDate(raw: string | undefined, precision: string): string | null {
  if (precision === 'unknown' || !raw || !raw.trim()) return null;
  const trimmed = raw.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
  if (/^\d{4}-\d{2}$/.test(trimmed)) return `${trimmed}-01`;
  if (/^\d{4}$/.test(trimmed)) return `${trimmed}-01-01`;
  return null;
}

const PersonInput = z.object({
  id: z.string().uuid().optional(),
  displayName: z.string().trim().min(1).max(120),
  aliases: z.string().max(400).default(''),
  relationshipLabel: z.string().trim().max(120).optional().default(''),
  notes: z.string().trim().max(4000).optional().default(''),
  birthDate: z.string().max(20).optional().default(''),
  birthPrecision: PrecisionEnum.default('unknown'),
  status: StatusEnum.default('verified'),
});

export async function savePerson(input: unknown): Promise<ActionResult> {
  const parsed = PersonInput.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: 'Please enter a valid name (1 to 120 characters).' };
  }

  try {
    const ctx = await requireCaregiver();
    const supabase = await createClient();
    const d = parsed.data;
    const birthDate = normalizeOptionalDate(d.birthDate, d.birthPrecision);
    const effectivePrecision = birthDate ? d.birthPrecision : 'unknown';

    const payload = {
      display_name: d.displayName,
      aliases: parseAliases(d.aliases),
      relationship_label: d.relationshipLabel || null,
      notes: d.notes || null,
      birth_date: birthDate,
      birth_precision: effectivePrecision,
      status: d.status,
    };

    if (d.id) {
      const { error } = await supabase
        .from('people')
        .update(payload)
        .eq('id', d.id)
        .eq('archive_id', ctx.archiveId);
      if (error) return { ok: false, message: 'Person record could not be updated.' };
    } else {
      const { error } = await supabase.from('people').insert({
        archive_id: ctx.archiveId,
        created_by: ctx.userId,
        ...payload,
      });
      if (error) return { ok: false, message: 'Person record could not be added.' };
    }

    revalidatePath('/', 'layout');
    revalidatePath('/care', 'layout');
    return { ok: true, message: d.id ? 'Person updated.' : 'Person added to archive.' };
  } catch (e) {
    return fail(e);
  }
}

export async function deletePerson(id: string): Promise<ActionResult> {
  if (!z.string().uuid().safeParse(id).success) {
    return { ok: false, message: 'Invalid person identifier.' };
  }
  try {
    const ctx = await requireCaregiver();
    const supabase = await createClient();
    const { error } = await supabase
      .from('people')
      .delete()
      .eq('id', id)
      .eq('archive_id', ctx.archiveId);
    if (error) return { ok: false, message: 'Person record could not be deleted.' };

    revalidatePath('/', 'layout');
    revalidatePath('/care', 'layout');
    return { ok: true, message: 'Person removed from archive.' };
  } catch (e) {
    return fail(e);
  }
}

const RelationInput = z.object({
  fromPerson: z.string().uuid(),
  toPerson: z.string().uuid(),
  label: z.string().trim().min(1).max(80),
});

export async function addPersonRelation(input: unknown): Promise<ActionResult> {
  const parsed = RelationInput.safeParse(input);
  if (!parsed.success || parsed.data.fromPerson === parsed.data.toPerson) {
    return { ok: false, message: 'Select two different people and enter a relationship label.' };
  }
  try {
    const ctx = await requireCaregiver();
    const supabase = await createClient();
    const { error } = await supabase.from('person_relations').insert({
      archive_id: ctx.archiveId,
      from_person: parsed.data.fromPerson,
      to_person: parsed.data.toPerson,
      label: parsed.data.label,
    });
    if (error) return { ok: false, message: 'Relationship could not be added.' };

    revalidatePath('/', 'layout');
    revalidatePath('/care', 'layout');
    return { ok: true, message: 'Relationship added.' };
  } catch (e) {
    return fail(e);
  }
}

export async function deletePersonRelation(id: string): Promise<ActionResult> {
  if (!z.string().uuid().safeParse(id).success) {
    return { ok: false, message: 'Invalid relationship identifier.' };
  }
  try {
    const ctx = await requireCaregiver();
    const supabase = await createClient();
    const { error } = await supabase
      .from('person_relations')
      .delete()
      .eq('id', id)
      .eq('archive_id', ctx.archiveId);
    if (error) return { ok: false, message: 'Relationship could not be removed.' };
    revalidatePath('/', 'layout');
    revalidatePath('/care', 'layout');
    return { ok: true, message: 'Relationship removed.' };
  } catch (e) {
    return fail(e);
  }
}

const PlaceInput = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(1).max(160),
  aliases: z.string().max(400).default(''),
  description: z.string().trim().max(4000).optional().default(''),
  lat: z.string().optional().default(''),
  lng: z.string().optional().default(''),
  matchRadiusM: z.coerce.number().int().min(20).max(50000).default(300),
  status: StatusEnum.default('verified'),
});

export async function savePlace(input: unknown): Promise<ActionResult> {
  const parsed = PlaceInput.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: 'Please enter a place name and valid coordinates if provided.' };
  }
  const d = parsed.data;
  const latNum = d.lat.trim() ? Number(d.lat.trim()) : null;
  const lngNum = d.lng.trim() ? Number(d.lng.trim()) : null;
  if (
    (latNum !== null && (Number.isNaN(latNum) || latNum < -90 || latNum > 90)) ||
    (lngNum !== null && (Number.isNaN(lngNum) || lngNum < -180 || lngNum > 180))
  ) {
    return { ok: false, message: 'Coordinates must be valid latitude (-90..90) and longitude (-180..180).' };
  }

  try {
    const ctx = await requireCaregiver();
    const supabase = await createClient();
    const payload = {
      name: d.name,
      aliases: parseAliases(d.aliases),
      description: d.description || null,
      lat: latNum,
      lng: lngNum,
      match_radius_m: d.matchRadiusM,
      status: d.status,
    };

    if (d.id) {
      const { error } = await supabase
        .from('places')
        .update(payload)
        .eq('id', d.id)
        .eq('archive_id', ctx.archiveId);
      if (error) return { ok: false, message: 'Place could not be updated.' };
    } else {
      const { error } = await supabase.from('places').insert({
        archive_id: ctx.archiveId,
        created_by: ctx.userId,
        ...payload,
      });
      if (error) return { ok: false, message: 'Place could not be added.' };
    }

    revalidatePath('/', 'layout');
    revalidatePath('/care', 'layout');
    return { ok: true, message: d.id ? 'Place updated.' : 'Place added to archive.' };
  } catch (e) {
    return fail(e);
  }
}

export async function deletePlace(id: string): Promise<ActionResult> {
  if (!z.string().uuid().safeParse(id).success) {
    return { ok: false, message: 'Invalid place identifier.' };
  }
  try {
    const ctx = await requireCaregiver();
    const supabase = await createClient();
    // Detach events/photos referencing this place before deleting to prevent FK failures.
    await supabase.from('events').update({ place_id: null }).eq('place_id', id).eq('archive_id', ctx.archiveId);
    await supabase.from('photos').update({ place_id: null }).eq('place_id', id).eq('archive_id', ctx.archiveId);
    const { error } = await supabase
      .from('places')
      .delete()
      .eq('id', id)
      .eq('archive_id', ctx.archiveId);
    if (error) return { ok: false, message: 'Place could not be deleted.' };

    revalidatePath('/', 'layout');
    revalidatePath('/care', 'layout');
    return { ok: true, message: 'Place removed.' };
  } catch (e) {
    return fail(e);
  }
}

const EventInput = z.object({
  id: z.string().uuid().optional(),
  title: z.string().trim().min(1).max(160),
  description: z.string().trim().max(4000).optional().default(''),
  startsOn: z.string().max(20).optional().default(''),
  startsPrecision: PrecisionEnum.default('unknown'),
  placeId: z.string().optional().default(''),
  status: StatusEnum.default('verified'),
  personIds: z.array(z.string().uuid()).default([]),
});

export async function saveEvent(input: unknown): Promise<ActionResult> {
  const parsed = EventInput.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: 'Please enter a valid event title.' };
  }
  const d = parsed.data;
  const startsOn = normalizeOptionalDate(d.startsOn, d.startsPrecision);
  const effectivePrecision = startsOn ? d.startsPrecision : 'unknown';
  const placeId = z.string().uuid().safeParse(d.placeId).success ? d.placeId : null;

  try {
    const ctx = await requireCaregiver();
    const supabase = await createClient();
    const payload = {
      title: d.title,
      description: d.description || null,
      starts_on: startsOn,
      starts_precision: effectivePrecision,
      place_id: placeId,
      status: d.status,
    };

    let eventId = d.id;
    if (eventId) {
      const { error } = await supabase
        .from('events')
        .update(payload)
        .eq('id', eventId)
        .eq('archive_id', ctx.archiveId);
      if (error) return { ok: false, message: 'Event could not be updated.' };
    } else {
      const { data: created, error } = await supabase
        .from('events')
        .insert({
          archive_id: ctx.archiveId,
          created_by: ctx.userId,
          ...payload,
        })
        .select('id')
        .single();
      if (error || !created) return { ok: false, message: 'Event could not be created.' };
      eventId = created.id;
    }

    await supabase
      .from('event_people')
      .delete()
      .eq('event_id', eventId)
      .eq('archive_id', ctx.archiveId);

    if (d.personIds.length > 0) {
      await supabase.from('event_people').insert(
        d.personIds.map((personId) => ({
          event_id: eventId,
          person_id: personId,
          archive_id: ctx.archiveId,
          status: 'verified',
        })),
      );
    }

    revalidatePath('/', 'layout');
    revalidatePath('/care', 'layout');
    return { ok: true, message: d.id ? 'Event updated.' : 'Event added to timeline.' };
  } catch (e) {
    return fail(e);
  }
}

export async function deleteEvent(id: string): Promise<ActionResult> {
  if (!z.string().uuid().safeParse(id).success) {
    return { ok: false, message: 'Invalid event identifier.' };
  }
  try {
    const ctx = await requireCaregiver();
    const supabase = await createClient();
    await supabase.from('photos').update({ event_id: null }).eq('event_id', id).eq('archive_id', ctx.archiveId);
    const { error } = await supabase
      .from('events')
      .delete()
      .eq('id', id)
      .eq('archive_id', ctx.archiveId);
    if (error) return { ok: false, message: 'Event could not be deleted.' };

    revalidatePath('/', 'layout');
    revalidatePath('/care', 'layout');
    return { ok: true, message: 'Event removed.' };
  } catch (e) {
    return fail(e);
  }
}

const PhotoUpdateInput = z.object({
  id: z.string().uuid(),
  title: z.string().trim().max(160).optional().default(''),
  caption: z.string().trim().max(2000).optional().default(''),
  takenOn: z.string().max(20).optional().default(''),
  takenPrecision: PrecisionEnum.default('unknown'),
  takenBasis: z.enum(['exif', 'caregiver', 'estimated', 'unknown']).default('caregiver'),
  placeId: z.string().optional().default(''),
  eventId: z.string().optional().default(''),
  status: StatusEnum.default('verified'),
  personIds: z.array(z.string().uuid()).default([]),
  cameraMake: z.string().trim().max(120).optional().default(''),
  cameraModel: z.string().trim().max(120).optional().default(''),
  lensModel: z.string().trim().max(120).optional().default(''),
});

export async function updatePhotoMetadata(input: unknown): Promise<ActionResult> {
  const parsed = PhotoUpdateInput.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: 'Please check the photograph metadata fields.' };
  }
  const d = parsed.data;
  const takenOn = normalizeOptionalDate(d.takenOn, d.takenPrecision);
  const effectivePrecision = takenOn ? d.takenPrecision : 'unknown';
  const placeId = z.string().uuid().safeParse(d.placeId).success ? d.placeId : null;
  const eventId = z.string().uuid().safeParse(d.eventId).success ? d.eventId : null;

  try {
    const ctx = await requireCaregiver();
    const supabase = await createClient();

    const { error } = await supabase
      .from('photos')
      .update({
        title: d.title || null,
        caption: d.caption || null,
        taken_on: takenOn,
        taken_precision: effectivePrecision,
        taken_basis: takenOn ? d.takenBasis : 'unknown',
        place_id: placeId,
        event_id: eventId,
        status: d.status,
      })
      .eq('id', d.id)
      .eq('archive_id', ctx.archiveId);

    if (error) return { ok: false, message: 'Photograph details could not be updated.' };

    await supabase
      .from('photo_metadata')
      .update({
        camera_make: d.cameraMake || null,
        camera_model: d.cameraModel || null,
        lens_model: d.lensModel || null,
      })
      .eq('photo_id', d.id)
      .eq('archive_id', ctx.archiveId);

    await supabase
      .from('photo_people')
      .delete()
      .eq('photo_id', d.id)
      .eq('archive_id', ctx.archiveId);

    if (d.personIds.length > 0) {
      await supabase.from('photo_people').insert(
        d.personIds.map((personId) => ({
          photo_id: d.id,
          person_id: personId,
          archive_id: ctx.archiveId,
          status: 'verified',
        })),
      );
    }

    revalidatePath('/', 'layout');
    revalidatePath('/care', 'layout');
    return { ok: true, message: 'Photograph metadata saved.' };
  } catch (e) {
    return fail(e);
  }
}

export async function deletePhoto(id: string): Promise<ActionResult> {
  if (!z.string().uuid().safeParse(id).success) {
    return { ok: false, message: 'Invalid photograph identifier.' };
  }
  try {
    const ctx = await requireCaregiver();
    const supabase = await createClient();

    const { data: photo } = await supabase
      .from('photos')
      .select('id, storage_path')
      .eq('id', id)
      .eq('archive_id', ctx.archiveId)
      .maybeSingle();

    if (!photo) return { ok: false, message: 'Photograph not found.' };

    const thumbPath = `${ctx.archiveId}/thumbs/${photo.id}.jpg`;
    await supabase.storage.from('archive-media').remove([photo.storage_path, thumbPath]);

    const { error } = await supabase
      .from('photos')
      .delete()
      .eq('id', id)
      .eq('archive_id', ctx.archiveId);

    if (error) return { ok: false, message: 'Photograph could not be deleted.' };

    revalidatePath('/', 'layout');
    revalidatePath('/care', 'layout');
    return { ok: true, message: 'Photograph deleted.' };
  } catch (e) {
    return fail(e);
  }
}
