import { describe, expect, it } from 'vitest';
import { parseIcsEvents, parseVcfContacts } from './imports';

describe('passive import parsers (.ics and .vcf)', () => {
  it('parses VEVENT items and flags duplicates against existing archive events', () => {
    const sampleIcs = [
      'BEGIN:VCALENDAR',
      'BEGIN:VEVENT',
      'UID:evt-1',
      'DTSTART;VALUE=DATE:20100619',
      'SUMMARY:Clara and Sam\\, Wedding Reception',
      'LOCATION:Bath Parade Gardens',
      'DESCRIPTION:Evening tea by the river.',
      'END:VEVENT',
      'BEGIN:VEVENT',
      'UID:evt-2',
      'DTSTART:20240512T103000Z',
      'SUMMARY:Sunday botanical walk',
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');

    const res = parseIcsEvents(sampleIcs, [
      { title: 'Clara and Sam, Wedding Reception', starts_on: '2010-06-19' },
    ]);

    expect(res).toHaveLength(2);
    expect(res[0].duplicateOfExisting).toBe(true);
    expect(res[1].duplicateOfExisting).toBe(false);
    expect(res[1].startsOn).toBe('2024-05-12');
    expect(res[0].location).toBe('Bath Parade Gardens');
  });

  it('parses VCARD entries without inventing relationships and flags duplicates', () => {
    const sampleVcf = [
      'BEGIN:VCARD',
      'FN:Eleanor Vance',
      'BDAY:1948-09-03',
      'END:VCARD',
      'BEGIN:VCARD',
      'N:Davies;Hannah;;;',
      'NICKNAME:Nan,Hannie',
      'NOTE:Neighbour on Sycamore Lane.',
      'END:VCARD',
    ].join('\n');

    const res = parseVcfContacts(sampleVcf, [{ display_name: 'Eleanor Vance' }]);
    expect(res).toHaveLength(2);
    expect(res[0].duplicateOfExisting).toBe(true);
    expect(res[1].displayName).toBe('Hannah Davies');
    expect(res[1].aliases).toEqual(['Nan', 'Hannie']);
    expect(res[1].duplicateOfExisting).toBe(false);
  });
});
