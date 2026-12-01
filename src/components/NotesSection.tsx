import type { ReflectionRow } from '@/lib/archive/connections';
import { ReflectionForm } from './ReflectionForm';
import { ReflectionList } from './ReflectionList';

export function NotesSection({
  target,
  reflections,
  promptLabel = 'Add a personal note here',
  canManage = false,
}: {
  target: { kind: 'photo' | 'person' | 'event' | 'place'; id: string };
  reflections: ReflectionRow[];
  promptLabel?: string;
  canManage?: boolean;
}) {
  return (
    <section aria-labelledby={`notes-heading-${target.id}`} className="archive-section">
      <hr className="rule" />
      <p className="annotation">In-context memories</p>
      <h2 id={`notes-heading-${target.id}`}>Personal notes &amp; reflections</h2>
      <div className="notes-grid">
        <div>
          <ReflectionList reflections={reflections} canManage={canManage} />
        </div>
        <div>
          <ReflectionForm target={target} promptLabel={promptLabel} />
        </div>
      </div>
    </section>
  );
}
