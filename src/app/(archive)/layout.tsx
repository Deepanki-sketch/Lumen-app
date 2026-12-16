import Link from 'next/link';
import { redirect } from 'next/navigation';
import { signOut } from '@/app/actions/auth';
import { HeaderQuickActions } from '@/components/HeaderQuickActions';
import { HomeIntro } from '@/components/HomeIntro';
import { SecondaryNav } from '@/components/SecondaryNav';
import { SiteNav } from '@/components/SiteNav';
import { TextSize } from '@/components/TextSize';
import { MemoryTrail, TrailProvider } from '@/components/TrailProvider';
import { loadGraph } from '@/lib/archive/graph';
import { buildIntroSpotlight } from '@/lib/archive/spotlight';
import { getContext } from '@/lib/auth/context';

export default async function ArchiveLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const ctx = await getContext();
  if (!ctx) redirect('/sign-in');

  const loaded = await loadGraph();
  const ownerName = loaded?.graph.archive.owner_name ?? 'Your personal archive';
  const ownerFirstName = ownerName.trim().split(/\s+/)[0] || ownerName;
  const isDemo = Boolean(loaded?.graph.archive.is_demo);
  const introSpotlight = loaded ? buildIntroSpotlight(loaded.graph) : null;

  return (
    <TrailProvider>
      <a className="skip" href="#main">
        Skip to content
      </a>

      <HomeIntro ownerName={ownerName} spotlight={introSpotlight} />

      {isDemo && (
        <div className="demo-banner" role="region" aria-label="Demonstration notice">
          <div className="demo-banner-inner">
            <span className="demo-badge">Demonstration archive</span>
            <span>
              Fictional personal history of {ownerName} created to demonstrate Lumen.
            </span>
          </div>
        </div>
      )}

      <header className="site-header archive-sticky-header">
        <div className="archive-header-bar">
          <div className="archive-brand-group">
            <Link href="/" className="brand-wordmark">
              Lumen
            </Link>
            <span className="archive-brand-divider" aria-hidden="true" />
            <span className="archive-owner-name">
              {ownerName}
              {ctx.role === 'caregiver' && (
                <span className="archive-role-chip">Caregiver</span>
              )}
            </span>
          </div>

          <SiteNav />

          <HeaderQuickActions ownerFirstName={ownerFirstName} />
        </div>
      </header>

      <SecondaryNav />

      <MemoryTrail />

      <main id="main">{children}</main>

      <footer className="site-footer archive-footer">
        <div className="site-footer-inner">
          <div className="footer-left">
            <p className="footer-archive-note">
              Lumen · Personal Archive of {ownerName} ·{' '}
              {ctx.role === 'caregiver' ? 'Caregiver View' : 'Companion View'}
            </p>
            <TextSize />
            <nav aria-label="Legal and privacy" className="footer-links secondary">
              <Link href="/privacy">Privacy Policy</Link>
              <Link href="/terms">Terms of Service</Link>
            </nav>
          </div>

          <div className="footer-actions">
            {ctx.role === 'caregiver' && (
              <Link href="/care" className="btn btn-on-dark">
                Caregiver area
              </Link>
            )}

            <form action={signOut}>
              <button type="submit" className="btn btn-on-dark">
                Sign out
              </button>
            </form>
          </div>
        </div>
      </footer>
    </TrailProvider>
  );
}
