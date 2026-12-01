import { describe, expect, it } from 'vitest';
import {
  generateInviteToken,
  hashInviteToken,
  isInvitationUsable,
} from './tokens';

describe('invitation token and expiry checks', () => {
  it('generates distinct tokens and deterministic sha256 hashes', () => {
    const a = generateInviteToken();
    const b = generateInviteToken();
    expect(a).not.toBe(b);
    expect(hashInviteToken(a)).toHaveLength(64);
    expect(hashInviteToken(a)).toBe(hashInviteToken(a));
  });

  it('rejects accepted, revoked, and expired invitations', () => {
    const now = new Date('2026-12-01T12:00:00Z');
    expect(
      isInvitationUsable(
        { expires_at: '2026-12-08T12:00:00Z', accepted_at: null, revoked_at: null },
        now,
      ),
    ).toEqual({ usable: true });

    expect(
      isInvitationUsable(
        { expires_at: '2026-12-08T12:00:00Z', accepted_at: '2026-12-01T10:00:00Z', revoked_at: null },
        now,
      ),
    ).toEqual({ usable: false, reason: 'accepted' });

    expect(
      isInvitationUsable(
        { expires_at: '2026-12-08T12:00:00Z', accepted_at: null, revoked_at: '2026-12-01T10:00:00Z' },
        now,
      ),
    ).toEqual({ usable: false, reason: 'revoked' });

    expect(
      isInvitationUsable(
        { expires_at: '2026-11-30T12:00:00Z', accepted_at: null, revoked_at: null },
        now,
      ),
    ).toEqual({ usable: false, reason: 'expired' });
  });
});
