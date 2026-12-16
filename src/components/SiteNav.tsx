'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const ITEMS = [
  { href: '/', label: 'Home' },
  { href: '/people', label: 'People' },
  { href: '/photographs', label: 'Photographs' },
  { href: '/places', label: 'Places' },
  { href: '/timeline', label: 'Timeline' },
];

export function SiteNav() {
  const path = usePathname();

  return (
    <nav aria-label="Archive sections" className="archive-main-nav">
      <ul className="nav">
        {ITEMS.map(({ href, label }) => {
          const active = href === '/' ? path === '/' : path.startsWith(href);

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
    </nav>
  );
}
