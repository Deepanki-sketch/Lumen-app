import Link from 'next/link';

export default function ArchiveNotFound() {
  return (
    <section aria-labelledby="missing-heading" className="archive-section">
      <p className="annotation">Record not found</p>
      <h1 id="missing-heading">That record is not in this archive.</h1>
      <p className="secondary">
        The link may be incomplete, or the item may belong to a different archive.
      </p>
      <div className="form-actions">
        <Link href="/" className="btn btn-primary">
          Return to Home
        </Link>
        <Link href="/people" className="btn">
          Browse People
        </Link>
      </div>
    </section>
  );
}
