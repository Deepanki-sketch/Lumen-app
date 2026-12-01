'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { PermissionError, requireOwner } from '@/lib/auth/context';
import { generateInviteToken, hashInviteToken } from '@/lib/auth/tokens';
import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';
import type { ActionResult } from './reflections';

export type InviteResult =
  | { ok: true; message: string; invitePath?: string }
  | { ok: false; message: string };

function fail(e: unknown): InviteResult {
  if (e instanceof PermissionError) return { ok: false, message: e.message };
  return { ok: false, message: 'Access change could not be saved just now.' };
}

const CreateInviteInput = z.object({
  email: z.string().trim().toLowerCase().email().max(200),
  role: z.enum(['caregiver', 'primary']),
});

export async function createInvitation(input: unknown): Promise<InviteResult> {
  const parsed = CreateInviteInput.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: 'Enter a valid email address and select a role.' };
  }

  try {
    const ctx = await requireOwner();
    const supabase = await createClient();

    if (parsed.data.role === 'primary') {
      const { data: activePrimary } = await supabase
        .from('archive_members')
        .select('user_id')
        .eq('archive_id', ctx.archiveId)
        .eq('role', 'primary')
        .is('revoked_at', null)
        .maybeSingle();

      if (activePrimary) {
        return {
          ok: false,
          message:
            'This archive already has an active primary user. Revoke their current access before inviting another primary user.',
        };
      }
    }

    const token = generateInviteToken();
    const tokenHash = hashInviteToken(token);

    const { error } = await supabase.from('invitations').insert({
      archive_id: ctx.archiveId,
      email: parsed.data.email,
      role: parsed.data.role,
      token_hash: tokenHash,
      invited_by: ctx.userId,
    });

    if (error) {
      return { ok: false, message: 'Invitation could not be created.' };
    }

    revalidatePath('/care/access');
    revalidatePath('/care/activity');

    return {
      ok: true,
      message: `Invitation created for ${parsed.data.email}. Share the one-time link below directly (expires in 7 days).`,
      invitePath: `/invite/${token}`,
    };
  } catch (e) {
    return fail(e);
  }
}

export async function revokeInvitation(id: string): Promise<ActionResult> {
  if (!z.string().uuid().safeParse(id).success) {
    return { ok: false, message: 'Invalid invitation identifier.' };
  }

  try {
    const ctx = await requireOwner();
    const admin = createAdminClient();

    const { data: updated, error } = await admin
      .from('invitations')
      .update({ revoked_at: new Date().toISOString() })
      .eq('id', id)
      .eq('archive_id', ctx.archiveId)
      .is('accepted_at', null)
      .is('revoked_at', null)
      .select('id, email, role')
      .maybeSingle();

    if (error || !updated) {
      return { ok: false, message: 'Invitation could not be revoked.' };
    }

    await admin.from('audit_logs').insert({
      archive_id: ctx.archiveId,
      actor_id: ctx.userId,
      action: 'invite_revoked',
      table_name: 'invitations',
      record_id: updated.id,
      before: null,
      after: { email: updated.email, role: updated.role },
    });

    revalidatePath('/care/access');
    revalidatePath('/care/activity');
    return { ok: true, message: `Invitation for ${updated.email} revoked.` };
  } catch (e) {
    return fail(e);
  }
}

export async function revokeMemberAccess(userId: string): Promise<ActionResult> {
  if (!z.string().uuid().safeParse(userId).success) {
    return { ok: false, message: 'Invalid member identifier.' };
  }

  try {
    const ctx = await requireOwner();
    if (userId === ctx.userId) {
      return { ok: false, message: 'You cannot revoke your own owner access.' };
    }

    const admin = createAdminClient();
    const { data: revoked, error } = await admin
      .from('archive_members')
      .update({ revoked_at: new Date().toISOString() })
      .eq('archive_id', ctx.archiveId)
      .eq('user_id', userId)
      .eq('is_owner', false)
      .is('revoked_at', null)
      .select('user_id, role')
      .maybeSingle();

    if (error || !revoked) {
      return { ok: false, message: 'Member access could not be revoked.' };
    }

    await admin.from('audit_logs').insert({
      archive_id: ctx.archiveId,
      actor_id: ctx.userId,
      action: 'member_revoked',
      table_name: 'archive_members',
      record_id: null,
      before: { user_id: revoked.user_id, role: revoked.role },
      after: { user_id: revoked.user_id, role: revoked.role, revoked: true },
    });

    revalidatePath('/care/access');
    revalidatePath('/care/activity');
    return { ok: true, message: 'Access revoked immediately.' };
  } catch (e) {
    return fail(e);
  }
}
