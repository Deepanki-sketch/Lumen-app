import Link from 'next/link';
import { hashInviteToken, isInvitationUsable } from '@/lib/auth/tokens';
import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';
import { AcceptInviteForm } from '@/components/AcceptInviteForm';
import { signOut } from '@/app/actions/auth';

export default async function InvitePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const admin = createAdminClient();
  const tokenHash = hashInviteToken(token);

  const { data: inv } = await admin
    .from('invitations')
    .select('id, archive_id, email, role, expires_at, accepted_at, revoked_at')
    .eq('token_hash', tokenHash)
    .maybeSingle();

  if (!inv) {
    return (
      <main id="main" style={{ maxWidth: '38rem' }}>
        <p className="annotation">Lumen invitation</p>
        <h1>This invitation link was not recognised.</h1>
        <p className="secondary">
          Ask the archive owner for a fresh link if you expected an invitation.
        </p>
        <Link href="/sign-in" className="btn">
          Sign in
        </Link>
      </main>
    );
  }

  const usability = isInvitationUsable(inv);
  if (!usability.usable) {
    return (
      <main id="main" style={{ maxWidth: '38rem' }}>
        <p className="annotation">Lumen invitation</p>
        <h1>This invitation is no longer active.</h1>
        <p className="secondary">
          This invitation has already been {usability.reason}. Ask the archive owner for a new invitation if you still need access.
        </p>
        <Link href="/sign-in" className="btn">
          Go to Sign in
        </Link>
      </main>
    );
  }

  const { data: archive } = await admin
    .from('archives')
    .select('owner_name')
    .eq('id', inv.archive_id)
    .maybeSingle();

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const signedInAsDifferentUser =
    Boolean(user?.email) && user!.email!.toLowerCase() !== inv.email.toLowerCase();
  const signedInAsMatchingEmail =
    Boolean(user?.email) && user!.email!.toLowerCase() === inv.email.toLowerCase();

  return (
    <main id="main" style={{ maxWidth: '38rem' }}>
      <p className="annotation">Lumen invitation</p>
      <h1>
        You are invited to {archive?.owner_name ? `${archive.owner_name}'s` : 'a personal'} archive.
      </h1>
      <p className="lead secondary">
        Invited address: <strong>{inv.email}</strong> (Role:{' '}
        <strong>{inv.role === 'caregiver' ? 'Authorised caregiver' : 'Primary user'}</strong>)
      </p>

      {signedInAsDifferentUser ? (
        <div className="care-panel">
          <p>
            You are currently signed in as <strong>{user?.email}</strong>. Sign out first so you can accept this invitation as <strong>{inv.email}</strong>.
          </p>
          <form action={signOut}>
            <button type="submit" className="btn btn-primary">
              Sign out to switch account
            </button>
          </form>
        </div>
      ) : (
        <AcceptInviteForm
          token={token}
          email={inv.email}
          signedInAsMatchingEmail={signedInAsMatchingEmail}
        />
      )}
    </main>
  );
}
