import { requireCaregiver } from '@/lib/auth/context';
import { invitationStatusLabel } from '@/lib/auth/tokens';
import { createClient } from '@/lib/supabase/server';
import { CareAccessManager } from '@/components/CareAccessManager';

export default async function CareAccessPage() {
  const ctx = await requireCaregiver();
  const supabase = await createClient();

  const { data: members } = await supabase
    .from('archive_members')
    .select('user_id, role, is_owner, granted_at, revoked_at')
    .eq('archive_id', ctx.archiveId)
    .order('granted_at');

  const invitations = ctx.isOwner
    ? (
        await supabase
          .from('invitations')
          .select('id, email, role, expires_at, accepted_at, revoked_at, created_at')
          .eq('archive_id', ctx.archiveId)
          .order('created_at', { ascending: false })
      ).data ?? []
    : [];

  const formattedInvitations = (invitations as Array<{
    id: string;
    email: string;
    role: 'primary' | 'caregiver';
    expires_at: string;
    accepted_at: string | null;
    revoked_at: string | null;
    created_at: string;
  }>).map((inv) => ({
    ...inv,
    statusLabel: invitationStatusLabel(inv),
  }));

  return (
    <>
      <header className="page-head">
        <p className="annotation">Caregiver studio / Permissions</p>
        <h1>Access &amp; invitations</h1>
        <p className="lead secondary">
          Manage who can enter this archive. Public registration is disabled; only the archive owner can invite or revoke members.
        </p>
      </header>

      <CareAccessManager
        isOwner={ctx.isOwner}
        currentUserId={ctx.userId}
        members={(members ?? []) as Array<{
          user_id: string;
          role: 'primary' | 'caregiver';
          is_owner: boolean;
          granted_at: string;
          revoked_at: string | null;
        }>}
        invitations={formattedInvitations}
      />
    </>
  );
}
