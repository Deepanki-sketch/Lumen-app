'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { PermissionError, requireCaregiver } from '@/lib/auth/context';
import { createClient } from '@/lib/supabase/server';
import type { ActionResult } from './reflections';

function fail(e: unknown): ActionResult {
  if (e instanceof PermissionError) {
    return { ok: false, message: e.message };
  }
  return {
    ok: false,
    message: 'That change could not be saved just now.',
  };
}

const StatusUpdate = z.object({
  id: z.string().uuid(),
  status: z.enum(['verified', 'uncertain', 'rejected']),
});

const EditBody = z.object({
  id: z.string().uuid(),
  body: z.string().trim().min(1).max(4000),
});

const IdInput = z.object({
  id: z.string().uuid(),
});

export async function setReflectionStatus(input: unknown): Promise<ActionResult> {
  const parsed = StatusUpdate.safeParse(input);
  if (!parsed.success) return { ok: false, message: 'Invalid reflection request.' };

  try {
    const ctx = await requireCaregiver();
    const supabase = await createClient();
    const { data, error } = await supabase
      .from('reflections')
      .update({
        status: parsed.data.status,
        reviewed_by: ctx.userId,
        reviewed_at: new Date().toISOString(),
      })
      .eq('id', parsed.data.id)
      .eq('archive_id', ctx.archiveId)
      .select('id');

    if (error || !data?.length) {
      return { ok: false, message: 'That reflection could not be updated.' };
    }

    revalidatePath('/care', 'layout');
    revalidatePath('/', 'layout');

    const labels = {
      verified: 'Marked as verified.',
      uncertain: 'Marked as uncertain.',
      rejected: 'Set aside from the archive view.',
    };
    return { ok: true, message: labels[parsed.data.status] };
  } catch (e) {
    return fail(e);
  }
}

export async function editReflection(input: unknown): Promise<ActionResult> {
  const parsed = EditBody.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: 'Please enter note text between 1 and 4,000 characters.' };
  }

  try {
    const ctx = await requireCaregiver();
    const supabase = await createClient();
    const { data, error } = await supabase
      .from('reflections')
      .update({
        body: parsed.data.body,
        reviewed_by: ctx.userId,
        reviewed_at: new Date().toISOString(),
      })
      .eq('id', parsed.data.id)
      .eq('archive_id', ctx.archiveId)
      .select('id');

    if (error || !data?.length) {
      return { ok: false, message: 'That reflection could not be updated.' };
    }

    revalidatePath('/care', 'layout');
    revalidatePath('/', 'layout');
    return { ok: true, message: 'Reflection updated.' };
  } catch (e) {
    return fail(e);
  }
}

export async function deleteReflection(input: unknown): Promise<ActionResult> {
  const parsed = IdInput.safeParse(input);
  if (!parsed.success) return { ok: false, message: 'Invalid reflection identifier.' };

  try {
    const ctx = await requireCaregiver();
    const supabase = await createClient();
    const { data, error } = await supabase
      .from('reflections')
      .delete()
      .eq('id', parsed.data.id)
      .eq('archive_id', ctx.archiveId)
      .select('id');

    if (error || !data?.length) {
      return { ok: false, message: 'That reflection could not be deleted.' };
    }

    revalidatePath('/care', 'layout');
    revalidatePath('/', 'layout');
    return { ok: true, message: 'Reflection deleted.' };
  } catch (e) {
    return fail(e);
  }
}

export async function setMomentStatus(input: unknown): Promise<ActionResult> {
  const parsed = StatusUpdate.safeParse(input);
  if (!parsed.success) return { ok: false, message: 'Invalid moment request.' };

  try {
    const ctx = await requireCaregiver();
    const supabase = await createClient();
    const { data, error } = await supabase
      .from('moments')
      .update({
        status: parsed.data.status,
        reviewed_by: ctx.userId,
        reviewed_at: new Date().toISOString(),
      })
      .eq('id', parsed.data.id)
      .eq('archive_id', ctx.archiveId)
      .select('id');

    if (error || !data?.length) {
      return { ok: false, message: 'That moment could not be updated.' };
    }

    revalidatePath('/care', 'layout');
    revalidatePath('/', 'layout');
    return {
      ok: true,
      message:
        parsed.data.status === 'verified'
          ? 'Moment approved.'
          : parsed.data.status === 'uncertain'
            ? 'Marked as uncertain.'
            : 'Moment set aside.',
    };
  } catch (e) {
    return fail(e);
  }
}

export async function editMoment(input: unknown): Promise<ActionResult> {
  const parsed = EditBody.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: 'Please enter note text between 1 and 4,000 characters.' };
  }

  try {
    const ctx = await requireCaregiver();
    const supabase = await createClient();
    const { data, error } = await supabase
      .from('moments')
      .update({
        note: parsed.data.body,
        reviewed_by: ctx.userId,
        reviewed_at: new Date().toISOString(),
      })
      .eq('id', parsed.data.id)
      .eq('archive_id', ctx.archiveId)
      .select('id');

    if (error || !data?.length) {
      return { ok: false, message: 'That moment could not be updated.' };
    }

    revalidatePath('/care', 'layout');
    revalidatePath('/', 'layout');
    return { ok: true, message: 'Moment updated.' };
  } catch (e) {
    return fail(e);
  }
}

