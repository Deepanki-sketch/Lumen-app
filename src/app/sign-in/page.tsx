import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getContext } from '@/lib/auth/context';
import { SignInForm } from './SignInForm';

export default async function SignInPage() {
  if (await getContext()) redirect('/');
  return (
    <div className="signin-page">
      <a href="#main" className="skip">
        Skip to sign in
      </a>
      <main id="main" className="signin-layout">
        <section className="signin-cover" aria-label="About Lumen">
          <div className="signin-cover-top">
            <p className="signin-eyebrow">Private archival edition</p>
            <h1 className="signin-title">Lumen</h1>
            <p className="signin-tagline">
              Some faces, places, and stories deserve to stay within easy reach.
            </p>
            <p className="signin-lead">
              A personal memory and life-context archive designed to help people revisit familiar people, photographs, places, and recollections without clutter.
            </p>
          </div>

          <dl className="signin-index">
            <div>
              <dt>Primary archive</dt>
              <dd>Home study, People, Photographs, Places, Timeline, Stories album</dd>
            </div>
            <div>
              <dt>Permissions</dt>
              <dd>Invitation-only access separated between daily reading and caregiver curation</dd>
            </div>
            <div>
              <dt>Privacy</dt>
              <dd>Private object storage with per-record verification labels</dd>
            </div>
          </dl>
        </section>

        <section className="signin-panel" aria-label="Sign in">
          <p className="annotation">Archive entry</p>
          <h2>Welcome back.</h2>
          <p className="secondary">
            Sign in with your invited email and password to open the archive.
          </p>
          <SignInForm />
          <hr className="rule" />
          <p className="secondary signin-help">
            Need a password reset? An authorised archive owner can issue a recovery link from Supabase Authentication.
          </p>
          <nav aria-label="Legal and privacy" className="footer-links secondary">
            <Link href="/privacy">Privacy Policy</Link>
            <Link href="/terms">Terms of Service</Link>
          </nav>
        </section>
      </main>
    </div>
  );
}
