import 'server-only';
import type { ArchiveContext } from '@/lib/auth/context';
import { createClient } from '@/lib/supabase/server';

export async function isPromptDismissed(
  ctx: ArchiveContext,
  promptKey: string,
): Promise<boolean> {
  const supabase = await createClient();
  const { data } = await supabase
    .from('prompt_dismissals')
    .select('prompt_key')
    .eq('archive_id', ctx.archiveId)
    .eq('user_id', ctx.userId)
    .eq('prompt_key', promptKey)
    .maybeSingle();

  return Boolean(data);
}
