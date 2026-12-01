import Link from 'next/link';
import { requireCaregiver } from '@/lib/auth/context';
import { formatTimestamp } from '@/lib/archive/format';
import { createClient } from '@/lib/supabase/server';
import { SuggestionCareControls } from '@/components/CareReviewControls';
import { StatusTag } from '@/components/StatusTag';

export default async function CareFacesPage() {
  const ctx = await requireCaregiver();
  const supabase = await createClient();

  const { data: faceSuggestions } = await supabase
    .from('suggestions')
    .select('id, status, payload, created_at')
    .eq('archive_id', ctx.archiveId)
    .eq('kind', 'face_group')
    .order('created_at', { ascending: false });

  const items = faceSuggestions ?? [];

  return (
    <>
      <header className="page-head">
        <p className="annotation">Caregiver studio / Biometric privacy</p>
        <h1>Optional face grouping</h1>
        <p className="lead secondary">
          Off by default. Lumen never assigns a person&apos;s identity from visual similarity and never performs silent facial recognition.
        </p>
      </header>

      <section className="care-panel" aria-labelledby="face-status-heading">
        <div className="detail-title-bar">
          <h2 id="face-status-heading">Current setting: Disabled by default</h2>
          <StatusTag status="uncertain" />
        </div>
        <p>
          Automated face clustering is <strong>not active</strong> in this version of Lumen. On-device neural face detection models are omitted so no biometric vectors are extracted, stored, or sent over the network.
        </p>
        <p className="secondary">
          Why this section is future-ready: if you later choose to enable an on-device grouping model, candidate photo clusters would appear here strictly as unlabelled visual groups awaiting explicit caregiver confirmation or rejection before any person link is created.
        </p>
        <div className="form-actions">
          <button type="button" className="btn" disabled aria-describedby="face-disabled-note">
            Enable on-device clustering (Future capability)
          </button>
        </div>
        <p id="face-disabled-note" className="secondary">
          Disabled until an explicit, audited on-device model is installed. You can tag people manually at any time under{' '}
          <Link href="/care/photographs">Photographs</Link>.
        </p>
      </section>

      <section aria-labelledby="face-queue-heading" className="archive-section">
        <hr className="rule" />
        <p className="annotation">Review workflow</p>
        <h2 id="face-queue-heading">Pending face-group suggestions ({items.length})</h2>
        {items.length === 0 ? (
          <p className="secondary">
            No face-group suggestions are present. Because face clustering is off by default, no biometric data has been generated.
          </p>
        ) : (
          <ul className="reflection-list">
            {items.map((item) => (
              <li key={item.id} className="reflection-item">
                <div className="reflection-meta">
                  <StatusTag status="ai_suggested" />
                  <span className="annotation">{formatTimestamp(item.created_at)}</span>
                </div>
                <p className="reflection-body">
                  {typeof (item.payload as Record<string, unknown>)?.summary === 'string'
                    ? String((item.payload as Record<string, unknown>).summary)
                    : 'Unconfirmed face group awaiting caregiver confirmation or rejection.'}
                </p>
                {item.status === 'pending' && <SuggestionCareControls id={item.id} />}
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
