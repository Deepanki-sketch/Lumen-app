import { describe, expect, it } from 'vitest';
import {
  dateSortKey,
  decadeOf,
  formatArchiveDate,
  formatCameraSummary,
  formatCoordinates,
  verificationLabel,
} from './format';

describe('archive formatting helpers', () => {
  it('formats dates accurately according to precision without inventing days', () => {
    expect(formatArchiveDate('1971-04-17', 'day')).toBe('17 April 1971');
    expect(formatArchiveDate('1988-07-01', 'month')).toBe('July 1988');
    expect(formatArchiveDate('1992-01-01', 'year')).toBe('1992');
    expect(formatArchiveDate('1950-01-01', 'decade')).toBe('1950s');
    expect(formatArchiveDate('1990-01-01', 'unknown')).toBe('Date unknown');
    expect(formatArchiveDate(null, 'day')).toBe('Date unknown');
  });

  it('rejects impossible calendar dates safely', () => {
    expect(formatArchiveDate('2021-02-30', 'day')).toBe('Date unknown');
    expect(dateSortKey('2021-02-30', 'day')).toBeNull();
  });

  it('normalises approximate dates to period start for sorting', () => {
    expect(dateSortKey('1954-09-10', 'decade')).toBe('1950-01-01');
    expect(dateSortKey('1992-05-10', 'year')).toBe('1992-01-01');
    expect(dateSortKey('1988-07-15', 'month')).toBe('1988-07-01');
    expect(decadeOf('1974-06-15', 'day')).toBe('1970s');
  });

  it('maps verification states to plain human labels', () => {
    expect(verificationLabel('verified')).toBe('Verified');
    expect(verificationLabel('pending')).toBe('Personal recollection');
    expect(verificationLabel('recollection')).toBe('Personal recollection');
    expect(verificationLabel('imported')).toBe('Imported');
    expect(verificationLabel('ai_suggested')).toBe('AI-suggested');
    expect(verificationLabel('uncertain')).toBe('Uncertain');
  });

  it('formats coordinates and camera metadata safely', () => {
    expect(formatCoordinates(50.1045, -5.1068)).toBe('50.1045° N, 5.1068° W');
    expect(formatCoordinates(null, -5.1)).toBeNull();
    expect(
      formatCameraSummary({
        camera_make: 'Pentax',
        camera_model: 'Spotmatic SP',
        lens_model: '50mm f/1.4',
        iso: 125,
      }),
    ).toBe('Pentax Spotmatic SP / 50mm f/1.4 / ISO 125');
  });
});
