import { formatTimestamp } from '@/lib/archive/format';
import type { ReflectionRow } from '@/lib/archive/connections';
import { ReflectionCareControls } from './CareReviewControls';
import { StatusTag } from './StatusTag';

export function ReflectionList({
  reflections,
  canManage = false,
}: {
  reflections: ReflectionRow[];
  canManage?: boolean;
}) {
  if (reflections.length === 0) {
    return (
      <p className="secondary">
        No personal notes have been added here yet.
      </p>
    );
  }

  return (
    <ul className="reflection-list">
      {reflections.map((item) => (
        <li key={item.id} className="reflection-item">
          <div className="reflection-meta">
            <StatusTag status={item.status} />
            <span className="annotation">{formatTimestamp(item.created_at)}</span>
          </div>
          <p className="reflection-body">{item.body}</p>
          {item.status === 'pending' && (
            <p className="secondary reflection-note">
              Saved as your own recollection. Waiting for your caregiver&apos;s review.
            </p>
          )}
          {canManage && (
            <ReflectionCareControls
              id={item.id}
              initialBody={item.body}
              status={item.status}
            />
          )}
        </li>
      ))}
    </ul>
  );
}
