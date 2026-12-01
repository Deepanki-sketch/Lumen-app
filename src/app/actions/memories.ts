'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import {
  PermissionError,
  requireMember,
} from '@/lib/auth/context';
import { createClient } from '@/lib/supabase/server';
import type { ActionResult } from './reflections';

const ConfirmationItem = z.object({
  mention: z.string().trim().min(1).max(120),
  kind: z.enum(['person', 'place', 'date', 'activity']),
  decision: z.enum(['confirmed', 'uncertain', 'unlinked', 'note_only']),
  targetTable: z.enum(['people', 'places']).nullable(),
  targetId: z.string().uuid().nullable(),
  candidateLabel: z.string().max(160).nullable(),
});

const SpokenMemoryInput = z.object({
  note: z.string().trim().min(1).max(4000),
  confirmations: z.array(ConfirmationItem).max(30).default([]),
});

export async function saveSpokenMemory(input: unknown): Promise<ActionResult> {
  const parsed = SpokenMemoryInput.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: 'Please speak or type a few words first. Nothing has been lost.',
    };
  }

  try {
    const ctx = await requireMember();
    const supabase = await createClient();
    const byCaregiver = ctx.role === 'caregiver';

    const { data: moment, error: momentErr } = await supabase
      .from('moments')
      .insert({
        archive_id: ctx.archiveId,
        author_id: ctx.userId,
        note: parsed.data.note,
        status: byCaregiver ? 'verified' : 'pending',
        reviewed_by: null,
      })
      .select('id')
      .single();

    if (momentErr || !moment) {
      return {
        ok: false,
        message: 'We could not save that memory just now. What you wrote is still here.',
      };
    }

    const suggestionsToInsert = parsed.data.confirmations
      .filter((item) => item.decision === 'confirmed' || item.decision === 'uncertain')
      .filter((item) => Boolean(item.targetTable && item.targetId) || item.kind === 'date')
      .map((item) => {
        const suggestionKind =
          item.targetTable === 'places'
            ? 'place_match'
            : item.kind === 'date' && !item.targetId
              ? 'date'
              : 'entity_link';

        return {
          archive_id: ctx.archiveId,
          kind: suggestionKind,
          origin: byCaregiver ? 'rule_based' : 'primary_user',
          subject_table: 'moments',
          subject_id: moment.id,
          target_table: item.targetTable,
          target_id: item.targetId,
          payload: {
            mention: item.mention,
            extractedKind: item.kind,
            uncertain: item.decision === 'uncertain',
            candidateLabel: item.candidateLabel,
          },
          created_by: ctx.userId,
        };
      });

    if (suggestionsToInsert.length > 0) {
      const { error: sugErr } = await supabase
        .from('suggestions')
        .insert(suggestionsToInsert);

      if (sugErr) {
        return {
          ok: false,
          message:
            'Your memory note was saved, though we could not record one of the suggested connections.',
        };
      }
    }

    revalidatePath('/speak');
    revalidatePath('/');
    revalidatePath('/care');

    return {
      ok: true,
      message: byCaregiver
        ? suggestionsToInsert.length > 0
          ? 'Memory saved. Suggested archive links are waiting in the caregiver review queue.'
          : 'Memory saved.'
        : 'Saved as your own recollection. It is now waiting for your caregiver to look over.',
    };
  } catch (e) {
    if (e instanceof PermissionError) {
      return { ok: false, message: e.message };
    }
    return {
      ok: false,
      message: 'Something went wrong while saving. What you wrote is still here.',
    };
  }
}
