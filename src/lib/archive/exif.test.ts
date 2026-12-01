import { describe, expect, it } from 'vitest';
import {
  extractPhotoExif,
  MAX_PHOTO_BYTES,
  matchArchivePlaceByGps,
  validatePhotoFileMeta,
} from './exif';

describe('photo upload validation and EXIF matching', () => {
  it('accepts jpeg, png, webp under 15 MB and rejects HEIC and oversized files', () => {
    expect(validatePhotoFileMeta('image/jpeg', 1024, 'photo.jpg')).toEqual({ ok: true, ext: 'jpg' });
    expect(validatePhotoFileMeta('image/png', 1024, 'photo.png')).toEqual({ ok: true, ext: 'png' });
    expect(validatePhotoFileMeta('image/webp', 1024, 'photo.webp')).toEqual({ ok: true, ext: 'webp' });

    const heic = validatePhotoFileMeta('image/heic', 1024, 'IMG_10.HEIC');
    expect(heic.ok).toBe(false);

    const tooBig = validatePhotoFileMeta('image/jpeg', MAX_PHOTO_BYTES + 1, 'huge.jpg');
    expect(tooBig.ok).toBe(false);
  });

  it('never invents EXIF metadata when image lacks EXIF headers', async () => {
    const emptyRes = await extractPhotoExif(Buffer.from('not-an-exif-image'));
    expect(emptyRes).toEqual({
      captureAt: null,
      cameraMake: null,
      cameraModel: null,
      lensModel: null,
      iso: null,
      gpsLat: null,
      gpsLng: null,
    });
  });

  it('matches GPS coordinates against archive places within radius only', () => {
    const places = [
      { id: 'cottage', name: 'Rosemullion Cottage', lat: 50.1045, lng: -5.1068, match_radius_m: 400 },
      { id: 'kew', name: 'Kew Gardens', lat: 51.4792, lng: -0.2925, match_radius_m: 350 },
    ];

    const nearCottage = matchArchivePlaceByGps(50.105, -5.1065, places);
    expect(nearCottage?.place.id).toBe('cottage');
    expect(nearCottage?.distanceMeters).toBeLessThan(100);

    const farAway = matchArchivePlaceByGps(52.0, 0.1, places);
    expect(farAway).toBeNull();
  });
});
