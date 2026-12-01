import { randomUUID } from 'node:crypto';
import { revalidatePath } from 'next/cache';
import { NextRequest, NextResponse } from 'next/server';
import sharp from 'sharp';
import { z } from 'zod';
import { PermissionError, requireMember } from '@/lib/auth/context';
import { validatePhotoFileMeta } from '@/lib/archive/exif';
import { createClient } from '@/lib/supabase/server';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  try {
    const ctx = await requireMember();
    const formData = await req.formData();

    const rawNote = String(formData.get('note') ?? '').trim().slice(0, 4000);
    const maybeFile = formData.get('file');
    const hasFile = maybeFile instanceof File && maybeFile.size > 0;

    if (!rawNote && !hasFile) {
      return NextResponse.json(
        { ok: false, message: 'Add a photograph, a short note, or both before saving.' },
        { status: 400 },
      );
    }

    const momentId = randomUUID();
    let photoPath: string | null = null;
    let thumbPath: string | null = null;

    const supabase = await createClient();

    if (hasFile && maybeFile instanceof File) {
      const validation = validatePhotoFileMeta(maybeFile.type, maybeFile.size, maybeFile.name);
      if (!validation.ok) {
        return NextResponse.json(
          { ok: false, message: validation.message },
          { status: 400 },
        );
      }

      const buffer = Buffer.from(await maybeFile.arrayBuffer());
      let thumbBuffer: Buffer;
      try {
        const meta = await sharp(buffer).metadata();
        if (meta.format !== 'jpeg' && meta.format !== 'png' && meta.format !== 'webp') {
          return NextResponse.json(
            { ok: false, message: 'Only JPEG, PNG, and WebP photographs are supported.' },
            { status: 400 },
          );
        }
        thumbBuffer = await sharp(buffer)
          .rotate()
          .resize({ width: 480, withoutEnlargement: true })
          .jpeg({ quality: 82 })
          .toBuffer();
      } catch {
        return NextResponse.json(
          { ok: false, message: 'The selected file could not be read as a photograph.' },
          { status: 400 },
        );
      }

      // Follows storage policy media_ins_moment: <archive_id>/moments/<user_id>/<filename>
      photoPath = `${ctx.archiveId}/moments/${ctx.userId}/${momentId}.${validation.ext}`;
      thumbPath = `${ctx.archiveId}/moments/${ctx.userId}/${momentId}_thumb.jpg`;

      const { error: upErr } = await supabase.storage
        .from('archive-media')
        .upload(photoPath, buffer, { contentType: maybeFile.type, upsert: false });

      if (upErr) {
        return NextResponse.json(
          { ok: false, message: 'The photograph could not be uploaded just now.' },
          { status: 500 },
        );
      }

      await supabase.storage
        .from('archive-media')
        .upload(thumbPath, thumbBuffer, { contentType: 'image/jpeg', upsert: true });
    }

    const byCaregiver = ctx.role === 'caregiver';
    const { error: insErr } = await supabase.from('moments').insert({
      id: momentId,
      archive_id: ctx.archiveId,
      author_id: ctx.userId,
      note: rawNote || null,
      photo_path: photoPath,
      captured_at: new Date().toISOString(),
      status: byCaregiver ? 'verified' : 'pending',
      reviewed_by: null,
    });

    if (insErr) {
      const cleanup = [photoPath, thumbPath].filter((x): x is string => Boolean(x));
      if (cleanup.length) {
        await supabase.storage.from('archive-media').remove(cleanup);
      }
      return NextResponse.json(
        { ok: false, message: 'We could not save today\'s moment. Nothing you wrote was lost.' },
        { status: 500 },
      );
    }

    const personIds = formData
      .getAll('personIds')
      .map(String)
      .filter((id) => z.string().uuid().safeParse(id).success);

    const rawPlaceId = String(formData.get('placeId') ?? '').trim();
    const placeId = z.string().uuid().safeParse(rawPlaceId).success ? rawPlaceId : null;

    const suggestionRows = [
      ...personIds.map((pid) => ({
        archive_id: ctx.archiveId,
        kind: 'entity_link',
        origin: byCaregiver ? 'rule_based' : 'primary_user',
        subject_table: 'moments',
        subject_id: momentId,
        target_table: 'people',
        target_id: pid,
        payload: { summary: 'Suggested person on Remember Today entry', uncertain: false },
        created_by: ctx.userId,
      })),
      ...(placeId
        ? [
            {
              archive_id: ctx.archiveId,
              kind: 'place_match',
              origin: byCaregiver ? 'rule_based' : 'primary_user',
              subject_table: 'moments',
              subject_id: momentId,
              target_table: 'places',
              target_id: placeId,
              payload: { summary: 'Suggested place on Remember Today entry', uncertain: false },
              created_by: ctx.userId,
            },
          ]
        : []),
    ];

    if (suggestionRows.length > 0) {
      await supabase.from('suggestions').insert(suggestionRows);
    }

    revalidatePath('/today');
    revalidatePath('/');
    revalidatePath('/care');

    return NextResponse.json({
      ok: true,
      message: byCaregiver
        ? 'Today\'s moment has been saved.'
        : 'Saved as your recollection for today. Waiting for your caregiver\'s review.',
    });
  } catch (e) {
    if (e instanceof PermissionError) {
      return NextResponse.json(
        { ok: false, message: e.message },
        { status: e.code === 'unauthenticated' ? 401 : 403 },
      );
    }
    return NextResponse.json(
      { ok: false, message: 'Something went wrong while saving today\'s moment.' },
      { status: 500 },
    );
  }
}
