import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  getUser: vi.fn(),
  maybeSingle: vi.fn(),
}));

vi.mock('server-only', () => ({}));
vi.mock('@/lib/supabase/server', () => ({
  createClient: async () => ({
    auth: {
      getUser: mocks.getUser,
    },
    from: () => ({
      select: () => ({
        eq: () => ({
          is: () => ({
            order: () => ({
              limit: () => ({
                maybeSingle: mocks.maybeSingle,
              }),
            }),
          }),
        }),
      }),
    }),
  }),
}));

import {
  getContext,
  PermissionError,
  requireCaregiver,
  requireMember,
  requireOwner,
} from './context';

describe('server-side role and archive context checks', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('rejects unauthenticated requests across all guards', async () => {
    mocks.getUser.mockResolvedValue({ data: { user: null } });

    expect(await getContext()).toBeNull();
    await expect(requireMember()).rejects.toMatchObject({
      code: 'unauthenticated',
    });
    await expect(requireCaregiver()).rejects.toBeInstanceOf(PermissionError);
    await expect(requireOwner()).rejects.toBeInstanceOf(PermissionError);
  });

  it('rejects primary users from caregiver and owner operations', async () => {
    mocks.getUser.mockResolvedValue({ data: { user: { id: 'u-primary' } } });
    mocks.maybeSingle.mockResolvedValue({
      data: { archive_id: 'arch-1', role: 'primary', is_owner: false },
    });

    const member = await requireMember();
    expect(member.role).toBe('primary');

    await expect(requireCaregiver()).rejects.toMatchObject({
      code: 'forbidden',
    });
    await expect(requireOwner()).rejects.toMatchObject({
      code: 'forbidden',
    });
  });

  it('allows non-owner caregiver for caregiver actions but blocks owner-only actions', async () => {
    mocks.getUser.mockResolvedValue({ data: { user: { id: 'u-cg' } } });
    mocks.maybeSingle.mockResolvedValue({
      data: { archive_id: 'arch-1', role: 'caregiver', is_owner: false },
    });

    const cg = await requireCaregiver();
    expect(cg.role).toBe('caregiver');
    expect(cg.isOwner).toBe(false);

    await expect(requireOwner()).rejects.toMatchObject({
      code: 'forbidden',
    });
  });

  it('allows archive owner for owner-only actions', async () => {
    mocks.getUser.mockResolvedValue({ data: { user: { id: 'u-owner' } } });
    mocks.maybeSingle.mockResolvedValue({
      data: { archive_id: 'arch-1', role: 'caregiver', is_owner: true },
    });

    const owner = await requireOwner();
    expect(owner.isOwner).toBe(true);
  });
});
