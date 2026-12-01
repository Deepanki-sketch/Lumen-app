import Link from 'next/link';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Terms of Service | Lumen',
  description: 'Draft terms of service for the Lumen personal memory archive.',
};

export default function TermsPage() {
  return (
    <div className="legal-shell">
      <header className="site-header">
        <div className="inner">
          <Link href="/" className="brand">
            Lumen<small>Personal memory archive</small>
          </Link>
        </div>
      </header>

      <main id="main">
        <p className="annotation">Legal notice / Draft for review</p>
        <h1>Terms of Service</h1>
        <p className="lead secondary">
          Draft document prepared for demonstration and academic review. A qualified legal adviser must review these terms before any public or clinical deployment.
        </p>

        <hr className="rule" />

        <section className="legal-section">
          <h2>1. Purpose of Lumen</h2>
          <p>
            Lumen is a personal memory and life-context archive intended to help individuals experiencing memory difficulties revisit familiar people, places, events, and photographs with the support of a trusted caregiver.
          </p>
          <p>
            Lumen supports personal reminiscence and context retrieval. Consult qualified clinicians for medical diagnosis, treatment, or healthcare decisions.
          </p>
        </section>

        <section className="legal-section">
          <h2>2. Accounts and roles</h2>
          <p>
            Access to an archive is by invitation only. Public self-registration is disabled. Every account is assigned one of two roles:
          </p>
          <ul className="legal-list">
            <li>
              <strong>Authorised caregiver or archive owner:</strong> creates, organises, verifies, edits, imports, and removes permanent records, and manages member invitations and revocations.
            </li>
            <li>
              <strong>Primary user:</strong> explores the archive safely with read-only access to verified records and may contribute personal recollections or moments, which remain labelled for caregiver review and never alter verified facts automatically.
            </li>
          </ul>
        </section>

        <section className="legal-section">
          <h2>3. Caregiver responsibility and consent</h2>
          <p>
            The archive owner or designated caregiver is responsible for ensuring they have appropriate consent and authority to store photographs, biographical details, and stories of the people included in an archive, and for reviewing suggested dates, locations, or notes before marking them verified.
          </p>
        </section>

        <section className="legal-section">
          <h2>4. Acceptable use</h2>
          <p>
            You agree not to upload unlawful content, attempt to bypass role-based access controls, share caregiver credentials across multiple people, or use automated tools to extract another person&apos;s private archive.
          </p>
        </section>

        <section className="legal-section">
          <h2>5. Demonstration archive</h2>
          <p>
            Where an archive is marked as a demonstration archive, all names, dates, relationships, places, and placeholder plates are fictional and provided solely to illustrate how Lumen works.
          </p>
        </section>

        <section className="legal-section">
          <h2>6. Availability and liability</h2>
          <p>
            During project development and evaluation, Lumen is provided on an as-is basis without warranty of uninterrupted availability. Always keep independent backup copies of irreplaceable family photographs.
          </p>
        </section>

        <hr className="rule" />

        <div className="form-actions">
          <Link href="/" className="btn btn-primary">
            Return to Lumen
          </Link>
          <Link href="/privacy" className="btn">
            Read Privacy Policy
          </Link>
        </div>
      </main>
    </div>
  );
}
