import exifr from 'exifr';

export const MAX_PHOTO_BYTES = 15 * 1024 * 1024; // 15 MB

export const ALLOWED_PHOTO_MIME = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
]);

export function validatePhotoFileMeta(
  mimeType: string,
  sizeBytes: number,
  fileName: string,
): { ok: true; ext: 'jpg' | 'png' | 'webp' } | { ok: false; message: string } {
  const lowerMime = mimeType.toLowerCase().trim();
  const lowerName = fileName.toLowerCase().trim();

  if (
    lowerMime === 'image/heic' ||
    lowerMime === 'image/heif' ||
    lowerName.endsWith('.heic') ||
    lowerName.endsWith('.heif')
  ) {
    return {
      ok: false,
      message: 'HEIC files are not supported. Please export or save the photograph as JPEG, PNG, or WebP first.',
    };
  }

  if (!ALLOWED_PHOTO_MIME.has(lowerMime)) {
    return {
      ok: false,
      message: 'Only JPEG, PNG, and WebP photographs are supported.',
    };
  }

  if (!Number.isFinite(sizeBytes) || sizeBytes <= 0) {
    return {
      ok: false,
      message: 'The selected file appears to be empty.',
    };
  }

  if (sizeBytes > MAX_PHOTO_BYTES) {
    return {
      ok: false,
      message: 'Photographs must be 15 MB or smaller.',
    };
  }

  const ext = lowerMime === 'image/png' ? 'png' : lowerMime === 'image/webp' ? 'webp' : 'jpg';
  return { ok: true, ext };
}

export type ExtractedExif = {
  captureAt: string | null;
  cameraMake: string | null;
  cameraModel: string | null;
  lensModel: string | null;
  iso: number | null;
  gpsLat: number | null;
  gpsLng: number | null;
};

function cleanText(val: unknown): string | null {
  if (typeof val !== 'string') return null;
  const trimmed = val.trim();
  return trimmed.length > 0 ? trimmed.slice(0, 120) : null;
}

export async function extractPhotoExif(buffer: Buffer): Promise<ExtractedExif> {
  const empty: ExtractedExif = {
    captureAt: null,
    cameraMake: null,
    cameraModel: null,
    lensModel: null,
    iso: null,
    gpsLat: null,
    gpsLng: null,
  };

  try {
    const raw = await exifr.parse(buffer, {
      tiff: true,
      exif: true,
      gps: true,
    });
    if (!raw || typeof raw !== 'object') return empty;

    const record = raw as Record<string, unknown>;
    const rawDate = record.DateTimeOriginal ?? record.CreateDate;
    let captureAt: string | null = null;
    if (rawDate instanceof Date && !Number.isNaN(rawDate.getTime())) {
      captureAt = rawDate.toISOString();
    } else if (typeof rawDate === 'string') {
      const parsed = new Date(rawDate);
      if (!Number.isNaN(parsed.getTime())) {
        captureAt = parsed.toISOString();
      }
    }

    const isoVal =
      typeof record.ISO === 'number' && Number.isFinite(record.ISO)
        ? Math.round(record.ISO)
        : null;

    const lat =
      typeof record.latitude === 'number' &&
      Number.isFinite(record.latitude) &&
      record.latitude >= -90 &&
      record.latitude <= 90
        ? Number(record.latitude.toFixed(6))
        : null;

    const lng =
      typeof record.longitude === 'number' &&
      Number.isFinite(record.longitude) &&
      record.longitude >= -180 &&
      record.longitude <= 180
        ? Number(record.longitude.toFixed(6))
        : null;

    return {
      captureAt,
      cameraMake: cleanText(record.Make),
      cameraModel: cleanText(record.Model),
      lensModel: cleanText(record.LensModel),
      iso: isoVal,
      gpsLat: lat,
      gpsLng: lng,
    };
  } catch {
    return empty;
  }
}

export function haversineMeters(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function matchArchivePlaceByGps<
  T extends { id: string; name: string; lat: number | null; lng: number | null; match_radius_m: number },
>(lat: number | null, lng: number | null, places: T[]): { place: T; distanceMeters: number } | null {
  if (lat === null || lng === null) return null;

  let best: { place: T; distanceMeters: number } | null = null;
  for (const place of places) {
    if (place.lat === null || place.lng === null) continue;
    const dist = haversineMeters(lat, lng, Number(place.lat), Number(place.lng));
    if (dist <= place.match_radius_m && (!best || dist < best.distanceMeters)) {
      best = { place, distanceMeters: Math.round(dist) };
    }
  }
  return best;
}
