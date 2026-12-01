import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getContext } from '@/lib/auth/context';
import { SignInForm } from './SignInForm';

export default async function SignInPage() {
  if (await getContext()) redirect('/');
  return (
    <main id="main" style={{ maxWidth: '34rem' }}>
      <p className="annotation">Lumen</p>
      <h1>Welcome back.</h1>
      <p className="secondary">Sign in to open your archive. Access is by invitation only.</p>
      <SignInForm />
      <hr className="rule" />
      <nav aria-label="Legal and privacy" className="footer-links secondary">
        <Link href="/privacy">Privacy Policy</Link>
        <Link href="/terms">Terms of Service</Link>
      </nav>
    </main>
  );
}
