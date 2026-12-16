import Link from 'next/link';
import { requireCaregiver } from '@/lib/auth/context';
import { loadGraph } from '@/lib/archive/graph';
import { createClient } from '@/lib/supabase/server';

export default async function CareOverviewPage() {
  const ctx = await requireCaregiver();
  const loaded = await loadGraph();
  const supabase = await createClient();

  const [
    { count: pendingRefCount },
    { count: pendingMomCount },
    { count: pendingSugCount },
    { count: auditCount },
  ] = await Promise.all([
    supabase
      .from('reflections')
      .select('*', { count: 'exact', head: true })
      .eq('archive_id', ctx.archiveId)
      .eq('status', 'pending'),
    supabase
      .from('moments')
      .select('*', { count: 'exact', head: true })
      .eq('archive_id', ctx.archiveId)
      .eq('status', 'pending'),
    supabase
      .from('suggestions')
      .select('*', { count: 'exact', head: true })
      .eq('archive_id', ctx.archiveId)
      .eq('status', 'pending'),
    supabase
      .from('audit_logs')
      .select('*', { count: 'exact', head: true })
      .eq('archive_id', ctx.archiveId),
  ]);

  const graph = loaded?.graph;
  const photosMissingDate = graph
    ? graph.photos.filter((p) => p.taken_precision === 'unknown' || !p.taken_on).length
    : 0;
  const photosMissingPlace = graph
    ? graph.photos.filter((p) => !p.place_id).length
    : 0;

  return (
    <>
      <header className="page-head">
        <p className="annotation">Caregiver studio / Overview</p>
        <h1>{graph?.archive.owner_name ?? 'Personal'} archive management</h1>
        <p className="lead secondary">
          Review recollections shared by the primary user, verify dates and connections, manage records, and inspect audit history.
        </p>
      </header>

      <section className="care-summary-grid" aria-label="Archive review summary">
        <div className="care-panel">
          <p className="annotation">Waiting for review</p>
          <h2>Review queue</h2>
          <dl className="home-counts">
            <div>
              <dt>Personal reflections</dt>
              <dd>{pendingRefCount ?? 0} pending</dd>
            </div>
            <div>
              <dt>Spoken or daily moments</dt>
              <dd>{pendingMomCount ?? 0} pending</dd>
            </div>
            <div>
              <dt>Suggested links &amp; dates</dt>
              <dd>{pendingSugCount ?? 0} pending</dd>
            </div>
          </dl>
          <div className="form-actions">
            <Link href="/care/review" className="btn btn-primary">
              Open review queue
            </Link>
          </div>
        </div>

        <div className="care-panel">
          <p className="annotation">Archive records</p>
          <h2>Catalogue summary</h2>
          <dl className="home-counts">
            <div>
              <dt>People</dt>
              <dd>
                <Link href="/care/people">{graph?.people.length ?? 0} manage</Link>
              </dd>
            </div>
            <div>
              <dt>Photographs</dt>
              <dd>
                <Link href="/care/photographs">{graph?.photos.length ?? 0} manage</Link>
              </dd>
            </div>
            <div>
              <dt>Places</dt>
              <dd>
                <Link href="/care/places">{graph?.places.length ?? 0} manage</Link>
              </dd>
            </div>
            <div>
              <dt>Events</dt>
              <dd>
                <Link href="/care/events">{graph?.events.length ?? 0} manage</Link>
              </dd>
            </div>
          </dl>
        </div>

        <div className="care-panel">
          <p className="annotation">Attention notes</p>
          <h2>Metadata &amp; audit trail</h2>
          <dl className="home-counts">
            <div>
              <dt>Photos without date</dt>
              <dd>{photosMissingDate}</dd>
            </div>
            <div>
              <dt>Photos without place</dt>
              <dd>{photosMissingPlace}</dd>
            </div>
            <div>
              <dt>Recorded audit events</dt>
              <dd>{auditCount ?? 0}</dd>
            </div>
          </dl>
          <div className="form-actions">
            <Link href="/care/activity" className="btn">
              Inspect activity history
            </Link>
          </div>
        </div>

        <div className="care-panel">
          <p className="annotation">Stewardship &amp; privacy</p>
          <h2>Imports, privacy &amp; access</h2>
          <dl className="home-counts">
            <div>
              <dt>Calendars, contacts &amp; family photos</dt>
              <dd>
                <Link href="/care/imports">Import manager</Link>
              </dd>
            </div>
            <div>
              <dt>Biometric settings</dt>
              <dd>
                <Link href="/care/faces">Face groups (off)</Link>
              </dd>
            </div>
            <div>
              <dt>Members &amp; invitations</dt>
              <dd>
                <Link href="/care/access">Manage access</Link>
              </dd>
            </div>
          </dl>
        </div>
      </section>
    </>
  );
}
