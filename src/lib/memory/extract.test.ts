
import { describe, expect, it } from 'vitest';
import { extractMentions } from './extract';

const people = [
  { id: 't1', name: 'Tom Pendelton' },
  { id: 't2', name: 'Tom Hargreave' },
  { id: 'e1', name: 'Eleanor Pendelton' },
];

const places = [
  { id: 'c1', name: 'Rosemullion Cottage', aliases: ['the cottage'] },
];

const run = (s: string) => extractMentions(s, people, places);

describe('extractMentions', () => {
  it('offers every candidate when a first name is shared (never auto-picks)', () => {
    const tom = run('I had tea with Tom and Eleanor at the cottage in Cornwall.')
      .find((m) => m.text === 'Tom')!;

    expect(tom.candidates.map((c) => c.id).sort()).toEqual(['t1', 't2']);
  });

  it('resolves a full name uniquely', () => {
    const m = run('Tom Pendelton came round')
      .find((x) => x.kind === 'person')!;

    expect(m.candidates).toEqual([{ id: 't1', label: 'Tom Pendelton' }]);
  });

  it('finds a place through its alias and prefers the longer match', () => {
    const p = run('tea at the cottage').filter((m) => m.kind === 'place');

    expect(p).toHaveLength(1);
    expect(p[0].text).toBe('the cottage');
  });

  it('reports a season and year without inventing a date', () => {
    expect(run('the party, summer in 1996')
      .find((m) => m.kind === 'date')?.text).toBe('summer in 1996');

    expect(run('we had a lovely time')
      .filter((m) => m.kind === 'date')).toHaveLength(0);
  });

  it('returns nothing for names that are not in the archive', () => {
    expect(run('I spoke to Priya')
      .filter((m) => m.kind === 'person')).toHaveLength(0);
  });
});
