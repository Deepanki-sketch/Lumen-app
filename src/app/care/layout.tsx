import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getContext } from '@/lib/auth/context';
import { createClient } from '@/lib/supabase/server';
import { signOut } from '@/app/actions/auth';
import { CareNav } from '@/components/CareNav';
import { TextSize } from '@/components/TextSize';

export default async function CareLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const ctx = await getContext();
  if (!ctx) redirect('/sign-in');

  if (ctx.role !== 'caregiver') {
    return (
      <main id="main">
        <p className="annotation">Restricted area</p>
        <h1>Caregiver access only</h1>
        <p className="lead secondary">
          Only an authorised caregiver can open archive management and editing tools. Nothing has been changed.
        </p>
        <Link href="/" className="btn btn-primary">
          Return to your archive
        </Link>
      </main>
    );
  }

  const supabase = await createClient();
  const { data: archive } = await supabase
    .from('archives')
    .select('owner_name, is_demo')
    .eq('id', ctx.archiveId)
    .maybeSingle();

  return (
    <>
      <a className="skip" href="#main">
        Skip to content
      </a>

      {archive?.is_demo && (
        <div className="demo-banner" role="region" aria-label="Demonstration notice">
          <div className="demo-banner-inner">
            <span className="demo-badge">Demonstration archive</span>
            <span>
              Caregiver studio for {archive.owner_name} (fictional demonstration data).
            </span>
          </div>
        </div>
      )}

      <header className="site-header site-header-care">
        <div className="inner">
          <div className="care-header-top">
            <Link href="/care" className="brand">
              Lumen<small>Caregiver studio / {archive?.owner_name ?? 'Archive'}</small>
            </Link>
            <Link href="/" className="btn btn-on-dark">
              View primary archive
            </Link>
          </div>
          <CareNav />
        </div>
      </header>

      <main id="main">{children}</main>

      <footer className="site-footer">
        <div className="site-footer-inner">
          <div className="footer-left">
            <TextSize />
            <nav aria-label="Legal and privacy" className="footer-links secondary">
              <Link href="/privacy">Privacy Policy</Link>
              <Link href="/terms">Terms of Service</Link>
            </nav>
          </div>

          <div className="footer-actions">
            <Link href="/" className="btn">
              Primary archive view
            </Link>
            <form action={signOut}>
              <button type="submit" className="btn">
                Sign out
              </button>
            </form>
          </div>
        </div>
      </footer>
    </>
  );
}
