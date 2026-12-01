'use client';

import Link from 'next/link';

export default function ArchiveError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <section aria-labelledby="err-heading" className="archive-section">
      <p className="annotation">Archive notice</p>
      <h1 id="err-heading">This page could not be opened just now.</h1>
      <p className="secondary">
        Nothing in your archive has been changed. You can try again or return to Home.
      </p>
      <div className="form-actions">
        <button type="button" className="btn btn-primary" onClick={reset}>
          Try again
        </button>
        <Link href="/" className="btn">
          Return to Home
        </Link>
      </div>
    </section>
  );
}
