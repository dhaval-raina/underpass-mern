'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ChevronLeft, Home } from 'lucide-react';

/** Maps route paths to human-readable labels for breadcrumb display. */
const routeLabels: Record<string, string> = {
  '/': 'Dashboard',
  '/underpasses': 'Underpasses',
  '/history': 'History',
  '/error-history': 'Error History',
  '/mac-binding': 'MAC Binding',
  '/ota-update': 'OTA Update',
  '/users': 'Users',
  '/zones': 'Zones',
  '/wards': 'Wards',
  '/users/super-admin': 'Super Admins',
  '/users/underpass-admin': 'Underpass Admins',
  '/profile': 'Profile',
};

/**
 * Auto-generated breadcrumb navigation derived from the current URL pathname.
 * Segments are mapped to labels via routeLabels; the last segment renders as plain text (not a link).
 * Returns null on the root route "/".
 */
export function Breadcrumbs() {
  const pathname = usePathname();
  const segments = pathname.split('/').filter(Boolean);

  if (segments.length === 0) return null;

  return (
    <nav className="flex items-center gap-1.5 text-sm text-muted-foreground mb-4">
      <Link href="/" className="hover:text-foreground transition-colors">
        <Home className="h-3.5 w-3.5" />
      </Link>
      {segments.map((seg, i) => {
        const href = '/' + segments.slice(0, i + 1).join('/');
        const label = routeLabels[href] || (i === segments.length - 1 ? decodeURIComponent(seg) : '');
        if (!label) return null;
        const isLast = i === segments.length - 1;
        return (
          <span key={href} className="flex items-center gap-1.5">
            <ChevronLeft className="h-3 w-3 rotate-180" />
            {isLast ? (
              <span className="text-foreground font-medium">{label}</span>
            ) : (
              <Link href={href} className="hover:text-foreground transition-colors">
                {label}
              </Link>
            )}
          </span>
        );
      })}
    </nav>
  );
}