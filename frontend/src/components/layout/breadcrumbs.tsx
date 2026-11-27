'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ChevronRight } from 'lucide-react';

/** Maps route paths to human-readable labels for breadcrumb display. */
const routeLabels: Record<string, string> = {
  '/': 'Dashboard',
  '/map': 'Map',
  '/underpasses': 'Underpasses',
  '/history': 'History',
  '/error-history': 'Error history',
  '/mac-binding': 'MAC binding',
  '/ota-update': 'OTA update',
  '/users': 'Users',
  '/zones': 'Zones',
  '/wards': 'Wards',
  '/users/super-admin': 'Super admins',
  '/users/underpass-admin': 'Underpass admins',
  '/profile': 'Profile',
};

/**
 * Auto-generated breadcrumb navigation derived from the current URL pathname.
 * Segments are mapped to labels via routeLabels; the last segment renders as plain text (not a link).
 * On the root route "/" it shows the single "Dashboard" crumb so the header is never empty.
 */
export function Breadcrumbs() {
  const pathname = usePathname();
  const segments = pathname.split('/').filter(Boolean);

  if (segments.length === 0) {
    return <span className="text-sm text-foreground">Dashboard</span>;
  }

  return (
    <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1 text-sm text-muted-foreground">
      <Link href="/" className="rounded-sm transition-colors duration-150 ease-ui hover:text-foreground">
        Dashboard
      </Link>
      {segments.map((seg, i) => {
        const href = '/' + segments.slice(0, i + 1).join('/');
        const label = routeLabels[href] || (i === segments.length - 1 ? decodeURIComponent(seg) : '');
        if (!label) return null;
        const isLast = i === segments.length - 1;
        return (
          <span key={href} className="flex min-w-0 items-center gap-1">
            <ChevronRight className="size-3.5 shrink-0" strokeWidth={1.5} />
            {isLast ? (
              <span className="truncate text-foreground" aria-current="page">{label}</span>
            ) : (
              <Link href={href} className="rounded-sm transition-colors duration-150 ease-ui hover:text-foreground">
                {label}
              </Link>
            )}
          </span>
        );
      })}
    </nav>
  );
}
