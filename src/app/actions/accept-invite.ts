'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';
import { hashInviteToken, isInvitationUsable } from '@/lib/auth/tokens';
import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';

export type AcceptInviteState = {
  error?: string;
  doneMessage?: string;
};

const AcceptInput = z.object({
  token: z.string().min(10).max(200),
  password: z.string().min(10).max(200).optional(),
});

export async function acceptInvitation(
  _prev: AcceptInviteState,
  formData: FormData,
): Promise<AcceptInviteState> {
  const rawToken = String(formData.get('token') ?? '').trim();
  const rawPassword = formData.get('password');
  const password = typeof rawPassword === 'string' && rawPassword.length > 0 ? rawPassword : undefined;

  const parsed = AcceptInput.safeParse({ token: rawToken, password });
  if (!parsed.success) {
    return { error: 'Please choose a password of at least 10 characters.' };
  }

  const admin = createAdminClient();
  const tokenHash = hashInviteToken(parsed.data.token);

  const { data: inv, error: invErr } = await admin
    .from('invitations')
    .select('id, archive_id, email, role, invited_by, expires_at, accepted_at, revoked_at')
    .eq('token_hash', tokenHash)
    .maybeSingle();

  if (invErr || !inv) {
    return { error: 'This invitation link is not valid.' };
  }

  const usability = isInvitationUsable(inv);
  if (!usability.usable) {
    return { error: `This invitation has already been ${usability.reason}.` };
  }

  const supabase = await createClient();
  const {
    data: { user: currentUser },
  } = await supabase.auth.getUser();

  let memberUserId: string;

  if (currentUser) {
    if ((currentUser.email ?? '').toLowerCase() !== inv.email.toLowerCase()) {
      return {
        error: `You are signed in as ${currentUser.email}, which does not match the invited address ${inv.email}.`,
      };
    }
    memberUserId = currentUser.id;
  } else {
    if (!parsed.data.password) {
      return { error: 'Enter a password (at least 10 characters) to set up your invited account, or sign in first if you already have an account.' };
    }

    const { data: created, error: createErr } = await admin.auth.admin.createUser({
      email: inv.email,
      password: parsed.data.password,
      email_confirm: true,
    });

    if (createErr || !created.user) {
      return {
        error:
          'An account with this email may already exist. Please sign in at the sign-in page first, then reopen this invitation link.',
      };
    }
    memberUserId = created.user.id;
  }

  // Upsert membership cleanly (handles re-inviting a previously revoked user).
  const { error: memErr } = await admin.from('archive_members').upsert(
    {
      archive_id: inv.archive_id,
      user_id: memberUserId,
      role: inv.role,
      is_owner: false,
      granted_by: inv.invited_by,
      granted_at: new Date().toISOString(),
      revoked_at: null,
    },
    { onConflict: 'archive_id,user_id' },
  );

  if (memErr) {
    return {
      error:
        'Membership could not be activated. If inviting a new primary user, ensure no existing primary user is still active.',
    };
  }

  const { error: markErr } = await admin
    .from('invitations')
    .update({ accepted_at: new Date().toISOString() })
    .eq('id', inv.id);

  if (markErr) {
    return { error: 'Invitation acceptance could not be finalized.' };
  }

  // Service-role invitation acceptance must write an explicit audit row.
  await admin.from('audit_logs').insert({
    archive_id: inv.archive_id,
    actor_id: memberUserId,
    action: 'invite_accepted',
    table_name: 'archive_members',
    record_id: inv.id,
    before: null,
    after: {
      invitation_id: inv.id,
      email: inv.email,
      role: inv.role,
      invited_by: inv.invited_by,
    },
  });

  if (currentUser) {
    redirect('/');
  }

  return {
    doneMessage: `Invitation accepted for ${inv.email}. You can now sign in with your email and password.`,
  };
}
