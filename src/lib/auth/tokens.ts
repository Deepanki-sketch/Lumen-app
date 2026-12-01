import { createHash, randomBytes } from 'node:crypto';

export function generateInviteToken(): string {
  return randomBytes(24).toString('base64url');
}

export function hashInviteToken(token: string): string {
  return createHash('sha256').update(token.trim()).digest('hex');
}

export function isInvitationUsable(
  inv: {
    expires_at: string;
    accepted_at: string | null;
    revoked_at: string | null;
  },
  now = new Date(),
): { usable: true } | { usable: false; reason: 'accepted' | 'revoked' | 'expired' } {
  if (inv.accepted_at) return { usable: false, reason: 'accepted' };
  if (inv.revoked_at) return { usable: false, reason: 'revoked' };
  const expiresMs = new Date(inv.expires_at).getTime();
  if (Number.isNaN(expiresMs) || expiresMs <= now.getTime()) {
    return { usable: false, reason: 'expired' };
  }
  return { usable: true };
}

export function invitationStatusLabel(inv: {
  expires_at: string;
  accepted_at: string | null;
  revoked_at: string | null;
}): 'Accepted' | 'Revoked' | 'Expired' | 'Pending' {
  const res = isInvitationUsable(inv);
  if (res.usable) return 'Pending';
  if (res.reason === 'accepted') return 'Accepted';
  if (res.reason === 'revoked') return 'Revoked';
  return 'Expired';
}
