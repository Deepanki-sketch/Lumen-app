import Link from 'next/link';
import { requireCaregiver } from '@/lib/auth/context';
import { formatTimestamp } from '@/lib/archive/format';
import { createClient } from '@/lib/supabase/server';

const PAGE_SIZE = 40;

const TABLE_LABELS: Record<string, string> = {
  people: 'Person',
  places: 'Place',
  events: 'Event',
  photos: 'Photograph',
  photo_metadata: 'Photo metadata',
  photo_people: 'Person in photograph',
  event_people: 'Person in event',
  person_relations: 'Relationship',
  reflections: 'Personal reflection',
  moments: 'Shared moment',
  suggestions: 'Suggestion',
  archive_members: 'Archive access',
  invitations: 'Invitation',
};

const ACTION_LABELS: Record<string, string> = {
  insert: 'Added',
  update: 'Updated',
  delete: 'Removed',
  invite_accepted: 'Invitation accepted',
  invite_revoked: 'Invitation revoked',
  member_revoked: 'Access revoked',
};

function summarizeRecord(
  before: Record<string, unknown> | null,
  after: Record<string, unknown> | null,
): string {
  const rec = after ?? before ?? {};
  const candidates = [
    rec.display_name,
    rec.title,
    rec.name,
    rec.email,
    rec.label,
    rec.body,
    rec.note,
    rec.kind,
  ];
  for (const val of candidates) {
    if (typeof val === 'string' && val.trim()) {
      return val.trim().slice(0, 120);
    }
  }
  return typeof rec.id === 'string' ? rec.id : 'Record change';
}

export default async function CareActivityPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const ctx = await requireCaregiver();
  const { page: rawPage } = await searchParams;
  const page = Math.max(1, Number.parseInt(rawPage ?? '1', 10) || 1);
  const from = (page - 1) * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;

  const supabase = await createClient();
  const [{ data: logs, count }, { data: members }] = await Promise.all([
    supabase
      .from('audit_logs')
      .select('id, actor_id, action, table_name, record_id, before, after, at', { count: 'exact' })
      .eq('archive_id', ctx.archiveId)
      .order('at', { ascending: false })
      .range(from, to),
    supabase
      .from('archive_members')
      .select('user_id, role, is_owner')
      .eq('archive_id', ctx.archiveId),
  ]);

  const roleByUser = new Map(
    (members ?? []).map((m) => [
      m.user_id,
      m.is_owner ? 'Owner (caregiver)' : m.role === 'caregiver' ? 'Caregiver' : 'Primary user',
    ]),
  );

  const rows = logs ?? [];
  const totalCount = count ?? 0;
  const hasNext = from + rows.length < totalCount;

  return (
    <>
      <header className="page-head">
        <p className="annotation">Audit trail</p>
        <h1>Activity history</h1>
        <p className="lead secondary">
          Every change to archive records, reflections, suggestions, imports, and permissions is recorded automatically below.
        </p>
      </header>

      <hr className="rule" />

      {rows.length === 0 ? (
        <p className="secondary">No audit entries recorded yet.</p>
      ) : (
        <ol className="ledger-list">
          {rows.map((row) => {
            const actorLabel = !row.actor_id
              ? 'System / Demonstration seed'
              : roleByUser.get(row.actor_id) ?? `User ${row.actor_id.slice(0, 8)}`;

            return (
              <li key={row.id} className="ledger-row">
                <div className="ledger-date">
                  <span className="annotation">{formatTimestamp(row.at)}</span>
                  <span className="secondary ledger-kind">{actorLabel}</span>
                </div>
                <div className="ledger-body">
                  <div className="ledger-title-row">
                    <h2>
                      {ACTION_LABELS[row.action] ?? row.action}:{' '}
                      {TABLE_LABELS[row.table_name] ?? row.table_name}
                    </h2>
                  </div>
                  <p>
                    {summarizeRecord(
                      row.before as Record<string, unknown> | null,
                      row.after as Record<string, unknown> | null,
                    )}
                  </p>
                </div>
              </li>
            );
          })}
        </ol>
      )}

      <div className="form-actions" style={{ marginTop: '2rem' }}>
        {page > 1 && (
          <Link href={`/care/activity?page=${page - 1}`} className="btn">
            Newer entries
          </Link>
        )}
        {hasNext && (
          <Link href={`/care/activity?page=${page + 1}`} className="btn">
            Older entries
          </Link>
        )}
      </div>
    </>
  );
}
