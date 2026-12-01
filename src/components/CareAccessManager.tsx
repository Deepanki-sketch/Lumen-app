'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import {
  createInvitation,
  revokeInvitation,
  revokeMemberAccess,
} from '@/app/actions/care-access';
import { formatTimestamp } from '@/lib/archive/format';

type MemberItem = {
  user_id: string;
  role: 'primary' | 'caregiver';
  is_owner: boolean;
  granted_at: string;
  revoked_at: string | null;
};

type InviteItem = {
  id: string;
  email: string;
  role: 'primary' | 'caregiver';
  expires_at: string;
  accepted_at: string | null;
  revoked_at: string | null;
  created_at: string;
  statusLabel: 'Accepted' | 'Revoked' | 'Expired' | 'Pending';
};

export function CareAccessManager({
  isOwner,
  currentUserId,
  members,
  invitations,
}: {
  isOwner: boolean;
  currentUserId: string;
  members: MemberItem[];
  invitations: InviteItem[];
}) {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<'caregiver' | 'primary'>('caregiver');
  const [busy, setBusy] = useState(false);
  const [inviteLink, setInviteLink] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  async function handleInvite(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);
    setInviteLink(null);
    const res = await createInvitation({ email, role });
    setBusy(false);
    setFeedback({ ok: res.ok, text: res.message });
    if (res.ok) {
      setEmail('');
      if (res.invitePath) {
        const origin = typeof window !== 'undefined' ? window.location.origin : '';
        setInviteLink(`${origin}${res.invitePath}`);
      }
      router.refresh();
    }
  }

  return (
    <div className="care-split-layout">
      <section className="care-panel" aria-labelledby="invite-form-heading">
        <p className="annotation">Invite-only access</p>
        <h2 id="invite-form-heading">Send an invitation</h2>

        {!isOwner ? (
          <p className="secondary">
            Only the archive owner can invite new caregivers or revoke access.
          </p>
        ) : (
          <form onSubmit={handleInvite} className="care-form">
            <label htmlFor="inv-email">Email address</label>
            <input
              id="inv-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="relative@example.com"
            />

            <label htmlFor="inv-role">Role</label>
            <select
              id="inv-role"
              value={role}
              onChange={(e) => setRole(e.target.value as 'caregiver' | 'primary')}
            >
              <option value="caregiver">Authorised caregiver (can edit and review)</option>
              <option value="primary">Primary user (simple browse and recollection view)</option>
            </select>

            <p className="secondary form-hint">
              Public registration is closed. Each person holds their own credentials rather than sharing a caregiver password.
            </p>

            {feedback && (
              <p role={feedback.ok ? 'status' : 'alert'} className={feedback.ok ? 'form-success' : 'form-error'}>
                {feedback.text}
              </p>
            )}

            {inviteLink && (
              <div className="invite-link-box">
                <p className="annotation">One-time invitation link</p>
                <code>{inviteLink}</code>
                <p className="secondary form-hint">
                  Email delivery for notifications and invites is not wired yet. Copy and send this link securely to the invited person.
                </p>
              </div>
            )}

            <button type="submit" className="btn btn-primary" disabled={busy}>
              Create invitation link
            </button>
          </form>
        )}

        <hr className="rule" />

        <div>
          <p className="annotation">Email notifications</p>
          <h3>Caregiver review alerts</h3>
          <p className="secondary">
            Currently unwired. When the primary user adds a memory, Lumen states honestly that it is waiting for your caregiver&apos;s review rather than claiming an email was sent. Email delivery (Resend or Supabase SMTP) can be connected once a provider is chosen.
          </p>
        </div>
      </section>

      <section aria-labelledby="members-list-heading">
        <p className="annotation">Current memberships</p>
        <h2 id="members-list-heading">People with access ({members.length})</h2>
        <ul className="reflection-list">
          {members.map((m) => {
            const isActive = !m.revoked_at;
            return (
              <li key={m.user_id} className="reflection-item">
                <div className="reflection-meta">
                  <span className="status" data-status={isActive ? 'verified' : 'uncertain'}>
                    {isActive ? 'Active' : 'Revoked'}
                  </span>
                  <span className="annotation">
                    {m.is_owner ? 'Owner / Caregiver' : m.role === 'caregiver' ? 'Caregiver' : 'Primary user'}
                  </span>
                </div>
                <p className="reflection-body">
                  Member ID: <code>{m.user_id.slice(0, 8)}...</code>
                  {m.user_id === currentUserId ? ' (You)' : ''}
                </p>
                <p className="secondary">
                  Granted: {formatTimestamp(m.granted_at)}
                  {m.revoked_at ? ` | Revoked: ${formatTimestamp(m.revoked_at)}` : ''}
                </p>

                {isOwner && isActive && !m.is_owner && (
                  <div className="form-actions">
                    <button
                      type="button"
                      className="btn"
                      disabled={busy}
                      onClick={async () => {
                        setBusy(true);
                        const res = await revokeMemberAccess(m.user_id);
                        setBusy(false);
                        setFeedback({ ok: res.ok, text: res.message });
                        if (res.ok) router.refresh();
                      }}
                    >
                      Revoke access
                    </button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>

        {isOwner && (
          <>
            <hr className="rule" />
            <p className="annotation">Invitation history</p>
            <h3>Invitations ({invitations.length})</h3>
            {invitations.length === 0 ? (
              <p className="secondary">No invitations have been sent yet.</p>
            ) : (
              <ul className="reflection-list">
                {invitations.map((inv) => {
                  const statusLabel = inv.statusLabel;
                  return (
                    <li key={inv.id} className="reflection-item">
                      <div className="reflection-meta">
                        <span className="status" data-status={statusLabel === 'Accepted' ? 'verified' : 'pending'}>
                          {statusLabel}
                        </span>
                        <span className="annotation">{inv.role}</span>
                      </div>
                      <p className="reflection-body">{inv.email}</p>
                      <p className="secondary">
                        Created: {formatTimestamp(inv.created_at)} | Expires: {formatTimestamp(inv.expires_at)}
                      </p>
                      {statusLabel === 'Pending' && (
                        <div className="form-actions">
                          <button
                            type="button"
                            className="btn"
                            disabled={busy}
                            onClick={async () => {
                              setBusy(true);
                              const res = await revokeInvitation(inv.id);
                              setBusy(false);
                              setFeedback({ ok: res.ok, text: res.message });
                              if (res.ok) router.refresh();
                            }}
                          >
                            Revoke invitation
                          </button>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </>
        )}
      </section>
    </div>
  );
}
