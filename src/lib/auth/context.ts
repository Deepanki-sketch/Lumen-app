
import 'server-only';
import { cache } from 'react';
import { createClient } from '@/lib/supabase/server';

export type Role = 'primary' | 'caregiver';

export type ArchiveContext = {
  userId: string;
  archiveId: string;
  role: Role;
  isOwner: boolean;
};

export class PermissionError extends Error {
  constructor(
    public code: 'unauthenticated' | 'forbidden',
    message: string,
  ) {
    super(message);
  }
}

export const getContext = cache(async (): Promise<ArchiveContext | null> => {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const { data } = await supabase
    .from('archive_members')
    .select('archive_id, role, is_owner')
    .eq('user_id', user.id)
    .is('revoked_at', null)
    .order('granted_at')
    .limit(1)
    .maybeSingle();

  if (!data) return null;

  return {
    userId: user.id,
    archiveId: data.archive_id,
    role: data.role,
    isOwner: data.is_owner,
  };
});

export async function requireMember(): Promise<ArchiveContext> {
  const ctx = await getContext();

  if (!ctx) {
    throw new PermissionError('unauthenticated', 'Please sign in again.');
  }

  return ctx;
}

export async function requireCaregiver(): Promise<ArchiveContext> {
  const ctx = await requireMember();

  if (ctx.role !== 'caregiver') {
    throw new PermissionError('forbidden', 'Only a caregiver can do this.');
  }

  return ctx;
}

export async function requireOwner(): Promise<ArchiveContext> {
  const ctx = await requireCaregiver();

  if (!ctx.isOwner) {
    throw new PermissionError('forbidden', 'Only the archive owner can manage invitations and access.');
  }

  return ctx;
}
