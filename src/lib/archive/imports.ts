export type ParsedCalendarEvent = {
  uid: string;
  title: string;
  startsOn: string | null;
  startsPrecision: 'day' | 'unknown';
  location: string | null;
  description: string | null;
  duplicateOfExisting: boolean;
};

export type ParsedContact = {
  uid: string;
  displayName: string;
  aliases: string[];
  birthDate: string | null;
  birthPrecision: 'day' | 'unknown';
  notes: string | null;
  duplicateOfExisting: boolean;
};

function unfoldLines(raw: string): string[] {
  const normalized = raw.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  // RFC 5545 / 6350 line folding: newline followed by single space or tab.
  const unfolded = normalized.replace(/\n[ \t]/g, '');
  return unfolded.split('\n').map((l) => l.trimEnd());
}

function unescapeIcsText(val: string): string {
  return val
    .replace(/\\n/gi, ' ')
    .replace(/\\,/g, ',')
    .replace(/\\;/g, ';')
    .replace(/\\\\/g, '\\')
    .trim();
}

function parseCompactDate(raw: string): string | null {
  const clean = raw.trim();
  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})/.exec(clean);
  if (isoMatch) return `${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}`;

  const compactMatch = /^(\d{4})(\d{2})(\d{2})/.exec(clean);
  if (compactMatch) return `${compactMatch[1]}-${compactMatch[2]}-${compactMatch[3]}`;
  return null;
}

export function parseIcsEvents(
  rawText: string,
  existingEvents: Array<{ title: string; starts_on: string | null }> = [],
): ParsedCalendarEvent[] {
  const lines = unfoldLines(rawText);
  const existingKeys = new Set(
    existingEvents.map(
      (e) => `${e.title.trim().toLowerCase()}::${e.starts_on ?? ''}`,
    ),
  );

  const parsed: ParsedCalendarEvent[] = [];
  let inEvent = false;
  let current: Record<string, string> = {};

  for (const line of lines) {
    if (line === 'BEGIN:VEVENT') {
      inEvent = true;
      current = {};
      continue;
    }
    if (line === 'END:VEVENT') {
      if (inEvent) {
        const title = unescapeIcsText(current.SUMMARY ?? '').slice(0, 160);
        if (title) {
          const startsOn = current.DTSTART ? parseCompactDate(current.DTSTART) : null;
          const key = `${title.toLowerCase()}::${startsOn ?? ''}`;
          parsed.push({
            uid: current.UID || `ics-${parsed.length + 1}`,
            title,
            startsOn,
            startsPrecision: startsOn ? 'day' : 'unknown',
            location: current.LOCATION ? unescapeIcsText(current.LOCATION).slice(0, 160) : null,
            description: current.DESCRIPTION
              ? unescapeIcsText(current.DESCRIPTION).slice(0, 2000)
              : null,
            duplicateOfExisting: existingKeys.has(key),
          });
          existingKeys.add(key);
        }
      }
      inEvent = false;
      current = {};
      continue;
    }
    if (!inEvent) continue;

    const colonIdx = line.indexOf(':');
    if (colonIdx <= 0) continue;
    const rawProp = line.slice(0, colonIdx).toUpperCase();
    const propName = rawProp.split(';')[0];
    const value = line.slice(colonIdx + 1);
    current[propName] = value;
  }

  return parsed;
}

export function parseVcfContacts(
  rawText: string,
  existingPeople: Array<{ display_name: string }> = [],
): ParsedContact[] {
  const lines = unfoldLines(rawText);
  const existingNames = new Set(
    existingPeople.map((p) => p.display_name.trim().toLowerCase()),
  );

  const parsed: ParsedContact[] = [];
  let inCard = false;
  let current: Record<string, string> = {};

  for (const line of lines) {
    if (line.toUpperCase() === 'BEGIN:VCARD') {
      inCard = true;
      current = {};
      continue;
    }
    if (line.toUpperCase() === 'END:VCARD') {
      if (inCard) {
        let displayName = unescapeIcsText(current.FN ?? '').slice(0, 120);
        if (!displayName && current.N) {
          const parts = current.N.split(';')
            .slice(0, 2)
            .reverse()
            .map((s) => s.trim())
            .filter(Boolean);
          displayName = parts.join(' ').slice(0, 120);
        }

        if (displayName) {
          const birthDate = current.BDAY ? parseCompactDate(current.BDAY) : null;
          const aliases = current.NICKNAME
            ? current.NICKNAME.split(',')
                .map((s) => unescapeIcsText(s))
                .filter(Boolean)
                .slice(0, 10)
            : [];
          const normalizedName = displayName.toLowerCase();

          parsed.push({
            uid: current.UID || `vcf-${parsed.length + 1}`,
            displayName,
            aliases,
            birthDate,
            birthPrecision: birthDate ? 'day' : 'unknown',
            notes: current.NOTE ? unescapeIcsText(current.NOTE).slice(0, 2000) : null,
            duplicateOfExisting: existingNames.has(normalizedName),
          });
          existingNames.add(normalizedName);
        }
      }
      inCard = false;
      current = {};
      continue;
    }
    if (!inCard) continue;

    const colonIdx = line.indexOf(':');
    if (colonIdx <= 0) continue;
    const rawProp = line.slice(0, colonIdx).toUpperCase();
    const propName = rawProp.split(';')[0];
    const value = line.slice(colonIdx + 1);
    current[propName] = value;
  }

  return parsed;
}
