import Link from 'next/link';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Privacy Policy | Lumen',
  description: 'Draft privacy policy detailing data storage, third parties, retention, deletion, and biometric protections in Lumen.',
};

export default function PrivacyPage() {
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
        <p className="annotation">Privacy &amp; data stewardship / Draft for review</p>
        <h1>Privacy Policy</h1>
        <p className="lead secondary">
          Draft document prepared for demonstration and academic review. A qualified privacy or legal specialist must review this policy before real-world use.
        </p>

        <hr className="rule" />

        <section className="legal-section">
          <h2>1. Personal data we store</h2>
          <ul className="legal-list">
            <li>
              <strong>Account details:</strong> email address, user identifier, assigned role (primary user or caregiver), invitation history, and access grant or revocation timestamps.
            </li>
            <li>
              <strong>Archive records:</strong> names, relationships, optional birth dates, places (names, notes, optional coordinates), events, and verification status labels.
            </li>
            <li>
              <strong>Photographs and metadata:</strong> uploaded JPEG, PNG, or WebP images, resized thumbnails, and available EXIF fields such as camera model, capture timestamp, and GPS coordinates kept separately from upload dates.
            </li>
            <li>
              <strong>Personal reflections and moments:</strong> written or transcribed notes contributed inside the archive, marked with authorship and review status.
            </li>
            <li>
              <strong>Audit trail:</strong> caregiver-visible history recording when archive records or permissions are created, changed, approved, or deleted.
            </li>
            <li>
              <strong>Device display preferences:</strong> a cookie named <code>lumen_text</code> stores your text-size setting; browser <code>sessionStorage</code> keeps your current Memory Trail breadcrumbs and tracks whether the introduction has opened during the current session; browser <code>localStorage</code> saves your optional motion-pause preference.
            </li>
          </ul>
        </section>

        <section className="legal-section">
          <h2>2. Where data is stored and how it is protected</h2>
          <p>
            Archive data is stored in PostgreSQL and private object storage (bucket <code>archive-media</code>) managed via Supabase. Photographs are never exposed on predictable public URLs; every image request checks an active authenticated session and archive membership via Row Level Security.
          </p>
        </section>

        <section className="legal-section">
          <h2>3. Third-party services that receive data</h2>
          <ul className="legal-list">
            <li>
              <strong>Supabase:</strong> processes authentication sessions, relational archive data, and private photograph storage.
            </li>
            <li>
              <strong>Hosting provider (Vercel, when deployed):</strong> processes HTTPS web requests and server-rendered pages.
            </li>
            <li>
              <strong>Browser speech services (optional voice dictation):</strong> if you choose to dictate a note using voice input in Chrome or Safari, audio is processed by your browser vendor&apos;s speech recognition servers. Typing notes never uses external speech services, and Firefox does not enable browser voice dictation.
            </li>
            <li>
              <strong>Typography:</strong> Instrument Serif and Atkinson Hyperlegible font files are bundled at build time via <code>next/font/google</code>, so visitors do not send runtime font requests to Google servers.
            </li>
            <li>
              <strong>No silent messaging surveillance:</strong> Lumen never accesses WhatsApp, iMessage, SMS, or private photo libraries in the background. Any calendar or contact import requires explicit caregiver file selection and confirmation.
            </li>
          </ul>
        </section>

        <section className="legal-section">
          <h2>4. Biometric privacy and face grouping</h2>
          <p>
            Lumen does not run automatic facial recognition and never assigns a person&apos;s identity based on visual similarity. Any future face-grouping aid remains disabled by default, requires explicit caregiver confirmation before linking any identity, and may be turned off at any time.
          </p>
        </section>

        <section className="legal-section">
          <h2>5. Retention and deletion</h2>
          <p>
            Archive records remain stored for as long as the archive is active. Authorised caregivers can edit or delete individual photographs, reflections, people, places, or events at any time. Deleting a photograph removes both its database row and stored files from the private bucket.
          </p>
        </section>

        <hr className="rule" />

        <div className="form-actions">
          <Link href="/" className="btn btn-primary">
            Return to Lumen
          </Link>
          <Link href="/terms" className="btn">
            Read Terms of Service
          </Link>
        </div>
      </main>
    </div>
  );
}
