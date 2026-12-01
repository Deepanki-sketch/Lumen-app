'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { PermissionError, requireCaregiver } from '@/lib/auth/context';
import { createClient } from '@/lib/supabase/server';
import type { ActionResult } from './reflections';

function fail(e: unknown): ActionResult {
  if (e instanceof PermissionError) return { ok: false, message: e.message };
  return { ok: false, message: 'Import could not be completed just now.' };
}

const ImportEventsInput = z.object({
  permissionConfirmed: z.literal(true),
  mode: z.enum(['events', 'suggestions']),
  items: z
    .array(
      z.object({
        title: z.string().trim().min(1).max(160),
        startsOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable(),
        description: z.string().max(2000).nullable(),
        location: z.string().max(160).nullable(),
      }),
    )
    .min(1)
    .max(50),
});

export async function importCalendarItems(input: unknown): Promise<ActionResult> {
  const parsed = ImportEventsInput.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: 'Confirm permission and select at least one calendar event first.',
    };
  }

  try {
    const ctx = await requireCaregiver();
    const supabase = await createClient();

    if (parsed.data.mode === 'suggestions') {
      const { error } = await supabase.from('suggestions').insert(
        parsed.data.items.map((item) => ({
          archive_id: ctx.archiveId,
          kind: 'calendar_event',
          origin: 'import',
          subject_table: 'events',
          payload: {
            summary: `${item.title}${item.startsOn ? ` (${item.startsOn})` : ''}${item.location ? ` at ${item.location}` : ''}`,
            title: item.title,
            startsOn: item.startsOn,
            location: item.location,
            description: item.description,
          },
          created_by: ctx.userId,
        })),
      );
      if (error) return { ok: false, message: 'Could not queue calendar suggestions.' };
    } else {
      const { data: existing } = await supabase
        .from('events')
        .select('title, starts_on')
        .eq('archive_id', ctx.archiveId);

      const seen = new Set(
        (existing ?? []).map((e) => `${e.title.trim().toLowerCase()}::${e.starts_on ?? ''}`),
      );

      const rowsToInsert = parsed.data.items
        .filter((item) => {
          const key = `${item.title.trim().toLowerCase()}::${item.startsOn ?? ''}`;
          if (seen.has(key)) return false;
          seen.add(key);
          return true;
        })
        .map((item) => ({
          archive_id: ctx.archiveId,
          title: item.title,
          description: [item.description, item.location ? `Location note: ${item.location}` : null]
            .filter(Boolean)
            .join('\n')
            .slice(0, 4000) || null,
          starts_on: item.startsOn,
          starts_precision: item.startsOn ? 'day' : 'unknown',
          status: 'imported' as const,
          created_by: ctx.userId,
        }));

      if (rowsToInsert.length === 0) {
        return { ok: true, message: 'All selected events already exist in this archive.' };
      }

      const { error } = await supabase.from('events').insert(rowsToInsert);
      if (error) return { ok: false, message: 'Could not import calendar events.' };
    }

    revalidatePath('/', 'layout');
    revalidatePath('/care', 'layout');
    return {
      ok: true,
      message:
        parsed.data.mode === 'suggestions'
          ? 'Calendar events placed into the review queue.'
          : 'Calendar events imported and clearly marked as Imported.',
    };
  } catch (e) {
    return fail(e);
  }
}

const ImportContactsInput = z.object({
  permissionConfirmed: z.literal(true),
  mode: z.enum(['people', 'suggestions']),
  items: z
    .array(
      z.object({
        displayName: z.string().trim().min(1).max(120),
        aliases: z.array(z.string().max(80)).max(10),
        birthDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable(),
        notes: z.string().max(2000).nullable(),
      }),
    )
    .min(1)
    .max(50),
});

export async function importVcfContacts(input: unknown): Promise<ActionResult> {
  const parsed = ImportContactsInput.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: 'Confirm permission and select at least one contact first.',
    };
  }

  try {
    const ctx = await requireCaregiver();
    const supabase = await createClient();

    if (parsed.data.mode === 'suggestions') {
      const { error } = await supabase.from('suggestions').insert(
        parsed.data.items.map((item) => ({
          archive_id: ctx.archiveId,
          kind: 'contact',
          origin: 'import',
          subject_table: 'people',
          payload: {
            summary: `Contact card: ${item.displayName}${item.birthDate ? ` (born ${item.birthDate})` : ''}`,
            displayName: item.displayName,
            aliases: item.aliases,
            birthDate: item.birthDate,
            notes: item.notes,
          },
          created_by: ctx.userId,
        })),
      );
      if (error) return { ok: false, message: 'Could not queue contact suggestions.' };
    } else {
      const { data: existing } = await supabase
        .from('people')
        .select('display_name')
        .eq('archive_id', ctx.archiveId);

      const seen = new Set(
        (existing ?? []).map((p) => p.display_name.trim().toLowerCase()),
      );

      const rowsToInsert = parsed.data.items
        .filter((item) => {
          const key = item.displayName.trim().toLowerCase();
          if (seen.has(key)) return false;
          seen.add(key);
          return true;
        })
        .map((item) => ({
          archive_id: ctx.archiveId,
          display_name: item.displayName,
          aliases: item.aliases,
          relationship_label: null, // Never assume relationships during contact import.
          notes: item.notes,
          birth_date: item.birthDate,
          birth_precision: item.birthDate ? 'day' : 'unknown',
          status: 'imported' as const,
          created_by: ctx.userId,
        }));

      if (rowsToInsert.length === 0) {
        return { ok: true, message: 'All selected contacts already exist in this archive.' };
      }

      const { error } = await supabase.from('people').insert(rowsToInsert);
      if (error) return { ok: false, message: 'Could not import contacts.' };
    }

    revalidatePath('/', 'layout');
    revalidatePath('/care', 'layout');
    return {
      ok: true,
      message:
        parsed.data.mode === 'suggestions'
          ? 'Contacts placed into the review queue.'
          : 'Contacts imported with status Imported and no assumed family relationships.',
    };
  } catch (e) {
    return fail(e);
  }
}
