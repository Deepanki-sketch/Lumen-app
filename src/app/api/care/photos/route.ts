import { randomUUID } from 'node:crypto';
import { revalidatePath } from 'next/cache';
import { NextRequest, NextResponse } from 'next/server';
import sharp from 'sharp';
import { z } from 'zod';
import { PermissionError, requireCaregiver } from '@/lib/auth/context';
import {
  extractPhotoExif,
  matchArchivePlaceByGps,
  validatePhotoFileMeta,
} from '@/lib/archive/exif';
import { createClient } from '@/lib/supabase/server';

export const runtime = 'nodejs';

const PrecisionEnum = z.enum(['day', 'month', 'year', 'decade', 'unknown']);
const StatusEnum = z.enum(['verified', 'uncertain', 'imported']);

export async function POST(req: NextRequest) {
  try {
    const ctx = await requireCaregiver();
    const formData = await req.formData();
    const file = formData.get('file');

    if (!(file instanceof File)) {
      return NextResponse.json(
        { ok: false, message: 'Choose a JPEG, PNG, or WebP photograph first.' },
        { status: 400 },
      );
    }

    const validation = validatePhotoFileMeta(file.type, file.size, file.name);
    if (!validation.ok) {
      return NextResponse.json(
        { ok: false, message: validation.message },
        { status: 400 },
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());

    // Confirm the actual decoded image format server-side (blocks spoofed extensions/HEIC).
    let metaWidth: number | null = null;
    let metaHeight: number | null = null;
    let thumbBuffer: Buffer;
    try {
      const pipeline = sharp(buffer).rotate();
      const imageMeta = await pipeline.metadata();
      if (
        imageMeta.format !== 'jpeg' &&
        imageMeta.format !== 'png' &&
        imageMeta.format !== 'webp'
      ) {
        return NextResponse.json(
          { ok: false, message: 'Only JPEG, PNG, and WebP images can be stored.' },
          { status: 400 },
        );
      }
      metaWidth = imageMeta.width ?? null;
      metaHeight = imageMeta.height ?? null;
      thumbBuffer = await sharp(buffer)
        .rotate()
        .resize({ width: 480, withoutEnlargement: true })
        .jpeg({ quality: 82 })
        .toBuffer();
    } catch {
      return NextResponse.json(
        { ok: false, message: 'The selected file could not be read as a valid photograph.' },
        { status: 400 },
      );
    }

    const exif = await extractPhotoExif(buffer);

    const rawTitle = String(formData.get('title') ?? '').trim().slice(0, 160);
    const rawCaption = String(formData.get('caption') ?? '').trim().slice(0, 2000);
    const rawTakenOn = String(formData.get('takenOn') ?? '').trim();
    const rawPrecision = PrecisionEnum.safeParse(formData.get('takenPrecision'));
    const rawPlaceId = String(formData.get('placeId') ?? '').trim();
    const rawEventId = String(formData.get('eventId') ?? '').trim();
    const rawStatus = StatusEnum.safeParse(formData.get('status'));
    const rawSource = String(formData.get('source') ?? 'caregiver').trim();
    const rawFileModified = String(formData.get('fileModifiedAt') ?? '').trim();

    const personIds = formData
      .getAll('personIds')
      .map(String)
      .filter((id) => z.string().uuid().safeParse(id).success);

    let takenOn: string | null = null;
    let takenPrecision: z.infer<typeof PrecisionEnum> = 'unknown';
    let takenBasis: 'exif' | 'caregiver' | 'estimated' | 'unknown' = 'unknown';

    if (rawTakenOn && /^\d{4}-\d{2}-\d{2}$/.test(rawTakenOn)) {
      takenOn = rawTakenOn;
      takenPrecision = rawPrecision.success && rawPrecision.data !== 'unknown' ? rawPrecision.data : 'day';
      takenBasis = 'caregiver';
    } else if (exif.captureAt) {
      takenOn = exif.captureAt.slice(0, 10);
      takenPrecision = 'day';
      takenBasis = 'exif';
    }

    const fileModifiedDate =
      rawFileModified && !Number.isNaN(new Date(rawFileModified).getTime())
        ? new Date(rawFileModified).toISOString()
        : null;

    const placeId = z.string().uuid().safeParse(rawPlaceId).success ? rawPlaceId : null;
    const eventId = z.string().uuid().safeParse(rawEventId).success ? rawEventId : null;
    const source = rawSource === 'family_upload' ? 'family_upload' : 'caregiver';

    const photoId = randomUUID();
    const storagePath = `${ctx.archiveId}/photos/${photoId}.${validation.ext}`;
    const thumbPath = `${ctx.archiveId}/thumbs/${photoId}.jpg`;

    const supabase = await createClient();

    const { error: uploadOrigErr } = await supabase.storage
      .from('archive-media')
      .upload(storagePath, buffer, {
        contentType: file.type,
        upsert: false,
      });

    if (uploadOrigErr) {
      return NextResponse.json(
        { ok: false, message: 'Photograph file upload failed. Nothing was saved.' },
        { status: 500 },
      );
    }

    const { error: uploadThumbErr } = await supabase.storage
      .from('archive-media')
      .upload(thumbPath, thumbBuffer, {
        contentType: 'image/jpeg',
        upsert: true,
      });

    if (uploadThumbErr) {
      await supabase.storage.from('archive-media').remove([storagePath]);
      return NextResponse.json(
        { ok: false, message: 'Thumbnail creation failed. Nothing was saved.' },
        { status: 500 },
      );
    }

    const { error: photoErr } = await supabase.from('photos').insert({
      id: photoId,
      archive_id: ctx.archiveId,
      storage_path: storagePath,
      title: rawTitle || file.name.replace(/\.[^.]+$/, '').slice(0, 160),
      caption: rawCaption || null,
      event_id: eventId,
      place_id: placeId,
      taken_on: takenOn,
      taken_precision: takenPrecision,
      taken_basis: takenBasis,
      source,
      status: rawStatus.success ? rawStatus.data : 'verified',
      width: metaWidth,
      height: metaHeight,
      uploaded_by: ctx.userId,
    });

    if (photoErr) {
      await supabase.storage.from('archive-media').remove([storagePath, thumbPath]);
      return NextResponse.json(
        { ok: false, message: 'Photograph database record could not be created.' },
        { status: 500 },
      );
    }

    await supabase.from('photo_metadata').insert({
      photo_id: photoId,
      archive_id: ctx.archiveId,
      capture_at: exif.captureAt,
      capture_source: exif.captureAt ? 'exif' : 'unknown',
      file_modified_at: fileModifiedDate,
      uploaded_at: new Date().toISOString(),
      camera_make: exif.cameraMake,
      camera_model: exif.cameraModel,
      lens_model: exif.lensModel,
      iso: exif.iso,
      gps_lat: exif.gpsLat,
      gps_lng: exif.gpsLng,
    });

    if (personIds.length > 0) {
      await supabase.from('photo_people').insert(
        personIds.map((personId) => ({
          photo_id: photoId,
          person_id: personId,
          archive_id: ctx.archiveId,
          status: 'verified',
        })),
      );
    }

    let suggestedPlaceName: string | null = null;
    if (!placeId && exif.gpsLat !== null && exif.gpsLng !== null) {
      const { data: places } = await supabase
        .from('places')
        .select('id, name, lat, lng, match_radius_m')
        .eq('archive_id', ctx.archiveId);

      const matched = matchArchivePlaceByGps(exif.gpsLat, exif.gpsLng, places ?? []);
      if (matched) {
        suggestedPlaceName = matched.place.name;
        await supabase.from('suggestions').insert({
          archive_id: ctx.archiveId,
          kind: 'place_match',
          origin: 'rule_based',
          subject_table: 'photos',
          subject_id: photoId,
          target_table: 'places',
          target_id: matched.place.id,
          payload: {
            summary: `GPS (${exif.gpsLat}, ${exif.gpsLng}) is about ${matched.distanceMeters} m from ${matched.place.name}.`,
            distanceMeters: matched.distanceMeters,
          },
          created_by: ctx.userId,
        });
      }
    }

    revalidatePath('/', 'layout');
    revalidatePath('/care', 'layout');

    return NextResponse.json({
      ok: true,
      photoId,
      exif,
      suggestedPlaceName,
      message: suggestedPlaceName
        ? `Photograph uploaded with thumbnail. GPS coordinates look close to ${suggestedPlaceName}; confirm the suggested link in Review queue.`
        : 'Photograph uploaded and thumbnail generated.',
    });
  } catch (e) {
    if (e instanceof PermissionError) {
      return NextResponse.json(
        { ok: false, message: e.message },
        { status: e.code === 'unauthenticated' ? 401 : 403 },
      );
    }
    return NextResponse.json(
      { ok: false, message: 'Unexpected upload error.' },
      { status: 500 },
    );
  }
}
