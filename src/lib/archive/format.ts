export type DatePrecision = 'day' | 'month' | 'year' | 'decade' | 'unknown';

export type VerificationStatus =
  | 'verified'
  | 'pending'
  | 'uncertain'
  | 'imported'
  | 'ai_suggested'
  | 'rejected';

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

function parseIsoParts(iso: string | null | undefined): { year: number; month: number; day: number } | null {
  if (!iso) return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso.trim());
  if (!m) return null;
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  if (!Number.isInteger(year) || month < 1 || month > 12 || day < 1 || day > 31) {
    return null;
  }
  const probe = new Date(Date.UTC(year, month - 1, day));
  if (
    probe.getUTCFullYear() !== year ||
    probe.getUTCMonth() !== month - 1 ||
    probe.getUTCDate() !== day
  ) {
    return null;
  }
  return { year, month, day };
}

export function formatArchiveDate(
  isoDate: string | null | undefined,
  precision: DatePrecision,
): string {
  if (precision === 'unknown' || !isoDate) {
    return 'Date unknown';
  }
  const parts = parseIsoParts(isoDate);
  if (!parts) {
    return 'Date unknown';
  }
  switch (precision) {
    case 'day':
      return `${parts.day} ${MONTHS[parts.month - 1]} ${parts.year}`;
    case 'month':
      return `${MONTHS[parts.month - 1]} ${parts.year}`;
    case 'year':
      return String(parts.year);
    case 'decade': {
      const start = Math.floor(parts.year / 10) * 10;
      return `${start}s`;
    }
  }
}

export function dateSortKey(
  isoDate: string | null | undefined,
  precision: DatePrecision,
): string | null {
  if (precision === 'unknown' || !isoDate) return null;
  const parts = parseIsoParts(isoDate);
  if (!parts) return null;

  const pad = (n: number) => String(n).padStart(2, '0');
  switch (precision) {
    case 'decade': {
      const start = Math.floor(parts.year / 10) * 10;
      return `${String(start).padStart(4, '0')}-01-01`;
    }
    case 'year':
      return `${String(parts.year).padStart(4, '0')}-01-01`;
    case 'month':
      return `${String(parts.year).padStart(4, '0')}-${pad(parts.month)}-01`;
    case 'day':
      return `${String(parts.year).padStart(4, '0')}-${pad(parts.month)}-${pad(parts.day)}`;
  }
}

export function decadeOf(
  isoDate: string | null | undefined,
  precision: DatePrecision,
): string | null {
  if (precision === 'unknown' || !isoDate) return null;
  const parts = parseIsoParts(isoDate);
  if (!parts) return null;
  return `${Math.floor(parts.year / 10) * 10}s`;
}

export function formatTimestamp(iso: string | null | undefined): string {
  if (!iso) return 'Not recorded';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Not recorded';
  const day = d.getUTCDate();
  const month = MONTHS[d.getUTCMonth()];
  const year = d.getUTCFullYear();
  const hh = String(d.getUTCHours()).padStart(2, '0');
  const mm = String(d.getUTCMinutes()).padStart(2, '0');
  return `${day} ${month} ${year}, ${hh}:${mm} UTC`;
}

export function verificationLabel(status: VerificationStatus | 'recollection'): string {
  switch (status) {
    case 'verified':
      return 'Verified';
    case 'pending':
    case 'recollection':
      return 'Personal recollection';
    case 'imported':
      return 'Imported';
    case 'ai_suggested':
      return 'AI-suggested';
    case 'uncertain':
      return 'Uncertain';
    case 'rejected':
      return 'Set aside';
  }
}

export function formatCoordinates(
  lat: number | null | undefined,
  lng: number | null | undefined,
): string | null {
  if (lat === null || lat === undefined || lng === null || lng === undefined) {
    return null;
  }
  const latNum = Number(lat);
  const lngNum = Number(lng);
  if (Number.isNaN(latNum) || Number.isNaN(lngNum)) return null;
  const ns = latNum >= 0 ? 'N' : 'S';
  const ew = lngNum >= 0 ? 'E' : 'W';
  return `${Math.abs(latNum).toFixed(4)}° ${ns}, ${Math.abs(lngNum).toFixed(4)}° ${ew}`;
}

export function formatCameraSummary(meta: {
  camera_make: string | null;
  camera_model: string | null;
  lens_model: string | null;
  iso: number | null;
} | null | undefined): string | null {
  if (!meta) return null;
  const camera = [meta.camera_make, meta.camera_model].filter(Boolean).join(' ').trim();
  const parts = [camera, meta.lens_model, meta.iso ? `ISO ${meta.iso}` : null].filter(Boolean);
  return parts.length ? parts.join(' / ') : null;
}
