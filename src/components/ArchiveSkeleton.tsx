export function ArchiveSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="skeleton-stack" aria-label="Loading archive content" role="status">
      <div className="skeleton-block skeleton-sm" />
      <div className="skeleton-block skeleton-title" />
      <div className="skeleton-block skeleton-line" />
      <hr className="rule" />
      <div className="skeleton-grid">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="skeleton-block skeleton-plate" />
        ))}
      </div>
    </div>
  );
}