export async function deleteMoment(input: unknown): Promise<ActionResult> {
  const parsed = IdInput.safeParse(input);
  if (!parsed.success) return { ok: false, message: 'Invalid moment identifier.' };

  try {
    const ctx = await requireCaregiver();
    const supabase = await createClient();

    const { data: existing } = await supabase
      .from('moments')
      .select('id, photo_path, audio_path')
      .eq('id', parsed.data.id)
      .eq('archive_id', ctx.archiveId)
      .maybeSingle();

    if (!existing) {
      return { ok: false, message: 'That moment could not be found.' };
    }

    const files = [existing.photo_path, existing.audio_path].filter(
      (x): x is string => Boolean(x),
    );
    if (files.length > 0) {
      await supabase.storage.from('archive-media').remove(files);
    }

    const { error } = await supabase
      .from('moments')
      .delete()
      .eq('id', parsed.data.id)
      .eq('archive_id', ctx.archiveId);

    if (error) {
      return { ok: false, message: 'That moment could not be deleted.' };
    }

    revalidatePath('/care', 'layout');
    revalidatePath('/', 'layout');
    return { ok: true, message: 'Moment deleted.' };
  } catch (e) {
    return fail(e);
  }
}

const SuggestionDecision = z.object({
  id: z.string().uuid(),
  decision: z.enum(['accepted', 'rejected']),
});

export async function decideSuggestion(input: unknown): Promise<ActionResult> {
  const parsed = SuggestionDecision.safeParse(input);
  if (!parsed.success) return { ok: false, message: 'Invalid suggestion request.' };

  try {
    const ctx = await requireCaregiver();
    const supabase = await createClient();

    const { data: sug, error: fetchErr } = await supabase
      .from('suggestions')
      .select('id, kind, subject_table, subject_id, target_table, target_id, payload')
      .eq('id', parsed.data.id)
      .eq('archive_id', ctx.archiveId)
      .maybeSingle();

    if (fetchErr || !sug) {
      return { ok: false, message: 'That suggestion could not be found.' };
    }

    if (parsed.data.decision === 'accepted') {
      // Apply relational link when subject is a photograph and target is a person or place.
      if (sug.subject_table === 'photos' && sug.subject_id) {
        if (sug.target_table === 'people' && sug.target_id) {
          await supabase.from('photo_people').upsert(
            {
              photo_id: sug.subject_id,
              person_id: sug.target_id,
              archive_id: ctx.archiveId,
              status: 'verified',
            },
            { onConflict: 'photo_id,person_id' },
          );
        } else if (sug.target_table === 'places' && sug.target_id) {
          await supabase
            .from('photos')
            .update({ place_id: sug.target_id })
            .eq('id', sug.subject_id)
            .eq('archive_id', ctx.archiveId);
        }
      }

      // If suggestion is linked to a reflection and points to a target, verify the reflection link if needed.
      if (sug.subject_table === 'moments' && sug.subject_id) {
        if (
          (sug.target_table === 'people' && sug.target_id) ||
          (sug.target_table === 'places' && sug.target_id)
        ) {
          const { data: moment } = await supabase
            .from('moments')
            .select('id, author_id, note')
            .eq('id', sug.subject_id)
            .eq('archive_id', ctx.archiveId)
            .maybeSingle();

          if (moment?.note) {
            await supabase.from('reflections').insert({
              archive_id: ctx.archiveId,
              author_id: moment.author_id,
              body: moment.note,
              person_id: sug.target_table === 'people' ? sug.target_id : null,
              place_id: sug.target_table === 'places' ? sug.target_id : null,
              status: 'verified',
              reviewed_by: ctx.userId,
              reviewed_at: new Date().toISOString(),
            });
          }
        }
      }

      if (sug.kind === 'calendar_event' && sug.payload) {
        const p = sug.payload as Record<string, unknown>;
        const title = typeof p.title === 'string' ? p.title.trim().slice(0, 160) : '';
        const startsOn = typeof p.startsOn === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(p.startsOn) ? p.startsOn : null;
        if (title) {
          await supabase.from('events').insert({
            archive_id: ctx.archiveId,
            title,
            description: typeof p.description === 'string' ? p.description : null,
            starts_on: startsOn,
            starts_precision: startsOn ? 'day' : 'unknown',
            status: 'imported',
            created_by: ctx.userId,
          });
        }
      }

      if (sug.kind === 'contact' && sug.payload) {
        const p = sug.payload as Record<string, unknown>;
        const displayName = typeof p.displayName === 'string' ? p.displayName.trim().slice(0, 120) : '';
        const birthDate = typeof p.birthDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(p.birthDate) ? p.birthDate : null;
        if (displayName) {
          await supabase.from('people').insert({
            archive_id: ctx.archiveId,
            display_name: displayName,
            aliases: Array.isArray(p.aliases) ? p.aliases.map(String) : [],
            relationship_label: null,
            notes: typeof p.notes === 'string' ? p.notes : null,
            birth_date: birthDate,
            birth_precision: birthDate ? 'day' : 'unknown',
            status: 'imported',
            created_by: ctx.userId,
          });
        }
      }
    }

    const { error: updErr } = await supabase
      .from('suggestions')
      .update({
        status: parsed.data.decision,
        decided_by: ctx.userId,
        decided_at: new Date().toISOString(),
      })
      .eq('id', sug.id)
      .eq('archive_id', ctx.archiveId);

    if (updErr) {
      return { ok: false, message: 'Suggestion decision could not be saved.' };
    }

    revalidatePath('/care', 'layout');
    revalidatePath('/', 'layout');
    return {
      ok: true,
      message:
        parsed.data.decision === 'accepted'
          ? 'Suggestion accepted and linked.'
          : 'Suggestion rejected.',
    };
  } catch (e) {
    return fail(e);
  }
}
