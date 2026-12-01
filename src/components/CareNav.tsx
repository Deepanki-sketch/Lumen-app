'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const CARE_ITEMS = [
  { href: '/care', label: 'Overview', exact: true },
  { href: '/care/review', label: 'Review queue', exact: false },
  { href: '/care/people', label: 'People', exact: false },
  { href: '/care/places', label: 'Places', exact: false },
  { href: '/care/photographs', label: 'Photographs', exact: false },
  { href: '/care/events', label: 'Events', exact: false },
  { href: '/care/imports', label: 'Imports', exact: false },
  { href: '/care/faces', label: 'Face groups', exact: false },
  { href: '/care/access', label: 'Access', exact: false },
  { href: '/care/activity', label: 'Activity', exact: false },
];

export function CareNav() {
  const pathname = usePathname();

  return (
    <nav aria-label="Caregiver sections">
      <ul className="nav">
        {CARE_ITEMS.map(({ href, label, exact }) => {
          const active = exact ? pathname === href : pathname.startsWith(href);
          return (
            <li key={href}>
              <Link href={href} aria-current={active ? 'page' : undefined}>
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
