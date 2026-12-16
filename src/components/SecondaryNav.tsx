'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const SECONDARY_ITEMS = [
  { href: '/stories', label: 'Stories album' },
  { href: '/speak', label: 'Speak a memory' },
  { href: '/today', label: 'Remember today' },
  { href: '/search', label: 'Search archive' },
];

export function SecondaryNav() {
  const path = usePathname();

  return (
    <nav aria-label="Memory tools" className="secondary-nav-wrap">
      <div className="secondary-nav-inner">
        <span className="secondary-nav-label">Memory tools</span>
        <ul className="secondary-nav">
          {SECONDARY_ITEMS.map(({ href, label }) => {
            const active = path.startsWith(href);
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={active ? 'page' : undefined}
                >
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </nav>
  );
}
