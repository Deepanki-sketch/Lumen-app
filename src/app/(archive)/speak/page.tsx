import { formatTimestamp, type VerificationStatus } from '@/lib/archive/format';
import { requireGraph } from '@/lib/archive/graph';
import { createClient } from '@/lib/supabase/server';
import { SpeakMemoryTool } from '@/components/SpeakMemoryTool';
import { StatusTag } from '@/components/StatusTag';
import { TrailMark } from '@/components/TrailProvider';

type MomentRow = {
  id: string;
  note: string | null;
  captured_at: string;
  status: VerificationStatus;
};

export default async function SpeakMemoryPage() {
  const { ctx, graph } = await requireGraph();
  const supabase = await createClient();

  const { data: moments } = await supabase
    .from('moments')
    .select('id, note, captured_at, status')
    .eq('archive_id', ctx.archiveId)
    .neq('status', 'rejected')
    .not('note', 'is', null)
    .order('captured_at', { ascending: false })
    .limit(10);

  const peopleOptions = graph.people.map((p) => ({
    id: p.id,
    name: p.display_name,
    aliases: p.aliases,
    relationship: p.relationship_label,
  }));

  const placeOptions = graph.places.map((pl) => ({
    id: pl.id,
    name: pl.name,
    aliases: pl.aliases,
  }));

  const savedMoments = (moments ?? []) as MomentRow[];

  return (
    <>
      <TrailMark label="Speak a memory" />

      <header className="page-head">
        <p className="annotation">Share a memory</p>
        <h1>Speak or write a memory</h1>
        <p className="lead secondary">
          Tell a story in your own words without filling out complicated forms. Lumen will gently notice familiar names or places you mention and let you decide what to link.
        </p>
      </header>

      <SpeakMemoryTool people={peopleOptions} places={placeOptions} />

      <section aria-labelledby="saved-spoken-heading" className="archive-section">
        <hr className="rule" />
        <p className="annotation">Your saved words</p>
        <h2 id="saved-spoken-heading">Recent memories shared here</h2>

        {savedMoments.length === 0 ? (
          <p className="secondary">
            No memories have been saved from this page yet.
          </p>
        ) : (
          <ul className="reflection-list">
            {savedMoments.map((m) => (
              <li key={m.id} className="reflection-item">
                <div className="reflection-meta">
                  <StatusTag status={m.status} />
                  <span className="annotation">{formatTimestamp(m.captured_at)}</span>
                </div>
                <p className="reflection-body">{m.note}</p>
                {m.status === 'pending' && (
                  <p className="secondary reflection-note">
                    Waiting for your caregiver&apos;s review before any connections become permanent.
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
