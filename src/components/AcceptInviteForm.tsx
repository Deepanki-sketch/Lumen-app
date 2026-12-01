'use client';

import Link from 'next/link';
import { useActionState } from 'react';
import { acceptInvitation, type AcceptInviteState } from '@/app/actions/accept-invite';

export function AcceptInviteForm({
  token,
  email,
  signedInAsMatchingEmail,
}: {
  token: string;
  email: string;
  signedInAsMatchingEmail: boolean;
}) {
  const [state, action, pending] = useActionState<AcceptInviteState, FormData>(
    acceptInvitation,
    {},
  );

  if (state.doneMessage) {
    return (
      <div className="care-panel">
        <p role="status" className="form-success">
          {state.doneMessage}
        </p>
        <div className="form-actions">
          <Link href="/sign-in" className="btn btn-primary">
            Go to Sign in
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form action={action} className="signin-form">
      <input type="hidden" name="token" value={token} />

      {!signedInAsMatchingEmail && (
        <>
          <p className="secondary">
            Set a password (at least 10 characters) to create your account for <strong>{email}</strong>. If you already hold a Lumen account with that address, sign in first and reopen this link.
          </p>
          <label htmlFor="inv-password">Choose your password</label>
          <input
            id="inv-password"
            name="password"
            type="password"
            minLength={10}
            required
            autoComplete="new-password"
          />
        </>
      )}

      {state.error && (
        <p role="alert" className="form-error">
          {state.error}
        </p>
      )}

      <button type="submit" className="btn btn-primary" disabled={pending}>
        {pending ? 'Accepting...' : 'Accept invitation'}
      </button>
    </form>
  );
}
