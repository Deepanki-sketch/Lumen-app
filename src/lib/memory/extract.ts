
export type Known = { id: string; name: string; aliases?: string[] };
export type Candidate = { id: string; label: string };
export type Mention = {
  kind: 'person' | 'place' | 'date' | 'activity';
  text: string;
  start: number;
  end: number;
  candidates: Candidate[];
};

const ACTIVITIES = ['tea','coffee','chess','lunch','dinner','breakfast','walk','picnic','sailing',
  'party','visit','painting','sketching','gardening'];
const DAYS = 'monday|tuesday|wednesday|thursday|friday|saturday|sunday';

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const bounded = (p: string) => new RegExp(`(?<![\\p{L}\\p{N}])${p}(?![\\p{L}\\p{N}])`, 'giu');

function phrases(k: Known, kind: 'person' | 'place'): string[] {
  const out = new Set<string>();
  const add = (s?: string) => {
    const t = s?.trim();
    if (t && t.length >= 2) out.add(t);
  };

  add(k.name);
  k.aliases?.forEach(add);

  if (kind === 'person') {
    add(k.name.replace(/^(dr|mr|mrs|ms|miss|prof)\.?\s+/i, '').split(/\s+/)[0]);
  }

  if (kind === 'place') {
    [...out].forEach((p) => {
      const s = p.replace(/^the\s+/i, '');
      if (s !== p) add(s);
    });
  }

  return [...out];
}

type Hit = {
  kind: Mention['kind'];
  start: number;
  end: number;
  text: string;
  c?: Candidate;
};

export function extractMentions(
  text: string,
  people: Known[],
  places: Known[],
): Mention[] {
  const hits: Hit[] = [];

  const scan = (list: Known[], kind: 'person' | 'place') => {
    for (const k of list) {
      for (const p of phrases(k, kind)) {
        for (const m of text.matchAll(bounded(esc(p)))) {
          hits.push({
            kind,
            start: m.index!,
            end: m.index! + m[0].length,
            text: m[0],
            c: { id: k.id, label: k.name },
          });
        }
      }
    }
  };

  scan(people, 'person');
  scan(places, 'place');

  // Group identical spans so a shared first name yields several candidates.
  const groups = new Map<string, Hit[]>();

  for (const h of hits) {
    const key = `${h.kind}:${h.start}:${h.end}`;
    groups.set(key, [...(groups.get(key) ?? []), h]);
  }

  const accepted: Mention[] = [];

  const overlaps = (s: number, e: number) =>
    accepted.some((a) => s < a.end && e > a.start);

  const ordered = [...groups.values()].sort((a, b) =>
    (b[0].end - b[0].start) - (a[0].end - a[0].start) ||
    a[0].start - b[0].start
  );

  for (const g of ordered) {
    const { kind, start, end, text: t } = g[0];
    if (overlaps(start, end)) continue;

    const seen = new Set<string>();
    const candidates = g.flatMap((h) =>
      h.c && !seen.has(h.c.id) && seen.add(h.c.id) ? [h.c] : []
    );

    accepted.push({ kind, text: t, start, end, candidates });
  }

  // Dates and activities are mentions only, not stored dates.
  const free = (re: RegExp, kind: 'date' | 'activity') => {
    for (const m of text.matchAll(re)) {
      const start = m.index!;
      const end = start + m[0].length;

      if (!overlaps(start, end)) {
        accepted.push({ kind, text: m[0], start, end, candidates: [] });
      }
    }
  };

  free(/(?<![\p{L}])(?:spring|summer|autumn|fall|winter)(?:\s+(?:of|in))?\s+(?:19|20)\d{2}(?!\d)/giu, 'date');
  free(/(?<!\d)(?:19|20)\d{2}(?!\d)/g, 'date');
  free(new RegExp(`(?<![\\p{L}])(?:this|last|on)\\s+(?:${DAYS})(?![\\p{L}])`, 'giu'), 'date');
  free(bounded(`(?:${ACTIVITIES.join('|')})`), 'activity');

  return accepted.sort((a, b) => a.start - b.start);
}
