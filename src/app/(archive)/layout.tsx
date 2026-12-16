import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getContext } from '@/lib/auth/context';
import { createClient } from '@/lib/supabase/server';
import { SecondaryNav } from '@/components/SecondaryNav';
import { SiteNav } from '@/components/SiteNav';
import { MemoryTrail, TrailProvider } from '@/components/TrailProvider';
import { TextSize } from '@/components/TextSize';
import { signOut } from '@/app/actions/auth';

export default async function ArchiveLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const ctx = await getContext();
  if (!ctx) redirect('/sign-in');

  const supabase = await createClient();
  const { data: archive } = await supabase
    .from('archives')
    .select('owner_name, is_demo')
    .eq('id', ctx.archiveId)
    .maybeSingle();

  const subtitle = archive?.owner_name
    ? `${archive.owner_name}'s personal archive`
    : 'Your personal archive';

  return (
    <TrailProvider>
      <a className="skip" href="#main">
        Skip to content
      </a>

      {archive?.is_demo && (
        <div className="demo-banner" role="region" aria-label="Demonstration notice">
          <div className="demo-banner-inner">
            <span className="demo-badge">Demonstration archive</span>
            <span>
              Fictional personal history of {archive.owner_name} created to demonstrate Lumen.
            </span>
          </div>
        </div>
      )}

      <header className="site-header">
        <div className="inner">
          <div className="masthead-top">
            <Link href="/" className="brand">
              Lumen<small>{subtitle}</small>
            </Link>
            <span className="masthead-edition">
              {ctx.role === 'caregiver' ? 'Caregiver view' : 'Personal edition'}
            </span>
          </div>

          <SiteNav />
        </div>
      </header>

      <SecondaryNav />

      <MemoryTrail />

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
            {ctx.role === 'caregiver' && (
              <Link href="/care" className="btn">
                Caregiver area
              </Link>
            )}

            <form action={signOut}>
              <button type="submit" className="btn">
                Sign out
              </button>
            </form>
          </div>
        </div>
      </footer>
    </TrailProvider>
  );
}
