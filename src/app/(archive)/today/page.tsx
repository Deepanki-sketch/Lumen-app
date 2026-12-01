import { formatTimestamp, type VerificationStatus } from '@/lib/archive/format';
import { requireGraph } from '@/lib/archive/graph';
import { createClient } from '@/lib/supabase/server';
import { RememberTodayTool } from '@/components/RememberTodayTool';
import { StatusTag } from '@/components/StatusTag';
import { TrailMark } from '@/components/TrailProvider';

type MomentRow = {
  id: string;
  note: string | null;
  photo_path: string | null;
  captured_at: string;
  status: VerificationStatus;
};

export default async function RememberTodayPage() {
  const { ctx, graph } = await requireGraph();
  const supabase = await createClient();

  const { data: moments } = await supabase
    .from('moments')
    .select('id, note, photo_path, captured_at, status')
    .eq('archive_id', ctx.archiveId)
    .neq('status', 'rejected')
    .order('captured_at', { ascending: false })
    .limit(15);

  const saved = (moments ?? []) as MomentRow[];

  return (
    <>
      <TrailMark label="Remember today" />

      <header className="page-head">
        <p className="annotation">Capture a new experience</p>
        <h1>Remember today</h1>
        <p className="lead secondary">
          Save a photograph, a spoken or written note, or just a picture on its own. Lumen timestamps each entry automatically and keeps suggested links separate until your caregiver reviews them.
        </p>
      </header>

      <RememberTodayTool
        people={graph.people.map((p) => ({ id: p.id, display_name: p.display_name }))}
        places={graph.places.map((pl) => ({ id: pl.id, name: pl.name }))}
      />

      <section aria-labelledby="today-saved-heading" className="archive-section">
        <hr className="rule" />
        <p className="annotation">Captured entries</p>
        <h2 id="today-saved-heading">Recent moments saved</h2>

        {saved.length === 0 ? (
          <p className="secondary">No new moments have been saved yet.</p>
        ) : (
          <ul className="reflection-list">
            {saved.map((m) => (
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
                      alt="Photograph saved in Remember Today"
                      className="moment-photo"
                    />
                  </div>
                )}
                {m.note && <p className="reflection-body">{m.note}</p>}
                {m.status === 'pending' && (
                  <p className="secondary reflection-note">
                    Waiting for your caregiver&apos;s review.
                  </p>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
