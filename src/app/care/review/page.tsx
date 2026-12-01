import Link from 'next/link';
import { requireCaregiver } from '@/lib/auth/context';
import { formatTimestamp, type VerificationStatus } from '@/lib/archive/format';
import { loadGraph } from '@/lib/archive/graph';
import { createClient } from '@/lib/supabase/server';
import {
  MomentCareControls,
  ReflectionCareControls,
  SuggestionCareControls,
} from '@/components/CareReviewControls';
import { StatusTag } from '@/components/StatusTag';

type MomentRow = {
  id: string;
  note: string | null;
  photo_path: string | null;
  captured_at: string;
  status: VerificationStatus;
};

type SuggestionRow = {
  id: string;
  kind: string;
  origin: string;
  subject_table: string;
  subject_id: string | null;
  target_table: string | null;
  target_id: string | null;
  payload: Record<string, unknown>;
  status: string;
  created_at: string;
};

export default async function CareReviewPage() {
  const ctx = await requireCaregiver();
  const loaded = await loadGraph();
  const supabase = await createClient();

  const [
    { data: allReflections },
    { data: allMoments },
    { data: suggestions },
  ] = await Promise.all([
    supabase
      .from('reflections')
      .select('id, body, photo_id, person_id, event_id, place_id, status, created_at')
      .eq('archive_id', ctx.archiveId)
      .order('created_at', { ascending: false }),
    supabase
      .from('moments')
      .select('id, note, photo_path, captured_at, status')
      .eq('archive_id', ctx.archiveId)
      .order('captured_at', { ascending: false }),
    supabase
      .from('suggestions')
      .select('id, kind, origin, subject_table, subject_id, target_table, target_id, payload, status, created_at')
      .eq('archive_id', ctx.archiveId)
      .eq('status', 'pending')
      .order('created_at', { ascending: false }),
  ]);

  const graph = loaded?.graph;
  const peopleById = new Map(graph?.people.map((p) => [p.id, p]) ?? []);
  const placesById = new Map(graph?.places.map((p) => [p.id, p]) ?? []);
  const eventsById = new Map(graph?.events.map((e) => [e.id, e]) ?? []);
  const photosById = new Map(graph?.photos.map((ph) => [ph.id, ph]) ?? []);

  function describeReflectionTarget(r: {
    photo_id: string | null;
    person_id: string | null;
    event_id: string | null;
    place_id: string | null;
  }): { label: string; href: string } {
    if (r.photo_id) {
      return {
        label: photosById.get(r.photo_id)?.title ?? 'Photograph',
        href: `/photographs/${r.photo_id}`,
      };
    }
    if (r.person_id) {
      return {
        label: peopleById.get(r.person_id)?.display_name ?? 'Person',
        href: `/people/${r.person_id}`,
      };
    }
    if (r.event_id) {
      return {
        label: eventsById.get(r.event_id)?.title ?? 'Event',
        href: `/events/${r.event_id}`,
      };
    }
    return {
      label: (r.place_id && placesById.get(r.place_id)?.name) || 'Place',
      href: r.place_id ? `/places/${r.place_id}` : '/',
    };
  }

  function describeSuggestionTarget(s: SuggestionRow): string {
    const parts: string[] = [];
    if (typeof s.payload?.mention === 'string') {
      parts.push(`Mention: "${s.payload.mention}"`);
    }
    if (s.target_table === 'people' && s.target_id) {
      const person = peopleById.get(s.target_id);
      if (person) parts.push(`Suggested person: ${person.display_name}`);
    }
    if (s.target_table === 'places' && s.target_id) {
      const place = placesById.get(s.target_id);
      if (place) parts.push(`Suggested place: ${place.name}`);
    }
    if (s.payload?.uncertain) {
      parts.push('Marked uncertain by contributor');
    }
    if (typeof s.payload?.summary === 'string') {
      parts.push(s.payload.summary);
    }
    return parts.join(' / ') || 'Archive link suggestion';
  }

  const reflections = allReflections ?? [];
  const pendingReflections = reflections.filter((r) => r.status === 'pending');
  const otherReflections = reflections.filter((r) => r.status !== 'pending');
  const moments = (allMoments ?? []) as MomentRow[];
  const pendingSuggestions = (suggestions ?? []) as SuggestionRow[];

  return (
    <>
      <header className="page-head">
        <p className="annotation">Caregiver review</p>
        <h1>Review queue &amp; notes</h1>
        <p className="lead secondary">
          Approve, edit, mark uncertain, or remove personal reflections, spoken moments, and suggested links.
        </p>
      </header>

      <section aria-labelledby="queue-suggestions-heading" className="archive-section">
        <hr className="rule" />
        <p className="annotation">Connections</p>
        <h2 id="queue-suggestions-heading">
          Suggested links awaiting review ({pendingSuggestions.length})
        </h2>

        {pendingSuggestions.length === 0 ? (
          <p className="secondary">No pending suggestions right now.</p>
        ) : (
          <ul className="reflection-list">
            {pendingSuggestions.map((s) => (
              <li key={s.id} className="reflection-item">
                <div className="reflection-meta">
                  <StatusTag status={s.origin === 'face_model' ? 'ai_suggested' : 'pending'} />
                  <span className="annotation">
                    {s.kind} / {s.origin} / {formatTimestamp(s.created_at)}
                  </span>
                </div>
                <p className="reflection-body">{describeSuggestionTarget(s)}</p>
                <SuggestionCareControls id={s.id} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="queue-pending-ref" className="archive-section">
        <hr className="rule" />
        <p className="annotation">In-context notes</p>
        <h2 id="queue-pending-ref">
          Pending personal reflections ({pendingReflections.length})
        </h2>

        {pendingReflections.length === 0 ? (
          <p className="secondary">No personal reflections are waiting for review.</p>
        ) : (
          <ul className="reflection-list">
            {pendingReflections.map((r) => {
              const target = describeReflectionTarget(r);
              return (
                <li key={r.id} className="reflection-item">
                  <div className="reflection-meta">
                    <StatusTag status={r.status} />
                    <span className="annotation">
                      Attached to <Link href={target.href}>{target.label}</Link> / {formatTimestamp(r.created_at)}
                    </span>
                  </div>
                  <p className="reflection-body">{r.body}</p>
                  <ReflectionCareControls id={r.id} initialBody={r.body} status={r.status} />
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section aria-labelledby="queue-moments" className="archive-section">
        <hr className="rule" />
        <p className="annotation">Spoken &amp; today entries</p>
        <h2 id="queue-moments">Shared memories &amp; moments ({moments.length})</h2>

        {moments.length === 0 ? (
          <p className="secondary">No shared moments recorded yet.</p>
        ) : (
          <ul className="reflection-list">
            {moments.map((m) => (
              <li key={m.id} className="reflection-item">
                <div className="reflection-meta">
                  <StatusTag status={m.status} />
                  <span className="annotation">{formatTimestamp(m.captured_at)}</span>
                </div>
                {m.photo_path && (
                  <div className="moment-photo-wrap">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={`/media/moment/${m.id}?variant=thumb`}
                      alt="Photograph captured in Remember Today"
                      className="moment-photo"
                    />
                  </div>
                )}
                <p className="reflection-body">
                  {m.note ?? '(Photograph saved without text note)'}
                </p>
                <MomentCareControls
                  id={m.id}
                  initialNote={m.note ?? ''}
                  status={m.status}
                />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="queue-all-ref" className="archive-section">
        <hr className="rule" />
        <p className="annotation">Archive notes</p>
        <h2 id="queue-all-ref">Reviewed reflections ({otherReflections.length})</h2>

        {otherReflections.length === 0 ? (
          <p className="secondary">No reviewed reflections yet.</p>
        ) : (
          <ul className="reflection-list">
            {otherReflections.map((r) => {
              const target = describeReflectionTarget(r);
              return (
                <li key={r.id} className="reflection-item">
                  <div className="reflection-meta">
                    <StatusTag status={r.status} />
                    <span className="annotation">
                      <Link href={target.href}>{target.label}</Link> / {formatTimestamp(r.created_at)}
                    </span>
                  </div>
                  <p className="reflection-body">{r.body}</p>
                  <ReflectionCareControls id={r.id} initialBody={r.body} status={r.status} />
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </>
  );
}
