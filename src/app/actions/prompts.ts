'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { PermissionError, requireMember } from '@/lib/auth/context';
import { createClient } from '@/lib/supabase/server';
import type { ActionResult } from './reflections';

const DismissInput = z.object({
  promptKey: z.string().trim().min(1).max(120),
});

export async function dismissPrompt(input: unknown): Promise<ActionResult> {
  const parsed = DismissInput.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: 'Invalid prompt key.' };
  }

  try {
    const ctx = await requireMember();
    const supabase = await createClient();
    const { error } = await supabase.from('prompt_dismissals').upsert(
      {
        archive_id: ctx.archiveId,
        user_id: ctx.userId,
        prompt_key: parsed.data.promptKey,
      },
      { onConflict: 'archive_id,user_id,prompt_key' },
    );

    if (error) {
      return { ok: false, message: 'Could not save that choice just now.' };
    }

    revalidatePath('/', 'layout');
    return { ok: true, message: 'Left as it is.' };
  } catch (e) {
    if (e instanceof PermissionError) {
      return { ok: false, message: e.message };
    }
    return { ok: false, message: 'Could not save that choice just now.' };
  }
}
