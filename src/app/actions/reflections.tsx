
'use server';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import {
  PermissionError,
  requireCaregiver,
  requireMember,
} from '@/lib/auth/context';

export type ActionResult =
  | { ok: true; message: string }
  | { ok: false; message: string };

const COLUMN = {
  photo: 'photo_id',
  person: 'person_id',
  event: 'event_id',
  place: 'place_id',
} as const;

const SubmitInput = z.object({
  target: z.object({
    kind: z.enum(['photo', 'person', 'event', 'place']),
    id: z.string().uuid(),
  }),
  body: z.string().trim().min(1).max(4000),
  links: z.array(z.object({
    mention: z.string().max(120),
    targetTable: z.enum(['people', 'places', 'events']),
    targetId: z.string().uuid(),
    unsure: z.boolean(),
  })).max(20).default([]),
});

function denied(e: unknown): ActionResult {
  if (e instanceof PermissionError) {
    return { ok: false, message: e.message };
  }

  return {
    ok: false,
    message: 'Something went wrong. What you wrote is still here, so you can try again.',
  };
}

export async function submitReflection(
  input: unknown,
): Promise<ActionResult> {
  const parsed = SubmitInput.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      message: 'Please add a few words first. Nothing has been lost.',
    };
  }

  const { target, body, links } = parsed.data;

  try {
    const ctx = await requireMember();
    const supabase = await createClient();
    const byCaregiver = ctx.role === 'caregiver';

    const { data: row, error } = await supabase
      .from('reflections')
      .insert({
        archive_id: ctx.archiveId,
        author_id: ctx.userId,
        body,
        [COLUMN[target.kind]]: target.id,
        status: byCaregiver ? 'verified' : 'pending',
      })
      .select('id')
      .single();

    if (error || !row) {
      return {
        ok: false,
        message: 'We could not save that just now. What you wrote is still here.',
      };
    }

    if (links.length) {
      await supabase.from('suggestions').insert(
        links.map((l) => ({
          archive_id: ctx.archiveId,
          kind: 'entity_link',
          origin: byCaregiver ? 'rule_based' : 'primary_user',
          subject_table: 'reflections',
          subject_id: row.id,
          target_table: l.targetTable,
          target_id: l.targetId,
          payload: { mention: l.mention, unsure: l.unsure },
          created_by: ctx.userId,
        })),
      );
    }

    revalidatePath('/', 'layout');

    return {
      ok: true,
      message: byCaregiver
        ? 'Saved.'
        : 'Saved as your own memory. It is now waiting for your caregiver to look over.',
    };
  } catch (e) {
    return denied(e);
  }
}

const ReviewInput = z.object({
  id: z.string().uuid(),
  decision: z.enum(['verified', 'rejected']),
});

export async function reviewReflection(
  input: unknown,
): Promise<ActionResult> {
  const parsed = ReviewInput.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      message: 'That request was not valid.',
    };
  }

  try {
    const ctx = await requireCaregiver();
    const supabase = await createClient();

    const { data, error } = await supabase
      .from('reflections')
      .update({
        status: parsed.data.decision,
        reviewed_by: ctx.userId,
        reviewed_at: new Date().toISOString(),
      })
      .eq('id', parsed.data.id)
      .eq('archive_id', ctx.archiveId)
      .select('id');

    if (error || !data?.length) {
      return {
        ok: false,
        message: 'That memory could not be updated.',
      };
    }

    revalidatePath('/care', 'layout');

    return {
      ok: true,
      message: parsed.data.decision === 'verified'
        ? 'Approved.'
        : 'Set aside.',
    };
  } catch (e) {
    return denied(e);
  }
}
